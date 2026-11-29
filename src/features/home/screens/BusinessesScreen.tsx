import { useMemo } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useI18n } from "../../../i18n/I18nProvider";
import { colors } from "../../../theme/colors";
import { BusinessCard } from "../components/BusinessCard";
import { FilterSection, type FilterGroup, type FilterValues } from "../components/FilterSection";
import type { Business } from "../data/homeData";

type Props = {
  businesses: Business[];
  loading: boolean;
  error: boolean;
  hasMore: boolean;
  filters: FilterValues;
  query: string;
  onFiltersChange: (values: FilterValues) => void;
  onPromote: () => void;
  onBack: () => void;
  onSelect: (business: Business) => void;
  onLoadMore: () => void;
};

export const defaultBusinessFilters: FilterValues = { date: ["newest"] };

const categoryLabels = [
  "Nəqliyyat", "Elektronika", "Daşınmaz Əmlak", "Xidmətlər", "Telefonlar",
  "Şəxsi Əşyalar", "Kompüterlər", "Ev və bağ üçün", "Məişət texnikası",
];

const categoryName = (business: Business) => business.category === "Elektroika" ? "Elektronika" : business.category;

const features = [
  { id: "credit", label: "Kredit var", icon: "card-outline" },
  { id: "open", label: "Açıqdır" },
  { id: "delivery", label: "Çatdırılma var", icon: "car-outline" },
  { id: "discounts", label: "Endirimlər", icon: "pricetag", iconColor: "#B140FF" },
  { id: "alwaysOpen", label: "24/7" },
] as const;

function filterBusinesses(businesses: Business[], filters: FilterValues) {
  const categories = filters.category ?? [];
  const filtered = businesses.filter((business) => !categories.length || categories.some((category) => category === categoryName(business)));
  const direction = filters.date?.includes("oldest") ? 1 : -1;
  return filtered.sort((a, b) => direction * ((a.createdAt ?? "").localeCompare(b.createdAt ?? "")));
}

export function BusinessesScreen({
  businesses, loading, error, hasMore, filters, query, onFiltersChange, onPromote, onBack, onSelect, onLoadMore,
}: Props) {
  const { t, language } = useI18n();
  const groups = useMemo<FilterGroup[]>(() => {
    const categories = new Set(categoryLabels);
    for (const business of businesses) {
      const category = categoryName(business);
      if (category) categories.add(category);
    }
    return [
      { title: "Tarixə görə", fields: [{
        id: "date", label: "Tarixə görə", icon: "funnel-outline",
        options: [{ value: "newest", label: "Ən yenilər" }, { value: "oldest", label: "Ən köhnələr" }, { value: "views", label: "Ən çox baxılanlar", disabled: true }],
      }] },
      { title: "Biznes kateqoriyaları", previewSize: 7, fields: [{
        id: "category", label: "Biznes kateqoriyaları", multiple: true,
        options: [...categories].map((label) => ({ value: label, label })),
      }] },
      { title: "Biznes filtrləri", fields: features.map((feature) => ({
        ...feature, disabled: true, options: [{ value: "yes", label: feature.label }],
      })) },
    ];
  }, [businesses]);
  const matchingBusinesses = useMemo(() => {
    const search = query.trim().toLocaleLowerCase(language);
    return search ? businesses.filter((business) => business.name.toLocaleLowerCase(language).includes(search)) : businesses;
  }, [businesses, language, query]);
  const visibleBusinesses = useMemo(() => filterBusinesses(matchingBusinesses, filters), [matchingBusinesses, filters]);

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.back} accessibilityRole="button" accessibilityLabel={t("Geri")}>
          <Ionicons name="arrow-back" size={23} color={colors.ink} />
        </Pressable>
        <Text style={styles.title}>{t("Bizneslər")}</Text>
      </View>
      <FilterSection
        groups={groups}
        values={filters}
        defaults={defaultBusinessFilters}
        onChange={onFiltersChange}
        countResults={(values) => filterBusinesses(matchingBusinesses, values).length}
        notice="Bu seçim üçün məlumat mövcud deyil."
      />
      <FlatList
        data={visibleBusinesses}
        keyboardShouldPersistTaps="handled"
        numColumns={2}
        keyExtractor={(business) => business.id}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={styles.cell}>
            <BusinessCard variant="directory" business={item} onPress={() => onSelect(item)} />
          </View>
        )}
        ListEmptyComponent={!loading && !error ? <Text style={styles.status}>{t("Biznes tapılmadı")}</Text> : undefined}
        ListFooterComponent={
          <>
            {loading ? (
              <ActivityIndicator style={styles.footer} color={colors.brand} />
            ) : error || hasMore ? (
              <Pressable style={styles.footer} onPress={onLoadMore} accessibilityRole="button">
                <Text style={styles.action}>{t(error ? "Yenidən yoxla" : "Daha çox")}</Text>
                {error ? <Text style={styles.status}>{t("Biznesləri yükləmək alınmadı")}</Text> : null}
              </Pressable>
            ) : null}
            <View style={styles.promo}>
              <View style={styles.promoTop}>
                <View style={styles.promoBadge}><Ionicons name="checkmark" size={28} color="white" /></View>
                <View style={styles.promoBody}>
                  <Text style={styles.promoTitle}>{t("Biznesiniz daha çox görünsün.")}</Text>
                  <Text style={styles.promoSubtitle}>{t("Seçilmiş olun və minlərlə müştəriyə çatın.")}</Text>
                  {([
                    ["search", "Axtarışlarda ön sıralarda"],
                    ["eye", "Daha çox baxış"],
                    ["person", "Daha çox müştəri"],
                  ] as const).map(([icon, label]) => (
                    <View key={label} style={styles.benefit}>
                      <Ionicons name={icon} size={15} color="#B77E07" />
                      <Text style={styles.benefitText}>{t(label)}</Text>
                    </View>
                  ))}
                </View>
              </View>
              <Pressable style={styles.promoButton} onPress={onPromote} accessibilityRole="button">
                <Text style={styles.promoButtonText}>{t("Seçilmiş ol")}</Text>
                <Ionicons name="arrow-forward" size={20} color="white" />
              </Pressable>
            </View>
          </>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#FFFFFF" },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 12, gap: 8 },
  back: { width: 44, height: 48, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 20, fontWeight: "800", color: colors.ink },
  list: { paddingHorizontal: 15, paddingTop: 22, paddingBottom: 26, gap: 14 },
  row: { columnGap: "3%" },
  cell: { width: "48.5%" },
  footer: { minHeight: 48, justifyContent: "center", alignItems: "center", gap: 4 },
  action: { color: colors.brand, fontWeight: "700" },
  promo: { marginTop: 7, borderWidth: 1, borderColor: "#F3DCA8", borderRadius: 17, backgroundColor: "#FCF8EE", padding: 15, gap: 15 },
  promoTop: { flexDirection: "row", alignItems: "flex-start", gap: 11 },
  promoBadge: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#FFAA05", justifyContent: "center", alignItems: "center" },
  promoBody: { flex: 1 },
  promoTitle: { color: "#20263A", fontSize: 18, fontWeight: "800", marginBottom: 7 },
  promoSubtitle: { color: "#687184", fontSize: 14, marginBottom: 9 },
  benefit: { flexDirection: "row", alignItems: "center", gap: 9, marginTop: 8 },
  benefitText: { color: "#20263A", fontSize: 13 },
  promoButton: { minHeight: 46, backgroundColor: "#FFAA05", borderRadius: 12, flexDirection: "row", gap: 10, alignItems: "center", justifyContent: "center" },
  promoButtonText: { color: "white", fontSize: 15, fontWeight: "800" },
  status: { textAlign: "center", color: colors.muted },
});
