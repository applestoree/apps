import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, NavLink, Route, Routes, useParams } from "react-router-dom";
import { Home, ShoppingBag, ShoppingCart, ClipboardList, Search, ArrowRight, Minus, Plus, PackageOpen } from "lucide-react";
import { isSupabaseConfigured, supabase } from "./lib/supabase";
import { storage, type CartItem } from "./lib/storage";

type Product = { id: string; name: string; slug?: string; description?: string; price_minor: number; images?: string[]; status?: string };

function money(minor: number) {
  return new Intl.NumberFormat("en-MY", { style: "currency", currency: "MYR" }).format(minor / 100);
}

function useCart() {
  const [items, setItems] = useState<CartItem[]>(() => storage.cart());
  const update = (next: CartItem[]) => { setItems(next); storage.saveCart(next); };
  return { items, add: (p: Product) => {
    const found = items.find(x => x.product_id === p.id);
    update(found ? items.map(x => x.product_id === p.id ? { ...x, quantity: x.quantity + 1 } : x) : [...items, { product_id: p.id, name: p.name, price_minor: p.price_minor, image_url: p.images?.[0], quantity: 1 }]);
  }, setQuantity: (id: string, q: number) => update(q < 1 ? items.filter(x => x.product_id !== id) : items.map(x => x.product_id === id ? { ...x, quantity: q } : x)), clear: () => update([]) };
}

function Shell({ children, count }: { children: ReactNode; count: number }) {
  return <div className="app-shell">
    <header className="topbar"><Link className="brand" to="/">AppleStore <span>Apps</span></Link><Link className="cart-link" to="/cart" aria-label="Cart"><ShoppingCart size={19}/><b>{count}</b></Link></header>
    <main className="main-content">{children}</main>
    <nav className="bottom-nav">
      <NavLink to="/" end><Home/><span>Home</span></NavLink>
      <NavLink to="/shop"><ShoppingBag/><span>Shop</span></NavLink>
      <NavLink to="/cart"><ShoppingCart/><span>Cart</span></NavLink>
      <NavLink to="/orders"><ClipboardList/><span>Orders</span></NavLink>
    </nav>
  </div>;
}

function ProductGrid({ onAdd }: { onAdd: (p: Product) => void }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase) { setLoading(false); return; }
      const { data, error: queryError } = await supabase.from("products").select("id,name,slug,description,price_minor,images,status").eq("status", "published").order("name");
      if (!active) return;
      if (queryError) setError(queryError.message);
      else setProducts((data ?? []) as Product[]);
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, []);
  if (!isSupabaseConfigured) return <div className="notice"><PackageOpen/><h3>Catalog connection not configured</h3><p>Add the Supabase URL and publishable key to your local environment to load live products.</p></div>;
  if (loading) return <p className="muted">Loading catalog…</p>;
  if (error) return <div className="notice"><h3>Catalog unavailable</h3><p>{error}</p></div>;
  if (!products.length) return <div className="notice"><h3>No published products</h3><p>Published products will appear here when the catalog is connected.</p></div>;
  return <div className="product-grid">{products.map(p => <article className="product-card" key={p.id}><div className="product-image">{p.images?.[0] ? <img src={p.images[0]} alt={p.name}/> : <PackageOpen/>}</div><div className="product-info"><h3>{p.name}</h3><p>{money(p.price_minor)}</p><button onClick={() => onAdd(p)}>Add to cart <Plus size={15}/></button></div></article>)}</div>;
}

function HomePage({ onAdd }: { onAdd: (p: Product) => void }) {
  return <><section className="hero"><p className="eyebrow">APPLESTORE APPS</p><h1>Discover your<br/>next favourite.</h1><p>Explore the collection and shop with a simple guest checkout.</p><Link className="primary-link" to="/shop">Explore products <ArrowRight size={17}/></Link></section><section className="section-head"><div><p className="eyebrow">THE COLLECTION</p><h2>Featured products</h2></div><Link to="/shop">View all</Link></section><ProductGrid onAdd={onAdd}/></>;
}

function ShopPage({ onAdd }: { onAdd: (p: Product) => void }) {
  return <><div className="page-heading"><p className="eyebrow">SHOP</p><h1>All products</h1><p>Browse the available collection.</p></div><ProductGrid onAdd={onAdd}/></>;
}

function CartPage({ items, setQuantity }: { items: CartItem[]; setQuantity: (id: string, q: number) => void }) {
  const total = items.reduce((sum, item) => sum + item.price_minor * item.quantity, 0);
  return <><div className="page-heading"><p className="eyebrow">YOUR BAG</p><h1>Shopping cart</h1></div>{items.length ? <><div className="cart-list">{items.map(item => <div className="cart-row" key={item.product_id}><div className="cart-thumb">{item.image_url ? <img src={item.image_url} alt=""/> : <PackageOpen/>}</div><div className="cart-detail"><b>{item.name}</b><span>{money(item.price_minor)}</span><div className="quantity"><button aria-label="Decrease" onClick={() => setQuantity(item.product_id, item.quantity - 1)}><Minus size={14}/></button><span>{item.quantity}</span><button aria-label="Increase" onClick={() => setQuantity(item.product_id, item.quantity + 1)}><Plus size={14}/></button></div></div></div>)}</div><div className="total-row"><span>Subtotal</span><b>{money(total)}</b></div><Link className="primary-link full" to="/checkout">Continue to checkout <ArrowRight size={17}/></Link></> : <div className="notice"><ShoppingCart/><h3>Your cart is empty</h3><Link to="/shop">Browse products</Link></div>}</>;
}

function CheckoutPage() {
  const [guest, setGuest] = useState(() => storage.guest());
  const [fulfillment, setFulfillment] = useState<"pickup"|"delivery">("pickup");
  const items = storage.cart();
  const [message, setMessage] = useState("");
  const save = () => { storage.saveGuest(guest); setMessage("Guest details saved on this device. Order creation is not available until the secure checkout backend is implemented."); };
  return <><div className="page-heading"><p className="eyebrow">CHECKOUT</p><h1>Your details</h1><p>Guest checkout. No account required.</p></div>{!items.length ? <div className="notice"><p>Your cart is empty.</p><Link to="/shop">Browse products</Link></div> : <form className="checkout-form" onSubmit={e => { e.preventDefault(); save(); }}><label>Full name<input required value={guest.full_name} onChange={e => setGuest({...guest,full_name:e.target.value})}/></label><label>Phone number<input required value={guest.phone} onChange={e => setGuest({...guest,phone:e.target.value})}/></label><label>Email (optional)<input type="email" value={guest.email ?? ""} onChange={e => setGuest({...guest,email:e.target.value || null})}/></label><label>Fulfillment<select value={fulfillment} onChange={e => setFulfillment(e.target.value as "pickup"|"delivery")}><option value="pickup">Pickup — The Exchange TRX</option><option value="delivery">Delivery</option></select></label>{fulfillment === "delivery" && <label>Delivery address<textarea required placeholder="Enter your complete delivery address"/></label>}<button className="primary-button" type="submit">Save guest details</button>{message && <p className="inline-note">{message}</p>}<p className="muted small">Order submission and payment are not enabled until server-side Supabase operations are implemented and secured.</p></form>}</>;
}

function OrdersPage() {
  const ids = storage.orders();
  return <><div className="page-heading"><p className="eyebrow">YOUR ACCOUNT</p><h1>Orders</h1><p>Order references saved on this browser.</p></div>{ids.length ? <div className="cart-list">{ids.map(id => <Link className="order-link" to={`/orders/${encodeURIComponent(id)}`} key={id}><span>{id}</span><ArrowRight/></Link>)}</div> : <div className="notice"><ClipboardList/><h3>No saved orders</h3><p>Orders created on this device will appear here.</p></div>}</>;
}

function OrderPage() {
  const { orders_id } = useParams();
  const exists = storage.orders().includes(orders_id ?? "");
  return <><div className="page-heading"><p className="eyebrow">ORDER</p><h1>Order details</h1></div><div className="notice"><ClipboardList/><h3>{exists ? "Order reference found on this device" : "Order reference"}</h3><p>{orders_id}</p><p>Private order details are not requested until a server-side ownership verification mechanism is available. This page does not expose customer or payment information.</p></div></>;
}

function App() {
  const cart = useCart();
  const count = useMemo(() => cart.items.reduce((n, item) => n + item.quantity, 0), [cart.items]);
  return <Shell count={count}><Routes>
    <Route path="/" element={<HomePage onAdd={cart.add}/>}/>
    <Route path="/shop" element={<ShopPage onAdd={cart.add}/>}/>
    <Route path="/cart" element={<CartPage items={cart.items} setQuantity={cart.setQuantity}/>}/>
    <Route path="/checkout" element={<CheckoutPage/>}/>
    <Route path="/orders" element={<OrdersPage/>}/>
    <Route path="/orders/:orders_id" element={<OrderPage/>}/>
    <Route path="/orders/:orders_id/payment" element={<OrderPage/>}/>
    <Route path="/orders/:orders_id/confirmation" element={<OrderPage/>}/>
    <Route path="/product/:slug" element={<div className="notice"><Search/><h3>Product detail</h3><p>Product detail route is reserved for the catalog implementation.</p></div>}/>
    <Route path="*" element={<div className="notice"><h3>Page not found</h3><Link to="/">Return home</Link></div>}/>
  </Routes></Shell>;
}

export default App;
