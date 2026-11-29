import { AXTAR_API_BASE_URL } from "./axtarApi";

type ApiCategory = {
  id: number;
  title: string;
  attachment?: string | null;
  children?: ApiCategory[] | null;
};

export type CatalogCategory = {
  id: number;
  name: string;
  iconUrl?: string;
  children: CatalogCategory[];
};

function mapCategory(category: ApiCategory): CatalogCategory {
  return {
    id: category.id,
    name: category.title,
    iconUrl: category.attachment ? new URL(category.attachment, "https://axtar.az").href : undefined,
    children: category.children?.map(mapCategory) ?? [],
  };
}

export async function fetchCategories(signal: AbortSignal): Promise<CatalogCategory[]> {
  const response = await fetch(`${AXTAR_API_BASE_URL}categories`, {
    headers: { Accept: "application/json" },
    signal,
  });
  if (!response.ok) throw new Error(`Categories request failed (${response.status})`);

  const payload: { success?: boolean; data?: ApiCategory[] } = await response.json();
  if (payload?.success === false || !Array.isArray(payload?.data)) {
    throw new Error("Invalid categories response");
  }
  return payload.data.map(mapCategory);
}
