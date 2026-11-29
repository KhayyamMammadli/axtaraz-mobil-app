import { AXTAR_API_BASE_URL } from "./axtarApi";

import type { Listing } from "../data/homeData";

const PRODUCTS_API_URL = `${AXTAR_API_BASE_URL}products`;

type ApiProduct = {
  id: number | string;
  id_slug?: string | null;
  title: string;
  description?: string | null;
  price?: number | string | null;
  image?: string | null;
  images?: Array<string | { url?: string; image?: string }> | null;
  city_id?: number | null;
  city?: { title?: string; name?: string } | null;
  city_title?: string | null;
  category?: { id?: number; title?: string } | null;
  level?: string | null;
  status?: string | null;
  view_count?: number | null;
  started_at?: string | null;
};

type ProductsResponse = {
  success?: boolean;
  data: ApiProduct[];
  meta?: {
    total?: number;
    per_page?: number;
    current_page?: number;
    last_page?: number;
  };
};

export type ProductsPage = {
  listings: Listing[];
  currentPage: number;
  lastPage: number;
  total: number;
};

function formatPrice(value: ApiProduct["price"]) {
  const amount = Number(value ?? 0);
  if (!Number.isFinite(amount)) return "—";
  return `${Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")} ₼`;
}

function formatPhone(description: string) {
  const match = description.match(/\+994[\d\s().-]{7,}/);
  if (!match) return undefined;
  const digits = match[0].replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("994")) {
    return `+994 ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8, 10)} ${digits.slice(10)}`;
  }
  return match[0].trim();
}

function getImages(product: ApiProduct) {
  const images = (product.images ?? [])
    .map((image) => typeof image === "string" ? image : image.url ?? image.image ?? "")
    .filter(Boolean);
  if (product.image && !images.includes(product.image)) images.unshift(product.image);
  return images;
}

function mapProduct(product: ApiProduct): Listing {
  const description = product.description ?? "";
  const level = product.level?.toLowerCase();
  const badge = level === "premium" ? "Premium" : level === "vip" ? "VIP" : level === "urgent" ? "Təcili" : undefined;

  return {
    id: String(product.id),
    slug: product.id_slug ?? undefined,
    title: product.title,
    description,
    price: formatPrice(product.price),
    location: product.city?.title ?? product.city?.name ?? product.city_title ?? (product.city_id === 1 ? "Bakı" : "Bakı"),
    age: product.started_at ? new Date(product.started_at).toLocaleDateString("az-AZ") : "",
    image: product.image ?? getImages(product)[0] ?? "",
    images: getImages(product),
    badge,
    category: product.category?.title ?? "",
    viewCount: product.view_count ?? 0,
    startedAt: product.started_at ?? undefined,
    status: product.status ?? undefined,
    phone: formatPhone(description),
  };
}

export async function fetchProducts(page = 1): Promise<ProductsPage> {
  const response = await fetch(`${PRODUCTS_API_URL}?page=${page}`, {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error(`Elanlar yüklənmədi (${response.status})`);
  }

  const payload = await response.json() as ProductsResponse;
  if (!Array.isArray(payload.data)) {
    throw new Error("API cavabının formatı gözlənilən kimi deyil");
  }

  return {
    listings: payload.data.map(mapProduct),
    currentPage: payload.meta?.current_page ?? page,
    lastPage: payload.meta?.last_page ?? page,
    total: payload.meta?.total ?? payload.data.length,
  };
}

export type ListingSeller = {
  id?: string;
  name: string;
  avatar?: string;
  phone?: string;
  verified?: boolean;
  online?: boolean;
  hours?: Array<{ day: number; start: string; end: string; closed?: boolean }>;
};

export async function fetchListingSeller(id: string, signal?: AbortSignal): Promise<ListingSeller> {
  const response = await fetch(`${PRODUCTS_API_URL}/${encodeURIComponent(id)}`, { headers: { Accept: "application/json" }, signal });
  if (!response.ok) throw new Error("Satıcı məlumatları yüklənmədi");
  const payload = await response.json();
  const data = payload.data ?? payload;
  const customer = data.customer;
  if (!customer) throw new Error("Satıcı məlumatları mövcud deyil");
  return {
    id: customer.id != null ? String(customer.id) : undefined,
    name: [customer.name, customer.last_name].filter(Boolean).join(" ") || "Elan sahibi",
    avatar: typeof customer.logo === "string" && !customer.logo.includes("default.png") ? new URL(customer.logo, "https://axtar.az").toString().replace(/^http:/, "https:") : undefined,
    phone: typeof data.params?.contact_number === "string" ? data.params.contact_number : undefined,
  };
}

export async function fetchSellerListings(sellerId: string, signal?: AbortSignal): Promise<{ listings: Listing[]; total: number; views: number | null }> {
  const loadPage = async (page: number): Promise<ProductsResponse> => {
    const response = await fetch(`${PRODUCTS_API_URL}?customer_id=${encodeURIComponent(sellerId)}&page=${page}`, { headers: { Accept: "application/json" }, signal });
    if (!response.ok) throw new Error("Satıcının elanları yüklənmədi");
    const payload = await response.json() as ProductsResponse;
    if (!Array.isArray(payload.data)) throw new Error("Elan məlumatları mövcud deyil");
    return payload;
  };
  const profileRequest = fetch(`${AXTAR_API_BASE_URL}customers/${encodeURIComponent(sellerId)}`, { headers: { Accept: "application/json" }, signal })
    .then(async response => response.ok ? (await response.json()).data?.total_view_count ?? null : null).catch(() => null);
  const first = await loadPage(1);
  const remaining = await Promise.all(Array.from({ length: Math.max(0, (first.meta?.last_page ?? 1) - 1) }, (_, index) => loadPage(index + 2)));
  const products = [first, ...remaining].flatMap(page => page.data);
  const unique = [...new Map(products.map(product => [String(product.id), mapProduct(product)])).values()];
  return { listings: unique, total: first.meta?.total ?? unique.length, views: await profileRequest };
}

const FAVORITES_API_URL = `${PRODUCTS_API_URL}/favorites`;

function favoritesUrl(ids: number[]) {
  return ids.length ? `${FAVORITES_API_URL}?ids=${ids.join(",")}` : FAVORITES_API_URL;
}

export function favoriteProductId(id: string) {
  return /^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id)) ? Number(id) : undefined;
}

export async function toggleProductFavorite(productId: number, ids: number[]): Promise<boolean> {
  const response = await fetch(FAVORITES_API_URL, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({ product_id: productId, ids }),
  });
  if (!response.ok) throw new Error(`Favorite update failed (${response.status})`);
  const payload: { success?: boolean; data?: { current?: boolean } } = await response.json();
  if (payload?.success !== true || typeof payload.data?.current !== "boolean") {
    throw new Error("Invalid favorite update response");
  }
  return payload.data.current;
}

export async function fetchFavoriteProducts(ids: number[], signal?: AbortSignal): Promise<Listing[]> {
  if (!ids.length) return [];
  const response = await fetch(favoritesUrl(ids), { headers: { Accept: "application/json" }, signal });
  if (!response.ok) throw new Error(`Favorites request failed (${response.status})`);
  const payload: { success?: boolean; data?: { products?: ApiProduct[] } } = await response.json();
  if (payload?.success !== true || !Array.isArray(payload.data?.products)) {
    throw new Error("Invalid favorites response");
  }
  return payload.data.products.map(mapProduct);
}

export type MyProductStatus = "ACTIVE" | "ENTRY" | "FINISHED" | "PENDING" | "REWORK" | "REEDIT" | "CANCELLED";
export type MyListing = Listing & { cityId?: number | null };

type ApiMyProduct = Pick<ApiProduct, "id" | "id_slug" | "status" | "level" | "view_count" | "started_at"> & {
  created_at?: string | null;
  params?: Partial<ApiProduct> | null;
};

export async function fetchMyProducts(token: string, status: MyProductStatus, page: number, signal: AbortSignal) {
  const response = await fetch(`${AXTAR_API_BASE_URL}my/products?status=${status}&page=${page}`, {
    headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
    signal,
  });
  if (!response.ok) throw new Error(`My products request failed (${response.status})`);

  const payload: { success?: boolean; data?: {
    counts?: Partial<Record<MyProductStatus, number>>;
    products?: { data?: ApiMyProduct[]; meta?: ProductsResponse["meta"] };
  } } = await response.json();
  const products = payload?.data?.products;
  if (payload?.success !== true || !Array.isArray(products?.data)) throw new Error("Invalid my products response");

  return {
    counts: payload.data?.counts ?? {},
    listings: products.data.map((product): MyListing => ({
      ...mapProduct({
        ...product.params,
        ...product,
        title: product.params?.title ?? "—",
        started_at: product.started_at ?? product.created_at,
      }),
      cityId: product.params?.city_id,
      location: product.params?.city?.title ?? product.params?.city_title ?? (product.params?.city_id === 1 ? "Bakı" : ""),
    })),
    currentPage: products.meta?.current_page ?? page,
    lastPage: products.meta?.last_page ?? page,
  };
}
