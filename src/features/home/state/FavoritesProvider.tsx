import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Alert } from "react-native";
import { useI18n } from "../../../i18n/I18nProvider";
import { favoriteProductId, fetchFavoriteProducts, toggleProductFavorite } from "../services/productsApi";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Business, Listing } from "../data/homeData";
import type { BlogPost } from "../screens/BlogDetailScreen";

type Favorites = { listings: Listing[]; businesses: Business[]; blogs: BlogPost[] };
type FavoritesContextValue = Favorites & {
  ready: boolean;
  listingPending: boolean;
  toggleListing: (item: Listing) => Promise<boolean | undefined>;
  refreshListings: (signal: AbortSignal) => Promise<void>;
  toggleBusiness: (item: Business) => void;
  toggleBlog: (item: BlogPost) => void;
};
const empty: Favorites = { listings: [], businesses: [], blogs: [] };
const key = "axtar.favorites.v1";
const Context = createContext<FavoritesContextValue | null>(null);
function toggle<T extends { id: string }>(items: T[], item: T): T[] {
  return items.some(value => value.id === item.id) ? items.filter(value => value.id !== item.id) : [item, ...items];
}
function validItems<T>(value: unknown, fields: string[]): T[] {
  if (!Array.isArray(value)) return [];
  return value.filter(item => item && fields.every(field => typeof item[field] === "string")) as T[];
}
export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [favorites, setFavorites] = useState<Favorites>(empty);
  const [ready, setReady] = useState(false);
  const [listingPending, setListingPending] = useState(false);
  const mutation = useRef(false);
  const revision = useRef(0);
  const idsKey = favorites.listings.map((item) => favoriteProductId(item.id)).filter((id) => id !== undefined).join(",");
  const writes = useRef(Promise.resolve());
  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(key).then(raw => {
      if (!active || !raw) return;
      const value = JSON.parse(raw);
      setFavorites({ listings: validItems<Listing>(value?.listings, ["id", "title", "image", "price", "location", "age"]), businesses: validItems<Business>(value?.businesses, ["id", "name", "listings"]), blogs: validItems<BlogPost>(value?.blogs, ["id", "title", "image", "category", "excerpt"]) });
    }).catch(() => {}).finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!ready) return;
    writes.current = writes.current.then(() => AsyncStorage.setItem(key, JSON.stringify(favorites))).catch(() => {});
  }, [favorites, ready]);
  const refreshListings = useCallback(async (signal: AbortSignal) => {
    if (!ready || !idsKey) return;
    const requestRevision = revision.current;
    const listings = await fetchFavoriteProducts(idsKey.split(",").map(Number), signal);
    if (signal.aborted || requestRevision !== revision.current) return;
    const byId = new Map(listings.map((item) => [item.id, item]));
    setFavorites((current) => ({
      ...current,
      listings: current.listings.flatMap((item) => {
        if (favoriteProductId(item.id) === undefined) return [item];
        const latest = byId.get(item.id);
        return latest ? [latest] : [];
      }),
    }));
  }, [ready, idsKey]);

  const toggleListing = async (item: Listing) => {
    if (!ready || mutation.current) return;
    const productId = favoriteProductId(item.id);
    if (productId === undefined) {
      const saved = !favorites.listings.some((listing) => listing.id === item.id);
      setFavorites((current) => ({ ...current, listings: toggle(current.listings, item) }));
      return saved;
    }

    mutation.current = true;
    revision.current += 1;
    setListingPending(true);
    try {
      const saved = await toggleProductFavorite(productId, idsKey ? idsKey.split(",").map(Number) : []);
      revision.current += 1;
      setFavorites((current) => {
        const others = current.listings.filter((listing) => listing.id !== item.id);
        return { ...current, listings: saved ? [item, ...others] : others };
      });
      return saved;
    } catch {
      Alert.alert(t("Seçilmişlər"), t("Seçimi yeniləmək alınmadı. Yenidən cəhd edin."));
    } finally {
      mutation.current = false;
      setListingPending(false);
    }
  };

  return <Context.Provider value={{ ...favorites, ready, listingPending, toggleListing, refreshListings,
    toggleBusiness: item => { if (ready) setFavorites(current => ({ ...current, businesses: toggle(current.businesses, item) })); },
    toggleBlog: item => { if (ready) setFavorites(current => ({ ...current, blogs: toggle(current.blogs, item) })); },
  }}>{children}</Context.Provider>;
}
export function useFavorites() {
  const context = useContext(Context);
  if (!context) throw new Error("FavoritesProvider is required");
  return context;
}
