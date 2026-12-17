import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../AuthContext";
import { API_URL } from "../types";
import type { Order } from "../types";

export default function Orders() {
  const { token } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${API_URL}/api/orders`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => {
        if (!r.ok) throw new Error("failed");
        return r.json();
      })
      .then((data: Order[]) => setOrders(data))
      .catch(() => setError("Could not load your orders."))
      .finally(() => setLoading(false));
  }, [token]);

  return (
    <main className="page">
      <h1>My orders</h1>
      {loading && <p className="muted">Loading...</p>}
      {error && <p>{error}</p>}
      {!loading && !error && orders.length === 0 && (
        <>
          <p className="muted">You haven't bought anything yet.</p>
          <Link to="/store" className="buy link-btn">Browse the store</Link>
        </>
      )}

      {orders.map((o) => (
        <section className="order" key={o.id}>
          <div className="order-head">
            <strong>Order #{o.id}</strong>
            <span className="muted">{new Date(o.createdAt).toLocaleString()}</span>
            <span className="card-price">€{o.total.toFixed(2)}</span>
          </div>
          {o.items.map((it, idx) => (
            <div className="order-line" key={idx}>
              <div>
                <div className="offer-seller">{it.productName}</div>
                <div className="muted">Seller: {it.seller} · €{it.price.toFixed(2)}</div>
              </div>
              <code className="key">{it.key}</code>
            </div>
          ))}
        </section>
      ))}
    </main>
  );
}