import { useEffect, useState } from "react";
import { fetchPlaces, type Place } from "../services/placesApi";

type PlacesResult = { cityId: number | null; places: Place[]; failed: boolean };

export function usePlaces(enabled: boolean, cityId: number | null) {
  const [result, setResult] = useState<PlacesResult | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const request = new AbortController();
    void fetchPlaces(cityId, request.signal).then((places) => {
      if (!request.signal.aborted) setResult({ cityId, places, failed: false });
    }).catch(() => {
      if (!request.signal.aborted) setResult({ cityId, places: [], failed: true });
    });
    return () => request.abort();
  }, [enabled, cityId, attempt]);

  const current = result?.cityId === cityId ? result : null;
  return {
    places: current?.places ?? [],
    loading: !current,
    failed: current?.failed ?? false,
    retry: () => { setResult(null); setAttempt((value) => value + 1); },
  };
}
