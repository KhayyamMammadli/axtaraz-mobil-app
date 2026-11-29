import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { fetchCategories, type CatalogCategory } from "../services/categoriesApi";
import { useI18n } from "../../../i18n/I18nProvider";

type Props = {
  visible: boolean;
  onClose: () => void;
  onSelect: (categoryPath: string, category: CatalogCategory) => void;
};

export function CatalogModal({ visible, onClose, onSelect }: Props) {
  const { t, language } = useI18n();
  const [path, setPath] = useState<CatalogCategory[]>([]);
  const [search, setSearch] = useState("");
  const [categories, setCategories] = useState<CatalogCategory[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [failedIcons, setFailedIcons] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (visible) {
      setPath([]);
      setSearch("");
    }
  }, [visible]);

  useEffect(() => {
    if (!visible || categories !== null) return;
    const request = new AbortController();
    setFailed(false);
    void fetchCategories(request.signal).then((result) => {
      if (!request.signal.aborted) setCategories(result);
    }).catch(() => {
      if (!request.signal.aborted) setFailed(true);
    });
    return () => request.abort();
  }, [visible, categories, attempt]);

  const currentCategories = path.length
    ? path[path.length - 1].children ?? []
    : categories ?? [];
  const visibleCategories = useMemo(() => {
    const query = search.trim().toLocaleLowerCase(language);
    return query
      ? currentCategories.filter((category) =>
          t(category.name).toLocaleLowerCase(language).includes(query),
        )
      : currentCategories;
  }, [currentCategories, search, language, t]);

  const goBack = () => {
    if (path.length) {
      setPath((current) => current.slice(0, -1));
      setSearch("");
    } else {
      onClose();
    }
  };

  const openCategory = (category: CatalogCategory) => {
    if (category.children?.length) {
      setPath((current) => [...current, category]);
      setSearch("");
      return;
    }
    onSelect([...path, category].map((item) => item.name).join(" / "), category);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={goBack}
    >
      <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
        <View style={styles.header}>
          <Pressable
            onPress={goBack}
            style={styles.headerButton}
            accessibilityRole="button"
            accessibilityLabel={path.length ? "Əvvəlki kateqoriyaya qayıt" : "Kataloqu bağla"}
          >
            <Ionicons
              name={path.length ? "arrow-back" : "close"}
              size={23}
              color="#252632"
            />
          </Pressable>
          <View style={styles.headerTitleWrap}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {path.length ? t(path[path.length - 1].name) : t("Kataloq")}
            </Text>
          </View>
          <Pressable
            onPress={onClose}
            style={styles.doneButton}
            accessibilityRole="button"
            accessibilityLabel={t("Bağla")}
          >
            <Text style={styles.doneText}>{t("Bağla")}</Text>
          </Pressable>
        </View>

        {path.length > 0 ? (
          <View style={styles.breadcrumb}>
            <Text style={styles.breadcrumbText} numberOfLines={1}>
              {["Bütün kateqoriyalar", ...path.map((item) => t(item.name))].join("  ›  ")}
            </Text>
          </View>
        ) : (
          <View style={styles.intro}>
            <Text style={styles.introTitle}>{t("Kateqoriya seçin")}</Text>
            <Text style={styles.introSubtitle}>
              Elanlara rahat baxmaq üçün bölməni seçin
            </Text>
          </View>
        )}

        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={19} color="#8B91A1" />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={t("Kateqoriya axtar")}
            placeholderTextColor="#969BA8"
            returnKeyType="search"
            style={styles.searchInput}
            accessibilityLabel={t("Kateqoriya axtar")}
          />
          {search.length > 0 ? (
            <Pressable
              onPress={() => setSearch("")}
              hitSlop={10}
              accessibilityLabel={t("Axtarışı təmizlə")}
            >
              <Ionicons name="close-circle" size={19} color="#A5A9B4" />
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          style={styles.list}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {visibleCategories.map((category) => {
            const hasChildren = Boolean(category.children?.length);
            return (
              <Pressable
                key={category.id}
                onPress={() => openCategory(category)}
                style={({ pressed }) => [
                  styles.categoryRow,
                  pressed && styles.categoryRowPressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel={category.name}
                accessibilityHint={
                  hasChildren
                    ? "Alt kateqoriyaları açır"
                    : "Bu kateqoriyanı seçir"
                }
              >
                <View style={styles.iconWrap}>
                  {category.iconUrl && !failedIcons[category.iconUrl] ? (
                    <Image source={{ uri: category.iconUrl }} style={styles.categoryIcon} resizeMode="contain" onError={() => {
                      const url = category.iconUrl;
                      if (url) setFailedIcons((current) => ({ ...current, [url]: true }));
                    }} />
                  ) : <Ionicons name="grid-outline" size={24} color="#9BA4B5" />}
                </View>
                <Text style={styles.categoryName} numberOfLines={2}>
                  {category.name}
                </Text>
                {hasChildren ? (
                  <Ionicons
                    name="chevron-forward"
                    size={20}
                    color="#9BA4B5"
                  />
                ) : (
                  <Ionicons
                    name="arrow-forward"
                    size={17}
                    color="#C3C7D0"
                  />
                )}
              </Pressable>
            );
          })}
          {categories === null ? (
            <View style={styles.emptyState}>
              {failed ? (
                <Pressable onPress={() => { setFailed(false); setAttempt((value) => value + 1); }} accessibilityRole="button" style={styles.retry}>
                  <Text style={styles.emptyTitle}>{t("Kateqoriyaları yükləmək alınmadı")}</Text>
                  <Text style={styles.doneText}>{t("Yenidən yoxla")}</Text>
                </Pressable>
              ) : <ActivityIndicator color="#F43D56" accessibilityLabel={t("Kataloq")} />}
            </View>
          ) : visibleCategories.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="search-outline" size={28} color="#A1A6B2" />
              <Text style={styles.emptyTitle}>{t("Kateqoriya tapılmadı")}</Text>
              <Text style={styles.emptyText}>{t("Axtarış sözünü dəyişin.")}</Text>
            </View>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  header: {
    minHeight: 62,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#ECEEF2",
  },
  headerButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F5F6F8",
  },
  headerTitleWrap: { flex: 1, minWidth: 0, marginLeft: 12 },
  headerTitle: {
    color: "#20232D",
    fontSize: 17,
    fontWeight: "700",
  },
  doneButton: {
    minWidth: 48,
    paddingVertical: 10,
    alignItems: "flex-end",
    marginLeft: 8,
  },
  doneText: { color: "#F43D56", fontSize: 13, fontWeight: "700" },
  intro: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 13 },
  introTitle: { color: "#20232D", fontSize: 20, fontWeight: "800" },
  introSubtitle: { color: "#858B98", fontSize: 12, marginTop: 5 },
  breadcrumb: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 9 },
  breadcrumbText: { color: "#838A98", fontSize: 11, fontWeight: "500" },
  searchBox: {
    height: 46,
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 9,
    paddingHorizontal: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    borderWidth: 1,
    borderColor: "#E6E8ED",
    borderRadius: 14,
    backgroundColor: "#FAFAFB",
  },
  searchInput: { flex: 1, minWidth: 0, paddingVertical: 0, color: "#252832", fontSize: 14 },
  list: { flex: 1 },
  listContent: { paddingHorizontal: 14, paddingBottom: 20 },
  categoryRow: {
    minHeight: 68,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 15,
  },
  categoryRowPressed: { backgroundColor: "#F4F6FC" },
  iconWrap: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  categoryIcon: { width: 34, height: 34 },
  retry: { alignItems: "center", gap: 8, padding: 10 },
  categoryName: { flex: 1, color: "#252832", fontSize: 15, fontWeight: "500" },
  emptyState: { alignItems: "center", paddingTop: 48 },
  emptyTitle: { marginTop: 10, color: "#333744", fontSize: 15, fontWeight: "700" },
  emptyText: { marginTop: 5, color: "#858B98", fontSize: 12 },
});
