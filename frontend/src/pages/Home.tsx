import BannerBlock from "../components/BannerBlock";
import ProductRow from "../components/ProductRow";

export default function Home() {
  return (
    <main className="page">
      <BannerBlock />
      <ProductRow title="Best sellers" endpoint="/api/home/best-sellers" seeAll="/store?sort=popular" />
      <ProductRow title="Top deals" endpoint="/api/home/deals" seeAll="/store?sort=discount" />
    </main>
  );
}
