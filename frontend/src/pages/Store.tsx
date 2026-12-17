import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import { API_URL } from "../types";
import type { Product } from "../types";

export default function Store() {
  const [params, setParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // whenever the address (filters/search) changes, ask the backend again
  const query = params.toString();
  useEffect(() => {
    setLoading(true);
    setError("");
    fetch(`${API_URL}/api/products?${query}`)
      .then((r) => {
        if (!r.ok) throw new Error("Server error");
        return r.json();
      })
      .then((data: Product[]) => setProducts(data))
      .catch(() => setError("Could not load products. Is the backend running?"))
      .finally(() => setLoading(false));
  }, [query]);

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next);
  }

  const q = params.get("q");

  return (
    <main className="page">
      <h1>{q ? `Results for "${q}"` : "Store"}</h1>

      <div className="filters">
        <select value={params.get("platform") ?? ""} onChange={(e) => setParam("platform", e.target.value)}>
          <option value="">All platforms</option>
          <option>Steam</option>
          <option>Xbox</option>
          <option>PlayStation</option>
          <option>Nintendo</option>
          <option>Epic Games</option>
        </select>

        <select value={params.get("region") ?? ""} onChange={(e) => setParam("region", e.target.value)}>
          <option value="">All regions</option>
          <option>Global</option>
          <option>Europe</option>
          <option>United States</option>
        </select>

        <input type="number" placeholder="Min €" value={params.get("minPrice") ?? ""} onChange={(e) => setParam("minPrice", e.target.value)} />
        <input type="number" placeholder="Max €" value={params.get("maxPrice") ?? ""} onChange={(e) => setParam("maxPrice", e.target.value)} />

        <select value={params.get("sort") ?? "popular"} onChange={(e) => setParam("sort", e.target.value)}>
          <option value="popular">Most popular</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
          <option value="discount">Biggest discount</option>
          <option value="name">Name A-Z</option>
        </select>

        <button onClick={() => setParams(new URLSearchParams())}>Clear all</button>
      </div>

      {loading && <p className="muted">Loading...</p>}
      {error && <p>{error}</p>}
      {!loading && !error && products.length === 0 && <p className="muted">No products found.</p>}

      <div className="grid">
        {products.map((p) => <ProductCard key={p.id} p={p} />)}
      </div>
    </main>
  );
}