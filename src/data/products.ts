export interface Product {
  id: number;
  dbId?: string;
  name: string;
  price: string;
  category: string;
  image: string;
  tag?: string;
  description?: string;
  has_plans?: boolean;
  price_weekly?: number;
  price_monthly?: number;
  price_lifetime?: number;
}

export const categories = [
  { id: "all", label: "All Products" },
  { id: "fivem", label: "FiveM" },
  { id: "roblox", label: "Roblox" },
  { id: "minecraft", label: "Minecraft" },
  { id: "gtav", label: "GTA V" },
  { id: "premium", label: "Premium" },
] as const;

export type CategoryId = (typeof categories)[number]["id"];

// No static products - all products come from the database
export const products: Product[] = [];
