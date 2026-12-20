import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { API_URL } from "../types";
import type { Banner } from "../types";

export default function BannerBlock() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetch(`${API_URL}/api/home/banners`)
      .then((r) => {
        if (!r.ok) throw new Error("failed");
        return r.json();
      })
      .then((data: Banner[]) => setBanners(data))
      .catch(() => setFailed(true));
  }, []);

  // switch to the next banner every 5 seconds
  useEffect(() => {
    if (banners.length < 2) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % banners.length), 5000);
    return () => clearInterval(timer);
  }, [banners.length]);

  if (failed) return null; // a broken block just disappears, the rest of the page still works
  if (banners.length === 0) return <div className="banner banner-loading" />;

  const b = banners[index];
  return (
    <div
      className="banner"
      style={{
       background: b.imageUrl
         ? `linear-gradient(90deg, rgba(20,6,60,0.75), rgba(20,6,60,0) 60%), url(${b.imageUrl}) center / cover`
         : `linear-gradient(120deg, ${b.colorFrom}, ${b.colorTo})`,
  }}
>
      <div>
        <h2>{b.title}</h2>
        <p>{b.subtitle}</p>
        <Link to={b.linkUrl} className="buy link-btn">{b.ctaText}</Link>
      </div>
      <div className="dots">
        {banners.map((x, i) => (
          <button
            key={x.id}
            className={i === index ? "dot active" : "dot"}
            onClick={() => setIndex(i)}
            aria-label={`Show banner ${i + 1}`}
          />
        ))}
      </div>
    </div>
  );
}