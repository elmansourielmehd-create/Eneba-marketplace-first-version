import { Link } from "react-router-dom";
import { useCart } from "../CartContext";

export default function Cart() {
  const { items, remove, total } = useCart();

  if (items.length === 0) {
    return (
      <main className="page">
        <h1>Your cart</h1>
        <p className="muted">Your cart is empty.</p>
        <Link to="/store" className="buy link-btn">Browse the store</Link>
      </main>
    );
  }

  return (
    <main className="page">
      <h1>Your cart</h1>
      <div className="offers">
        {items.map((i) => (
          <div className="offer" key={i.offerId}>
            <div>
              <Link to={`/product/${i.slug}`} className="offer-seller">{i.productName}</Link>
              <div className="muted">Seller: {i.seller} · Qty: {i.quantity}</div>
            </div>
            <div className="offer-right">
              <div className="card-price">€{(i.price * i.quantity).toFixed(2)}</div>
              <button className="remove" onClick={() => remove(i.offerId)}>Remove</button>
            </div>
          </div>
        ))}
      </div>

      <div className="cart-total">
        <div>Total: <span className="card-price">€{total.toFixed(2)}</span></div>
        <Link to="/checkout" className="buy" style={{ display: "inline-block" }}>
          Go to checkout
        </Link>
      </div>
    </main>
  );
}