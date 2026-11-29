import { AXTAR_API_BASE_URL } from "./axtarApi";

const baseUrl = `${AXTAR_API_BASE_URL}places`;

export type Place = { id: number; title: string };

export async function fetchPlaces(cityId: number | null, signal: AbortSignal): Promise<Place[]> {
  const path = cityId === null ? "cities" : `subways/${cityId}`;
  const response = await fetch(`${baseUrl}/${path}`, {
    headers: { Accept: "application/json" },
    signal,
  });
  if (!response.ok) throw new Error(`Places request failed (${response.status})`);

  const payload: { success?: boolean; data?: Place[] } = await response.json();
  if (payload?.success === false || !Array.isArray(payload?.data)) {
    throw new Error("Invalid places response");
  }
  return payload.data;
}
