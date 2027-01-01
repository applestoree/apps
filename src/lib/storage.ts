export type GuestUser = {
  guest_user_id: string;
  full_name: string;
  phone: string;
  email: string | null;
};

export type CartItem = {
  product_id: string;
  name: string;
  price_minor: number;
  image_url?: string | null;
  quantity: number;
};

const read = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

export const storage = {
  guest: (): GuestUser => {
    const existing = read<GuestUser | null>("trx_guest_user", null);
    if (existing) return existing;
    const guest: GuestUser = {
      guest_user_id: crypto.randomUUID(),
      full_name: "",
      phone: "",
      email: null
    };
    localStorage.setItem("trx_guest_user", JSON.stringify(guest));
    return guest;
  },
  saveGuest: (guest: GuestUser) => localStorage.setItem("trx_guest_user", JSON.stringify(guest)),
  cart: (): CartItem[] => read<CartItem[]>("trx_cart", []),
  saveCart: (items: CartItem[]) => localStorage.setItem("trx_cart", JSON.stringify(items)),
  orders: (): string[] => read<string[]>("trx_orders", []),
  addOrder: (ordersId: string) => {
    const ids = read<string[]>("trx_orders", []);
    if (!ids.includes(ordersId)) localStorage.setItem("trx_orders", JSON.stringify([ordersId, ...ids]));
  }
};
