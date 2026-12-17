import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../AuthContext";
import { useCart } from "../CartContext";
import { API_URL } from "../types";
import type { Order } from "../types";

export default function Checkout() {
  const { user, token } = useAuth();
  const { items, total, clear } = useCart();
  const [card, setCard] = useState("4242 4242 4242 4242");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);

  async function pay(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await fetch(`${API_URL}/api/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          cardNumber: card,
          items: items.map((i) => ({ offerId: i.offerId, quantity: i.quantity })),
        }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        setError(data.error ?? "Payment failed");
      } else {
        setOrder(data);
        clear();
      }
    } catch {
      setError("Cannot reach the server. Is the backend running?");
    }
    setBusy(false);
  }

  // success screen: show the keys
  if (order) {
    return (
      <main className="page">
        <h1>Payment successful 🎉</h1>
        <p className="muted">Order #{order.id} · total €{order.total.toFixed(2)}</p>
        <div className="offers">
          {order.items.map((it, idx) => (
            <div className="offer" key={idx}>
              <div>
                <div className="offer-seller">{it.productName}</div>
                <div className="muted">Seller: {it.seller}</div>
              </div>
              <code className="key">{it.key}</code>
            </div>
          ))}
        </div>
        <p><Link to="/orders" className="auth-link">View all my orders →</Link></p>
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="page">
        <h1>Checkout</h1>
        <p className="muted">Your cart is empty.</p>
        <Link to="/store" className="buy link-btn">Browse the store</Link>
      </main>
    );
  }

  return (
    <main className="page">
      <h1>Checkout</h1>
      <p className="muted">Signed in as {user?.email}</p>

      <div className="offers">
        {items.map((i) => (
          <div className="offer" key={i.offerId}>
            <div>
              <div className="offer-seller">{i.productName}</div>
              <div className="muted">Seller: {i.seller} · Qty: {i.quantity}</div>
            </div>
            <div className="card-price">€{(i.price * i.quantity).toFixed(2)}</div>
          </div>
        ))}
      </div>

      <form className="auth-box pay-box" onSubmit={pay}>
        <h2 style={{ margin: 0 }}>Payment (test mode)</h2>
        <p className="muted">
          No real money. Use 4242 4242 4242 4242 to pay, or 4000 0000 0000 0002 to see a declined payment.
        </p>
        <input value={card} onChange={(e) => setCard(e.target.value)} placeholder="Card number" />
        {error && <p className="error">{error}</p>}
        <button className="buy" type="submit" disabled={busy}>
          {busy ? "Processing..." : `Pay €${total.toFixed(2)}`}
        </button>
      </form>
    </main>
  );
}