export type Product = {
  id: number;
  name: string;
  slug: string;
  imageUrl: string;
  platform: string;
  region: string;
  discountPercent: number;
  price: number;
};

export const API_URL: string =
  import.meta.env.VITE_API_URL ?? "http://localhost:8080";
  export type Offer = {
  id: number;
  seller: string;
  rating: number;
  price: number;
  stock: number;
};

export type ProductDetail = Product & {
  description: string;
  offers: Offer[];
};
export type OrderItem = {
  productName: string;
  seller: string;
  price: number;
  key: string;
};

export type Order = {
  id: number;
  total: number;
  createdAt: string;
  items: OrderItem[];
};

export type Banner = {
  id: number;
  title: string;
  subtitle: string;
  ctaText: string;
  linkUrl: string;
  colorFrom: string;
  colorTo: string;
  imageUrl: string;
};