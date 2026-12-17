import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { API_URL } from "../types";
import type { ProductDetail } from "../types";
import { useCart } from "../CartContext";

export default function ProductPage() {
  const { slug } = useParams();
  const { add } = useCart();
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");
    fetch(`${API_URL}/api/products/${slug}`)
      .then((r) => {
        if (!r.ok) throw new Error("not found");
        return r.json();
      })
      .then((data: ProductDetail) => setProduct(data))
      .catch(() => setError("Product not found."))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <main className="page muted">Loading...</main>;
  if (error || !product) {
    return (
      <main className="page">
        <p>{error}</p>
        <Link to="/store">Back to store</Link>
      </main>
    );
  }

  const hue = (product.id * 47) % 360;
  const initials = product.name
    .split(" ")
    .filter((w) => /^[A-Za-z0-9]/.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join("");

  return (
    <main className="page">
      <Link to="/store" className="muted">← Back to store</Link>

      <div className="product-top">
        <div
          className="product-cover"
          style={{ background: `linear-gradient(135deg, hsl(${hue} 70% 40%), hsl(${(hue + 60) % 360} 70% 25%))` }}
        >
          {product.imageUrl ? <img src={product.imageUrl} alt={product.name} /> : initials}
        </div>

        <div>
          <h1>{product.name}</h1>
          <p className="muted">{product.platform} · {product.region}</p>
          <p>{product.description}</p>
          <div className="card-price">
            from €{product.price.toFixed(2)}
            {product.discountPercent > 0 && (
              <span className="badge-inline">-{product.discountPercent}%</span>
            )}
          </div>
        </div>
      </div>

      <h2>Offers from sellers</h2>
      <div className="offers">
        {product.offers.map((o, i) => (
          <div className="offer" key={o.id}>
            <div>
              <div className="offer-seller">
                {o.seller} {i === 0 && <span className="badge-inline">Best price</span>}
              </div>
              <div className="muted">★ {o.rating.toFixed(1)} · {o.stock} keys in stock</div>
            </div>
            <div className="offer-right">
              <div className="card-price">€{o.price.toFixed(2)}</div>
              <button
  className="buy"
  disabled={o.stock === 0}
  onClick={() =>
    add({
      offerId: o.id,
      productName: product.name,
      slug: product.slug,
      seller: o.seller,
      price: o.price,
    })
  }
>
  {o.stock === 0 ? "Sold out" : "Add to cart"}
</button>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}