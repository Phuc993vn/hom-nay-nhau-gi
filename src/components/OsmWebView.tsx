/**
 * Bản đồ OpenStreetMap miễn phí — không cần API key.
 *
 * - Native (Android/iOS trong Expo Go): WebView nhúng Leaflet + tile OSM,
 *   chạm marker chọn quán (gửi postMessage về app).
 * - Web (trình duyệt): dùng iframe nhúng chính thức của openstreetmap.org
 *   (bản đồ chỉ xem; chọn quán làm trong danh sách bên dưới).
 */

import React, { useMemo } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

import type { OsmPlace } from '@/lib/osm';

interface Props {
  center: { lat: number; lng: number; label: string };
  places: OsmPlace[];
  selectedId?: string | null;
  onSelectPlace?: (id: string) => void;
  height?: number;
}

/** Chống đóng thẻ script khi nhúng JSON vào HTML */
function safeJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

function buildLeafletHtml(center: { lat: number; lng: number; label: string }, places: OsmPlace[], selectedId?: string | null): string {
  const markers = places.map((p) => ({
    id: p.id,
    lat: p.lat,
    lng: p.lng,
    name: p.name.replace(/</g, '&lt;'),
    dist: p.distanceM,
  }));

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1"/>
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>
  html,body,#map{height:100%;margin:0;padding:0;background:#FBF8F3}
  .pin{font-size:22px;text-align:center;line-height:28px;text-shadow:0 1px 2px rgba(0,0,0,.25)}
  .pin.sel{font-size:34px}
  .leaflet-popup-content{font-size:13px;margin:10px 12px}
</style></head>
<body><div id="map"></div>
<script>
  var PLACES = ${safeJson(markers)};
  var SELECTED = ${safeJson(selectedId ?? null)};
  var CENTER = [${center.lat}, ${center.lng}];
  var map = L.map('map', {zoomControl: true}).setView(CENTER, 14);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19, attribution: '&copy; OpenStreetMap'}).addTo(map);

  L.marker(CENTER, {icon: L.divIcon({html: '📍', className: 'pin', iconSize: [30, 30], iconAnchor: [15, 28]})}).addTo(map)
    .bindPopup('${center.label.replace(/'/g, "\\'")}');

  var points = [CENTER];
  PLACES.forEach(function(p) {
    var m = L.marker([p.lat, p.lng], {icon: L.divIcon({html: p.id === SELECTED ? '🍻' : '🍺', className: p.id === SELECTED ? 'pin sel' : 'pin', iconSize: [30, 30], iconAnchor: [15, 28]})}).addTo(map);
    m.bindPopup('<b>' + p.name + '</b><br>' + (p.dist >= 1000 ? (p.dist / 1000).toFixed(1) + ' km' : p.dist + ' m'));
    m.on('click', function() {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({type: 'select', id: p.id}));
      }
    });
    points.push([p.lat, p.lng]);
  });
  if (PLACES.length > 0) {
    try { map.fitBounds(L.latLngBounds(points), {padding: [36, 36], maxZoom: 16}); } catch (e) {}
  }
</script></body></html>`;
}

function buildWebEmbedUrl(center: { lat: number; lng: number }, places: OsmPlace[]): string {
  // iframe nhúng chính thức của openstreetmap.org — miễn phí
  const lats = [center.lat, ...places.map((p) => p.lat)];
  const lngs = [center.lng, ...places.map((p) => p.lng)];
  const pad = 0.004;
  const minLat = Math.min(...lats) - pad;
  const maxLat = Math.max(...lats) + pad;
  const minLng = Math.min(...lngs) - pad;
  const maxLng = Math.max(...lngs) + pad;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${minLng}%2C${minLat}%2C${maxLng}%2C${maxLat}&layer=mapnik&marker=${center.lat}%2C${center.lng}`;
}

export function OsmWebView({ center, places, selectedId, onSelectPlace, height = 320 }: Props) {
  const html = useMemo(() => buildLeafletHtml(center, places, selectedId), [center, places, selectedId]);
  const embedUrl = useMemo(() => buildWebEmbedUrl(center, places), [center, places]);

  return (
    <View style={[styles.wrap, { height, borderColor: '#EDE7DE' }]}>
      {Platform.OS === 'web' ? (
        <WebView source={{ uri: embedUrl }} style={styles.map} />
      ) : (
        <WebView
          source={{ html }}
          style={styles.map}
          originWhitelist={['*']}
          onMessage={(e) => {
            try {
              const msg = JSON.parse(e.nativeEvent.data) as { type?: string; id?: string };
              if (msg.type === 'select' && msg.id && onSelectPlace) {
                onSelectPlace(msg.id);
              }
            } catch {
              // tin nhắn không hợp lệ — bỏ qua
            }
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  map: { flex: 1 },
});
