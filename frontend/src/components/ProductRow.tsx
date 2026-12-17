import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ProductCard from "./ProductCard";
import { API_URL } from "../types";
import type { Product } from "../types";

type Props = { title: string; endpoint: string; seeAll: string };

export default function ProductRow({ title, endpoint, seeAll }: Props) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetch(`${API_URL}${endpoint}`)
      .then((r) => {
        if (!r.ok) throw new Error("failed");
        return r.json();
      })
      .then((data: Product[]) => setProducts(data))
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, [endpoint]);

  if (failed) return null;

  return (
    <section className="block">
      <div className="block-head">
        <h2>{title}</h2>
        <Link to={seeAll} className="auth-link">See all →</Link>
      </div>
      {loading && <p className="muted">Loading...</p>}
      <div className="grid">
        {products.map((p) => <ProductCard key={p.id} p={p} />)}
      </div>
    </section>
  );
}