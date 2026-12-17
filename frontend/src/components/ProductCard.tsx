import { Link } from "react-router-dom";
import type { Product } from "../types";

export default function ProductCard({ p }: { p: Product }) {
  // no images yet, so make a colored placeholder from the product id
  const hue = (p.id * 47) % 360;
  const initials = p.name
    .split(" ")
    .filter((w) => /^[A-Za-z0-9]/.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join("");

  return (
    <Link to={`/product/${p.slug}`} className="card">
      <div
        className="cover"
        style={{ background: `linear-gradient(135deg, hsl(${hue} 70% 40%), hsl(${(hue + 60) % 360} 70% 25%))` }}
      >
        {p.imageUrl ? <img src={p.imageUrl} alt={p.name} /> : initials}
        {p.discountPercent > 0 && <span className="badge">-{p.discountPercent}%</span>}
      </div>
      <div className="card-body">
        <div className="card-name">{p.name}</div>
        <div className="card-meta">{p.platform} · {p.region}</div>
        <div className="card-price">from €{p.price.toFixed(2)}</div>
      </div>
    </Link>
  );
}