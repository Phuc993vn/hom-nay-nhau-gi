# 🍻 Hôm nay nhậu gì

> Không biết ăn gì? Để app lo. Đi nhậu vui vẻ, chia tiền rõ ràng!

Ứng dụng di động tiếng Việt giúp: tìm món nhậu nấu được từ nguyên liệu trong tủ lạnh, xem công thức chi tiết, **chia bill chính xác từng đồng** (chia đều / theo tỷ lệ / số tiền cố định), quản lý **tăng 1 → tăng 2 → tăng 3**, hoàn tiền ít giao dịch nhất, và (sẽ có) tìm quán nhậu quanh khu vực.

Xây dựng bằng **React Native + Expo SDK 58 + TypeScript + expo-router**. Dữ liệu người dùng lưu trên máy (AsyncStorage) — không cần đăng nhập, không cần máy chủ để dùng các chức năng chính.

---

## 🚀 Chạy thử trên điện thoại Android (2 phút)

1. Cài app **Expo Go** từ Google Play Store trên điện thoại.
2. Mở terminal trong thư mục dự án, chạy:
   ```bash
   npm install    # nếu chưa cài
   npx expo start
   ```
3. Điện thoại và máy tính phải dùng **cùng mạng Wi-Fi**.
4. Quét mã QR hiện trên terminal bằng ứng dụng **Camera** hoặc Expo Go → app mở ra.

Không có Android? Chạy bản web để xem giao diện: `npx expo start --web`

## 🧪 Chạy bộ kiểm thử chia bill

```bash
npm test
```

20 bài kiểm thử bao phủ đầy đủ các case bắt buộc: bill 2.400.000đ/6 người, bill 3 triệu với 3 người trả cố định, chia % tổng đúng bằng bill, chặn phân bổ vượt tổng, chặn chia cho nhóm rỗng, tính lại khi thêm/bớt người, người không đi tăng 2 không chịu tiền tăng 2, hoàn tiền nhiều người ứng.

Kiểm tra kiểu dữ liệu & mã nguồn: `npm run typecheck` • `npx expo lint`

---

## ✅ Tình trạng chức năng (trung thực)

| Chức năng | Trạng thái |
| --- | --- |
| 5 tab: Trang chủ, Nấu món, Chia bill, Tìm quán, Cá nhân | ✅ Hoạt động |
| Gợi ý thực đơn theo ngân sách + số người | ✅ Hoạt động (rule-based, từ 26 công thức mẫu) |
| Chia đều / theo tỷ lệ % / số tiền cố định + phần còn lại chia đều | ✅ Hoạt động, có test |
| Phần dư chia không hết → phân bổ chính xác từng đồng, tổng luôn khớp bill | ✅ Có test |
| Ghi nhận người trả tiền → gợi ý chuyển khoản ít nhất | ✅ Hoạt động |
| Tăng 2, tăng 3... bill độc lập, chọn người tiếp tục | ✅ Hoạt động |
| Chia sẻ bill qua Zalo/Messenger (văn bản) | ✅ Hoạt động |
| Công thức: tìm theo nguyên liệu, bộ lọc, đổi khẩu phần tự nhân định lượng | ✅ Hoạt động (26 món — **dữ liệu mẫu**, có ghi nhãn trong app) |
| Danh sách đi chợ tự tạo từ công thức | ✅ Hoạt động |
| Chụp ảnh / chọn ảnh nguyên liệu | ✅ Mở camera/thư viện được |
| **AI nhận diện nguyên liệu từ ảnh** | ⏳ Đã viết code xong, **cần cấu hình** — xem bên dưới |
| **Tìm quán nhậu (bản đồ miễn phí)** | ✅ Hoạt động — bản đồ & dữ liệu quán từ **OpenStreetMap (miễn phí, không cần key)**; điểm đánh giá mở Google Maps (không tạo dữ liệu giả) |
| **Đăng nhập: email + Google + Facebook** | ⏳ Code xong, **cần project Supabase miễn phí** — xem mục "Đăng nhập" bên dưới; app dùng đầy đủ mà không cần tài khoản |
| OCR quét hóa đơn giấy | 🔜 Chưa làm (giai đoạn sau) |
| Đăng nhập / đồng bộ nhiều máy | 🔜 Chưa làm — dữ liệu đang lưu cục bộ |
| Video hướng dẫn nấu ăn | ℹ️ Không nhúng video giả — nút mở **tìm kiếm YouTube** món đó (nguồn thật) |

## 🤖 Bật AI nhận diện nguyên liệu (tuỳ chọn, mất ~10 phút)

App **không chứa API key** — ảnh được gửi qua một máy chủ trung gian (Supabase Edge Function, gói miễn phí) để giữ khoá bí mật:

1. Tạo tài khoản miễn phí tại [supabase.com](https://supabase.com) → tạo project mới.
2. Cài Supabase CLI: `npm i -g supabase` rồi `supabase login`.
3. Liên kết project: trong thư mục dự án chạy `supabase link --project-ref <mã-project>` (mã project nằm trong URL trang quản trị Supabase).
4. Lấy API key Claude tại [platform.claude.com](https://platform.cla.com) (có hạn mức dùng thử) và đặt vào secret máy chủ:
   ```bash
   supabase secrets set ANTHROPIC_API_KEY=sk-ant-...của-bạn
   ```
5. Triển khai hàm:
   ```bash
   supabase functions deploy recognize-ingredients
   ```
6. Sao chép `.env.example` thành `.env`, điền địa chỉ hàm:
   ```
   EXPO_PUBLIC_AI_ENDPOINT=https://<mã-project>.functions.supabase.co/recognize-ingredients
   ```
7. Khởi động lại `npx expo start` → tab Nấu món → chụp ảnh → "Nhận diện bằng AI".

App tự giới hạn **20 lượt nhận diện/ngày** để kiểm soát chi phí; hết lượt vẫn nhập nguyên liệu tay bình thường.

## 🔐 Đăng nhập (email + Google + Facebook) — tuỳ chọn, miễn phí

App dùng được **mọi chức năng mà không cần tài khoản**. Muốn bật đăng nhập (chuẩn bị cho đồng bộ nhiều máy sau này):

1. Tạo project miễn phí tại [supabase.com](https://supabase.com) (không cần thẻ tín dụng).
2. Vào **Project Settings → API**: chép `Project URL` và `anon public key` vào file `.env`:
   ```
   EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJ... (chuỗi dài)
   ```
3. Trong **Authentication → Providers**:
   - **Email**: bật sẵn (đăng nhập bằng email/mật khẩu hoạt động ngay).
   - **Google**: bật và điền OAuth Client ID + Secret (tạo miễn phí tại Google Cloud Console — Supabase hiển thị hướng dẫn ngay trong trang đó).
   - **Facebook**: bật và điền App ID + Secret từ [developers.facebook.com](https://developers.facebook.com).
4. **Authentication → URL Configuration → Redirect URLs**: thêm 2 mẫu để app nhận phiên đăng nhập về:
   ```
   exp://**
   homnaynhaugi://**
   ```
5. Muốn tạo tài khoản dùng luôn không cần xác nhận email: **Authentication → Sign In / Sign Up** → tắt "Confirm email".
6. Khởi động lại `npx expo start` → tab **Cá nhân** → khối Tài khoản chuyển sang form đăng nhập.

Lưu ý an toàn: `anon key` là khoá công khai theo thiết kế của Supabase — dữ liệu thật được bảo vệ bằng **Row Level Security** khi bật đồng bộ. Cho đến khi bật đồng bộ, đăng nhập chỉ để chuẩn bị, không ảnh hưởng dữ liệu lưu trên máy.

## 🗺️ Bản đồ & tìm quán — miễn phí 100%

Đã dùng **OpenStreetMap** (tile + dữ liệu quán qua Overpass + tìm địa chỉ qua Nominatim) — không cần API key, không cần thẻ tín dụng:
- Nhập địa điểm (quận, đường, thành phố) hoặc dùng vị trí hiện tại → bản đồ + danh sách quán theo bán kính 1/2/5 km.
- Bộ lọc: nhậu & bia, hải sản, nướng, lẩu, sân vườn, cà phê.
- Chỉ đường & xem đánh giá: mở Google Maps (mở link, không tốn phí, không cần key).
- Trung thực: OSM không có điểm đánh giá/giá tiền — app không tự tạo số liệu, dẫn người dùng sang Google Maps xem đánh giá thật.

## 🗺️ Bật tìm quán nhậu (tuỳ chọn)

Cần Google Maps Platform (Places API). Các bước chi tiết hiển thị ngay trong tab **Tìm quán** của app. Lưu ý: bản demo không dùng dữ liệu quán giả — khi có key, dữ liệu quán thật từ Google Places sẽ xuất hiện.

## 📦 Tạo file APK Android cài trực tiếp

Dùng EAS Build của Expo (không cần cài Android Studio):

```bash
npm i -g eas-cli
eas login                # tài khoản Expo miễn phí
eas build -p android --profile preview
```

Xong sẽ nhận link tải file `.apk` cài lên điện thoại. (Cần internet trong lúc build; bản đầu tiên mất ~10–15 phút.)

## 🗂️ Cấu trúc dự án

```
src/
  app/                  # Màn hình (expo-router)
    (tabs)/             # 5 tab chính: index, cook, bill, places, profile
    outing/             # Tạo buổi nhậu, chi tiết buổi (timeline tăng)
    bill/[id].tsx       # Màn hình chia bill (3 chế độ + hoàn tiền + chia sẻ)
    recipe/[id].tsx     # Công thức chi tiết (đổi khẩu phần, đi chợ)
  components/ui.tsx     # Bộ UI dùng chung
  constants/theme.ts    # Bảng màu cam ấm/đỏ gạch (sáng & tối)
  data/recipes.ts       # 26 công thức mẫu (ghi nhãn rõ "Dữ liệu mẫu")
  lib/
    billSplit.ts        # ⚙️ Bộ máy chia bill — số nguyên, chính xác tuyệt đối
    settlement.ts       # ⚙️ Tính phương án hoàn tiền + văn bản chia sẻ
    recipeMatch.ts      # So khớp nguyên liệu, bộ lọc, gợi ý thực đơn
    ai.ts               # Client gọi AI (giới hạn 20 lượt/ngày)
  store/AppStore.tsx    # Quản lý trạng thái + lưu AsyncStorage
supabase/functions/     # Edge Function AI (chứa API key phía máy chủ)
tests/billSplit.test.ts # 20 bài kiểm thử chia bill
```

## 🧮 Cam kết về phép chia tiền

Mọi phép chia chạy bằng **logic chương trình thuần số nguyên** (không dùng AI, không dùng số thực):

- Phần dư khi chia không hết được cộng từng đồng cho những người đầu danh sách → tổng tiền mọi người trả **luôn bằng đúng tổng bill**.
- Chia % dùng phương pháp số dư lớn nhất; tổng tỷ lệ phải đúng 100% mới cho xác nhận.
- Số cố định vượt tổng bill, nhóm chia còn lại rỗng, tiền còn lại âm → **không cho xác nhận**, hiện lỗi rõ ràng.
- Người không tham gia tăng sau **không xuất hiện** trong bill tăng đó nên không ảnh hưởng bill trước.

Xem `tests/billSplit.test.ts` để biết từng case được kiểm thử.
