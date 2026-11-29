import { useEffect, useState } from "react";
import { ActivityIndicator, BackHandler, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFavorites } from "../state/FavoritesProvider";
import { ListingCard } from "../components/ListingCard";
import { BusinessCard } from "../components/BusinessCard";
import { BlogCard } from "../components/BlogCard";
import { colors } from "../../../theme/colors";
import { useI18n } from "../../../i18n/I18nProvider";
import type { Business, Listing } from "../data/homeData";
import type { BlogPost } from "./BlogDetailScreen";

const tabs = [{ id: "listings", title: "Elanlar" }, { id: "businesses", title: "Bizneslər" }, { id: "blogs", title: "Bloqlar" }] as const;
export type FavoritesTab = typeof tabs[number]["id"];
type Item = { type: "listings"; value: Listing } | { type: "businesses"; value: Business } | { type: "blogs"; value: BlogPost };
type Props = { tab: FavoritesTab; onTabChange: (tab: FavoritesTab) => void; onSelectListing: (value: Listing) => void; onSelectBusiness: (value: Business) => void; onSelectBlog: (value: BlogPost) => void; onExplore: () => void };
export function FavoritesScreen({ tab, onTabChange, onSelectListing, onSelectBusiness, onSelectBlog, onExplore }: Props) {
  const { t } = useI18n();
  const favorites = useFavorites();
  const insets = useSafeAreaInsets();
  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => { onExplore(); return true; });
    return () => subscription.remove();
  }, [onExplore]);
  const { ready, refreshListings } = favorites;
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (tab !== "listings" || !ready) return;
    const request = new AbortController();
    setLoadFailed(false);
    void refreshListings(request.signal).catch(() => {
      if (!request.signal.aborted) setLoadFailed(true);
    });
    return () => request.abort();
  }, [tab, ready, refreshListings, attempt]);

  const items: Item[] = tab === "listings" ? favorites.listings.map(value => ({ type: "listings", value })) : tab === "businesses" ? favorites.businesses.map(value => ({ type: "businesses", value })) : favorites.blogs.map(value => ({ type: "blogs", value }));
  return <View style={s.page}>
    <View style={s.heading}><Text style={s.title}>{t("Favoritlər")}</Text></View>
    <View style={s.tabs}>{tabs.map(item => <Pressable key={item.id} style={[s.tab, tab === item.id && s.activeTab]} onPress={() => onTabChange(item.id)} accessibilityRole="tab" accessibilityState={{ selected: tab === item.id }} accessibilityLabel={`${t(item.title)}, ${favorites[item.id].length}`}><Text style={[s.tabText, tab === item.id && s.activeText]}>{t(item.title)}</Text><View style={[s.count, tab === item.id && s.activeCount]}><Text style={[s.countText, tab === item.id && s.activeText]}>{favorites[item.id].length}</Text></View></Pressable>)}</View>
    {tab === "listings" && loadFailed ? (
      <Pressable style={s.retry} accessibilityRole="button" onPress={() => setAttempt((value) => value + 1)}>
        <Text style={s.exploreText}>{t("Favoritlər yüklənmədi")} · {t("Yenidən yoxla")}</Text>
      </Pressable>
    ) : null}
    <FlatList<Item> key={tab} data={items} keyExtractor={item => item.value.id} numColumns={tab === "blogs" ? 1 : 2} columnWrapperStyle={tab !== "blogs" ? s.columns : undefined} showsVerticalScrollIndicator={false} contentContainerStyle={[s.content, { paddingBottom: 100 + insets.bottom }, !items.length && s.emptyContent]} renderItem={({ item }) => <View style={item.type === "blogs" ? s.cell : s.gridCell}>{item.type === "listings" ? <ListingCard listing={item.value} onPress={() => onSelectListing(item.value)} /> : item.type === "businesses" ? <BusinessCard business={item.value} style={s.businessCard} onPress={() => onSelectBusiness(item.value)} /> : <BlogCard blog={item.value} expanded removable onPress={() => onSelectBlog(item.value)} />}</View>} ListEmptyComponent={!favorites.ready ? <ActivityIndicator color={colors.brand} style={s.loader} /> : <View style={s.empty}><View style={s.emptyIcon}><Ionicons name="heart-outline" size={32} color={colors.brand} /></View><Text style={s.emptyTitle}>{t("Hələ seçilmiş yoxdur")}</Text><Text style={s.emptyText}>{t(tab === "businesses" ? "Bəyəndiyiniz biznesləri izləyin, burada görünsünlər." : tab === "blogs" ? "Bəyəndiyiniz bloqları ürək işarəsi ilə yadda saxlayın." : "Bəyəndiyiniz elanları ürək işarəsi ilə yadda saxlayın.")}</Text><Pressable onPress={onExplore} style={s.explore} accessibilityRole="button"><Text style={s.exploreText}>{t("Kəşf et")}</Text><Ionicons name="arrow-forward" size={18} color={colors.white} /></Pressable></View>} />
  </View>;
}
const s = StyleSheet.create({
  retry: { marginHorizontal: 16, marginTop: 12, padding: 9, borderRadius: 10, backgroundColor: colors.brand, alignItems: "center" },
  page: { flex: 1, backgroundColor: colors.white, width: "100%", maxWidth: 760, alignSelf: "center" }, heading: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 24 }, title: { color: colors.ink, fontSize: 30, lineHeight: 38, fontWeight: "800", letterSpacing: -0.7 },
  tabs: { marginHorizontal: 16, flexDirection: "row", borderBottomWidth: 1, borderBottomColor: colors.line }, tab: { flex: 1, alignItems: "center", gap: 7, paddingTop: 4, paddingBottom: 14, borderBottomWidth: 3, borderBottomColor: "transparent" }, activeTab: { borderBottomColor: colors.brand }, tabText: { color: "#697489", fontSize: 16, fontWeight: "600" }, activeText: { color: colors.brand }, count: { minWidth: 26, height: 26, paddingHorizontal: 7, borderRadius: 13, backgroundColor: "#F2F3F7", alignItems: "center", justifyContent: "center" }, activeCount: { backgroundColor: colors.paleBrand }, countText: { color: "#697489", fontSize: 13, fontWeight: "700" },
  content: { paddingHorizontal: 16, paddingTop: 28, gap: 16 }, columns: { gap: 12 }, cell: { width: "100%" }, gridCell: { flex: 1, maxWidth: "48.5%" }, businessCard: { width: "100%", borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white }, emptyContent: { flexGrow: 1 }, empty: { alignItems: "center", paddingHorizontal: 22, paddingTop: 48 }, emptyIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.paleBrand, alignItems: "center", justifyContent: "center", marginBottom: 18 }, emptyTitle: { color: colors.ink, fontSize: 19, fontWeight: "700" }, emptyText: { marginTop: 10, fontSize: 14, lineHeight: 22, color: colors.muted, textAlign: "center" }, explore: { marginTop: 24, minHeight: 48, paddingHorizontal: 24, borderRadius: 12, backgroundColor: colors.brand, flexDirection: "row", gap: 12, alignItems: "center", justifyContent: "center" }, exploreText: { color: colors.white, fontSize: 15, fontWeight: "700" }, loader: { marginTop: 60 },
});
