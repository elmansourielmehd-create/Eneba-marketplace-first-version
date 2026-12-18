import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="pay-strip">
        {["VISA", "Mastercard", "PayPal", "Apple Pay", "Google Pay", "Crypto"].map((p) => (
          <span className="pay-badge" key={p}>{p}</span>
        ))}
      </div>

      <div className="footer-cols">
        <div>
          <h4>About</h4>
          <Link to="/">About us</Link>
          <Link to="/">Contact us</Link>
          <Link to="/">Careers</Link>
        </div>
        <div>
          <h4>Buy</h4>
          <Link to="/store">How to buy</Link>
          <Link to="/store?sort=discount">Deals</Link>
          <Link to="/store?sort=popular">Best sellers</Link>
        </div>
        <div>
          <h4>Help</h4>
          <Link to="/">FAQ</Link>
          <Link to="/orders">My orders</Link>
          <Link to="/">Return policy</Link>
        </div>
        <div>
          <h4>Sell</h4>
          <Link to="/">Sell on our marketplace</Link>
          <Link to="/">Seller rules</Link>
        </div>
      </div>

      <p className="footer-note">
        Demo project for an internship assignment. Not affiliated with Eneba. No real payments.
      </p>
    </footer>
  );
}