import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, BackHandler, FlatList, Image, Linking, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors } from "../../../theme/colors";
import { useI18n } from "../../../i18n/I18nProvider";
import { ListingCard } from "../components/ListingCard";
import type { Listing } from "../data/homeData";
import { fetchSellerListings, type ListingSeller } from "../services/productsApi";
import { ListingDetailScreen } from "./ListingDetailScreen";

type Props = { seller: ListingSeller; phone: string; onBack: () => void };

export function SellerListingsScreen({ seller, phone, onBack }: Props) {
  const { t } = useI18n();
  const [result, setResult] = useState<{ listings: Listing[]; total: number; views: number | null } | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Listing | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setFailed(false);
    void fetchSellerListings(seller.id!, controller.signal).then(value => {
      if (!controller.signal.aborted) setResult(value);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [seller.id, retry]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (selected) setSelected(null); else onBack();
      return true;
    });
    return () => subscription.remove();
  }, [onBack, selected]);

  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("az");
    return (result?.listings ?? []).filter(item => item.title.toLocaleLowerCase("az").includes(term));
  }, [result, query]);
  const call = async () => {
    try { await Linking.openURL(`tel:${phone.replace(/[^\d+]/g, "")}`); }
    catch { Alert.alert(t("Açılmadı"), t("Bu əməliyyat üçün uyğun tətbiq tapılmadı.")); }
  };

  if (selected) return <ListingDetailScreen key={selected.id} listing={selected} relatedListings={result?.listings} onBack={() => setSelected(null)} onSelectListing={setSelected} />;

  return <SafeAreaView style={s.safe}>
    <View style={s.header}>
      <Pressable onPress={onBack} style={s.back} accessibilityRole="button" accessibilityLabel={t("Geri")}><Ionicons name="arrow-back" size={24} color={colors.ink} /></Pressable>
      <Text style={s.heading} numberOfLines={1}>{t("Satıcının bütün elanları")}</Text>
      {result ? <View style={s.count}><Text style={s.countText}>{result.total}</Text></View> : null}
    </View>
    <FlatList
      data={filtered}
      numColumns={2}
      keyExtractor={item => item.id}
      contentContainerStyle={s.content}
      columnWrapperStyle={s.row}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={<>
        <View style={s.profile}>
          <View style={s.identity}>
            <View style={s.avatar}>{seller.avatar && !avatarFailed ? <Image source={{ uri: seller.avatar }} style={s.avatarImage} onError={() => setAvatarFailed(true)} /> : <Ionicons name="person" size={34} color={colors.brand} />}</View>
            <View style={s.nameBlock}><Text style={s.label}>{t("Fərdi satıcı")}</Text><Text style={s.name}>{seller.name}</Text></View>
          </View>
          <View style={s.stats}>
            <Pressable onPress={call} disabled={!phone} style={s.stat} accessibilityRole="button" accessibilityLabel={`${t("Zəng et")}: ${phone}`}>
              <View style={s.statIcon}><Ionicons name="call" size={22} color={colors.brand} /></View>
              <View style={s.statCopy}><Text style={s.caption}>{t("Əlaqə nömrəsi")}</Text><Text style={s.value}>{phone || t("Nömrə göstərilməyib")}</Text></View>
            </Pressable>
            <View style={[s.stat, s.statBorder]}><View style={s.statIcon}><Ionicons name="eye-outline" size={23} color={colors.brand} /></View><View style={s.statCopy}><Text style={s.caption}>{t("Elanlara ümumi baxış")}</Text><Text style={s.value}>{result?.views ?? "—"}</Text></View></View>
          </View>
        </View>
        <View style={s.searchRow}>
          <View style={s.searchBox}><Ionicons name="search" size={19} color={colors.muted} /><TextInput value={search} onChangeText={value => { setSearch(value); if (!value.trim()) setQuery(""); }} onSubmitEditing={() => setQuery(search)} returnKeyType="search" placeholder={t("Elan adı qeyd edin ...")} placeholderTextColor={colors.muted} style={s.input} accessibilityLabel={t("Elanlarda axtar")} /></View>
          <Pressable onPress={() => setQuery(search)} style={s.searchButton} accessibilityRole="button" accessibilityLabel={t("Elanlarda axtar")}><Ionicons name="search" size={18} color={colors.white} /><Text style={s.searchText}>{t("Axtar")}</Text></Pressable>
        </View>
      </>}
      renderItem={({ item }) => <View style={s.tile}><ListingCard listing={item} expanded onPress={() => setSelected(item)} /></View>}
      ListEmptyComponent={<View style={s.empty}>{loading ? <ActivityIndicator color={colors.brand} size="large" /> : <><Ionicons name={failed ? "cloud-offline-outline" : "search-outline"} size={34} color={colors.muted} /><Text style={s.emptyText}>{t(failed ? "Satıcının elanları yüklənmədi" : "Elan tapılmadı")}</Text>{failed ? <Pressable onPress={() => setRetry(value => value + 1)} style={s.searchButton} accessibilityRole="button"><Text style={s.searchText}>{t("Yenidən yoxla")}</Text></Pressable> : null}</>}</View>}
    />
  </SafeAreaView>;
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.soft },
  header: { flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 13, minHeight: 62 },
  back: { width: 40, height: 44, justifyContent: "center" },
  heading: { flex: 1, color: colors.ink, fontSize: 19, fontWeight: "800" },
  count: { minWidth: 29, height: 29, borderRadius: 15, paddingHorizontal: 7, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center" }, countText: { color: colors.white, fontSize: 14, fontWeight: "800" },
  content: { paddingHorizontal: 13, paddingBottom: 28 },
  profile: { padding: 16, marginTop: 10, borderRadius: 20, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
  identity: { flexDirection: "row", alignItems: "center", gap: 13 }, avatar: { width: 52, height: 52, borderRadius: 17, backgroundColor: colors.paleBrand, alignItems: "center", justifyContent: "center", overflow: "hidden" }, avatarImage: { width: "100%", height: "100%" },
  nameBlock: { flex: 1, gap: 5 }, label: { color: colors.brand, fontSize: 12, fontWeight: "700" }, name: { color: colors.ink, fontSize: 19, fontWeight: "800" },
  stats: { flexDirection: "row", marginTop: 19 }, stat: { flex: 1, flexDirection: "row", alignItems: "center", gap: 7, minHeight: 44 }, statBorder: { borderLeftWidth: 1, borderLeftColor: colors.line, paddingLeft: 10, marginLeft: 7 }, statIcon: { width: 34, height: 40, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: colors.paleBrand }, statCopy: { flex: 1, gap: 5 }, caption: { fontSize: 9, color: colors.muted }, value: { fontSize: 12, fontWeight: "700", color: colors.ink },
  searchRow: { flexDirection: "row", gap: 8, marginVertical: 17 }, searchBox: { flex: 1, flexDirection: "row", gap: 7, alignItems: "center", paddingHorizontal: 11, borderWidth: 1, borderColor: "#DFE5F0", borderRadius: 11, backgroundColor: colors.white }, input: { flex: 1, minWidth: 0, minHeight: 46, fontSize: 13, color: colors.ink }, searchButton: { minHeight: 46, paddingHorizontal: 12, borderRadius: 11, flexDirection: "row", gap: 5, alignItems: "center", justifyContent: "center", backgroundColor: colors.brand }, searchText: { color: colors.white, fontSize: 12, fontWeight: "700" },
  row: { gap: 12, marginBottom: 12, alignItems: "stretch" }, tile: { width: "48%", flexShrink: 1 }, empty: { paddingVertical: 45, alignItems: "center", gap: 14 }, emptyText: { color: colors.muted, fontSize: 14 },
});
