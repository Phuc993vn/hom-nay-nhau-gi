/**
 * Store trung tâm của app — dùng React Context + useReducer + AsyncStorage.
 * Toàn bộ dữ liệu lưu trên máy người dùng (chưa cần tài khoản/đăng nhập).
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useReducer } from 'react';

import { genId } from '@/lib/format';
import type { Bill, Member, Outing, ShoppingItem, SplitMode, Venue } from '@/lib/types';

const STORAGE_KEY = 'homnaynhaugi_state_v1';

export interface AppState {
  outings: Outing[];
  bills: Bill[];
  venues: Venue[];
  favoriteRecipeIds: string[];
  viewedRecipeIds: string[];
  cookedRecipeIds: string[];
  shoppingList: ShoppingItem[];
}

const initialState: AppState = {
  outings: [],
  bills: [],
  venues: [],
  favoriteRecipeIds: [],
  viewedRecipeIds: [],
  cookedRecipeIds: [],
  shoppingList: [],
};

type Action =
  | { type: 'hydrate'; state: AppState }
  | { type: 'createOuting'; outing: Outing; bill: Bill }
  | { type: 'deleteOuting'; outingId: string }
  | { type: 'updateOuting'; outingId: string; patch: Partial<Outing> }
  | { type: 'addMember'; outingId: string; member: Member }
  | { type: 'removeMember'; outingId: string; memberId: string }
  | { type: 'addRound'; bill: Bill }
  | { type: 'updateBill'; billId: string; patch: Partial<Bill> }
  | { type: 'deleteBill'; billId: string }
  | { type: 'toggleFavoriteRecipe'; recipeId: string }
  | { type: 'markViewedRecipe'; recipeId: string }
  | { type: 'markCookedRecipe'; recipeId: string }
  | { type: 'addShoppingItems'; items: ShoppingItem[] }
  | { type: 'toggleShoppingItem'; itemId: string }
  | { type: 'removeShoppingItem'; itemId: string }
  | { type: 'clearShoppingList' }
  | { type: 'addVenue'; venue: Venue }
  | { type: 'updateVenue'; venueId: string; patch: Partial<Venue> }
  | { type: 'deleteVenue'; venueId: string };

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'hydrate':
      return action.state;
    case 'createOuting':
      return {
        ...state,
        outings: [action.outing, ...state.outings],
        bills: [action.bill, ...state.bills],
      };
    case 'deleteOuting':
      return {
        ...state,
        outings: state.outings.filter((o) => o.id !== action.outingId),
        bills: state.bills.filter((b) => b.outingId !== action.outingId),
      };
    case 'updateOuting':
      return {
        ...state,
        outings: state.outings.map((o) => (o.id === action.outingId ? { ...o, ...action.patch } : o)),
      };
    case 'addMember':
      return {
        ...state,
        outings: state.outings.map((o) =>
          o.id === action.outingId ? { ...o, members: [...o.members, action.member] } : o,
        ),
      };
    case 'removeMember':
      return {
        ...state,
        outings: state.outings.map((o) =>
          o.id === action.outingId ? { ...o, members: o.members.filter((m) => m.id !== action.memberId) } : o,
        ),
        bills: state.bills.map((b) =>
          b.outingId === action.outingId
            ? {
                ...b,
                memberIds: b.memberIds.filter((id) => id !== action.memberId),
              }
            : b,
        ),
      };
    case 'addRound': {
      const outing = state.outings.find((o) => o.id === action.bill.outingId);
      if (!outing) return state;
      return {
        ...state,
        outings: state.outings.map((o) =>
          o.id === outing.id ? { ...o, billIds: [...o.billIds, action.bill.id] } : o,
        ),
        bills: [action.bill, ...state.bills],
      };
    }
    case 'updateBill':
      return {
        ...state,
        bills: state.bills.map((b) => (b.id === action.billId ? { ...b, ...action.patch } : b)),
      };
    case 'deleteBill': {
      const bill = state.bills.find((b) => b.id === action.billId);
      if (!bill) return state;
      return {
        ...state,
        outings: state.outings.map((o) =>
          o.id === bill.outingId ? { ...o, billIds: o.billIds.filter((id) => id !== bill.id) } : o,
        ),
        bills: state.bills.filter((b) => b.id !== action.billId),
      };
    }
    case 'toggleFavoriteRecipe':
      return {
        ...state,
        favoriteRecipeIds: state.favoriteRecipeIds.includes(action.recipeId)
          ? state.favoriteRecipeIds.filter((id) => id !== action.recipeId)
          : [action.recipeId, ...state.favoriteRecipeIds],
      };
    case 'markViewedRecipe':
      return {
        ...state,
        viewedRecipeIds: [action.recipeId, ...state.viewedRecipeIds.filter((id) => id !== action.recipeId)].slice(
          0,
          30,
        ),
      };
    case 'markCookedRecipe':
      return {
        ...state,
        cookedRecipeIds: state.cookedRecipeIds.includes(action.recipeId)
          ? state.cookedRecipeIds
          : [action.recipeId, ...state.cookedRecipeIds],
      };
    case 'addShoppingItems': {
      const existing = new Set(state.shoppingList.map((i) => i.name.toLowerCase()));
      const fresh = action.items.filter((i) => !existing.has(i.name.toLowerCase()));
      return { ...state, shoppingList: [...fresh, ...state.shoppingList] };
    }
    case 'toggleShoppingItem':
      return {
        ...state,
        shoppingList: state.shoppingList.map((i) =>
          i.id === action.itemId ? { ...i, checked: !i.checked } : i,
        ),
      };
    case 'removeShoppingItem':
      return { ...state, shoppingList: state.shoppingList.filter((i) => i.id !== action.itemId) };
    case 'clearShoppingList':
      return { ...state, shoppingList: [] };
    case 'addVenue':
      return { ...state, venues: [action.venue, ...state.venues] };
    case 'updateVenue':
      return {
        ...state,
        venues: state.venues.map((v) => (v.id === action.venueId ? { ...v, ...action.patch } : v)),
      };
    case 'deleteVenue':
      return { ...state, venues: state.venues.filter((v) => v.id !== action.venueId) };
    default:
      return state;
  }
}

interface AppStoreValue {
  state: AppState;
  loading: boolean;
  createOuting(input: {
    name: string;
    date: string;
    place?: string;
    note?: string;
    memberNames: string[];
  }): string;
  deleteOuting(outingId: string): void;
  updateOuting(outingId: string, patch: Partial<Outing>): void;
  addMember(outingId: string, name: string): Member;
  removeMember(outingId: string, memberId: string): void;
  addRound(outingId: string, opts: { title: string; place?: string; memberIds: string[]; splitMode?: SplitMode }): string;
  updateBill(billId: string, patch: Partial<Bill>): void;
  deleteBill(billId: string): void;
  toggleFavoriteRecipe(recipeId: string): void;
  markViewedRecipe(recipeId: string): void;
  markCookedRecipe(recipeId: string): void;
  addShoppingItems(items: { name: string; qty: string }[]): void;
  addVenue(input: { name: string; address?: string; rating: number; note?: string }): void;
  updateVenue(venueId: string, patch: Partial<Venue>): void;
  deleteVenue(venueId: string): void;
  toggleShoppingItem(itemId: string): void;
  removeShoppingItem(itemId: string): void;
  clearShoppingList(): void;
}

const AppStoreContext = createContext<AppStoreValue | null>(null);

function emptyBill(outingId: string, round: number, title: string, memberIds: string[], place?: string): Bill {
  return {
    id: genId(),
    outingId,
    round,
    title,
    place,
    subtotal: 0,
    serviceFee: 0,
    tip: 0,
    extra: 0,
    createdAt: new Date().toISOString(),
    memberIds,
    splitMode: 'even',
    percentShares: {},
    fixedAmounts: {},
    payerAmounts: {},
    settled: {},
  };
}

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [loading, setLoading] = React.useState(true);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw) as AppState;
          dispatch({ type: 'hydrate', state: { ...initialState, ...parsed } });
        }
      })
      .catch(() => {
        // Dữ liệu hỏng hoặc chưa có: bắt đầu với state rỗng
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (loading) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {
      // Không làm treo app nếu lưu lỗi (ví dụ đầy bộ nhớ)
    });
  }, [state, loading]);

  const value = useMemo<AppStoreValue>(
    () => ({
      state,
      loading,
      createOuting(input) {
        const outingId = genId();
        const members: Member[] = input.memberNames
          .map((n) => n.trim())
          .filter(Boolean)
          .map((n) => ({ id: genId(), name: n }));
        const outing: Outing = {
          id: outingId,
          name: input.name.trim() || 'Buổi nhậu',
          date: input.date,
          place: input.place?.trim() || undefined,
          note: input.note?.trim() || undefined,
          createdAt: new Date().toISOString(),
          members,
          billIds: [],
        };
        const bill = emptyBill(outingId, 1, 'Tăng 1', members.map((m) => m.id), input.place);
        outing.billIds = [bill.id];
        dispatch({ type: 'createOuting', outing, bill });
        return outingId;
      },
      deleteOuting(outingId) {
        dispatch({ type: 'deleteOuting', outingId });
      },
      updateOuting(outingId, patch) {
        dispatch({ type: 'updateOuting', outingId, patch });
      },
      addMember(outingId, name) {
        const member: Member = { id: genId(), name: name.trim() };
        dispatch({ type: 'addMember', outingId, member });
        return member;
      },
      removeMember(outingId, memberId) {
        dispatch({ type: 'removeMember', outingId, memberId });
      },
      addRound(outingId, opts) {
        // Số tăng = max(số tăng hiện có) + 1 — xoá tăng giữa chừng vẫn tạo tiếp không trùng số
        const maxRound = state.bills
          .filter((b) => b.outingId === outingId)
          .reduce((mx, b) => Math.max(mx, b.round), 0);
        const round = maxRound + 1;
        const bill = emptyBill(outingId, round, opts.title || `Tăng ${round}`, opts.memberIds, opts.place);
        bill.splitMode = opts.splitMode ?? 'even';
        dispatch({ type: 'addRound', bill });
        return bill.id;
      },
      updateBill(billId, patch) {
        dispatch({ type: 'updateBill', billId, patch });
      },
      deleteBill(billId) {
        dispatch({ type: 'deleteBill', billId });
      },
      toggleFavoriteRecipe(recipeId) {
        dispatch({ type: 'toggleFavoriteRecipe', recipeId });
      },
      markViewedRecipe(recipeId) {
        dispatch({ type: 'markViewedRecipe', recipeId });
      },
      markCookedRecipe(recipeId) {
        dispatch({ type: 'markCookedRecipe', recipeId });
      },
      addShoppingItems(items) {
        const now = new Date().toISOString();
        dispatch({
          type: 'addShoppingItems',
          items: items.map((i) => ({ id: genId(), name: i.name, qty: i.qty, checked: false, createdAt: now })),
        });
      },
      addVenue(input) {
        const venue: Venue = {
          id: genId(),
          name: input.name.trim(),
          address: input.address?.trim() || undefined,
          rating: Math.max(1, Math.min(5, Math.round(input.rating))),
          note: input.note?.trim() || undefined,
          visits: 1,
          lastVisitAt: new Date().toISOString(),
          createdAt: new Date().toISOString(),
        };
        dispatch({ type: 'addVenue', venue });
      },
      updateVenue(venueId, patch) {
        dispatch({ type: 'updateVenue', venueId, patch });
      },
      deleteVenue(venueId) {
        dispatch({ type: 'deleteVenue', venueId });
      },
      toggleShoppingItem(itemId) {
        dispatch({ type: 'toggleShoppingItem', itemId });
      },
      removeShoppingItem(itemId) {
        dispatch({ type: 'removeShoppingItem', itemId });
      },
      clearShoppingList() {
        dispatch({ type: 'clearShoppingList' });
      },
    }),
    [state, loading],
  );

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
}

export function useAppStore(): AppStoreValue {
  const ctx = useContext(AppStoreContext);
  if (!ctx) throw new Error('useAppStore phải nằm trong AppStoreProvider');
  return ctx;
}

/** Selector tiện dụng */
export function getOutingBills(state: AppState, outingId: string): Bill[] {
  const outing = state.outings.find((o) => o.id === outingId);
  if (!outing) return [];
  return outing.billIds
    .map((id) => state.bills.find((b) => b.id === id))
    .filter((b): b is Bill => Boolean(b))
    .sort((a, b) => a.round - b.round);
}
