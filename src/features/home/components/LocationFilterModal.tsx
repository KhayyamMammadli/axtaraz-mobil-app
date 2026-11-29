import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../../../theme/colors";
import { useI18n } from "../../../i18n/I18nProvider";

import type { Place } from "../services/placesApi";
import { usePlaces } from "../state/usePlaces";

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[ıİ]/g, "i").replace(/ə/g, "e").toLocaleLowerCase();
}

type LocationFilterModalProps = {
  visible: boolean;
  selectedRegions: Place[];
  selectedMetros: Place[];
  onClose: () => void;
  onApply: (selectedRegions: Place[], selectedMetros: Place[]) => void;
};

export function LocationFilterModal({
  visible,
  selectedRegions,
  selectedMetros,
  onClose,
  onApply,
}: LocationFilterModalProps) {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [view, setView] = useState<"regions" | "metros">("regions");
  const [regionSearch, setRegionSearch] = useState("");
  const [metroSearch, setMetroSearch] = useState("");
  const [draftRegions, setDraftRegions] = useState<Place[]>(selectedRegions);
  const [draftMetros, setDraftMetros] = useState<Place[]>(selectedMetros);

  useEffect(() => {
    if (!visible) return;
    setView("regions");
    setRegionSearch("");
    setMetroSearch("");
    setDraftRegions(selectedRegions);
    setDraftMetros(selectedMetros);
  }, [visible, selectedRegions, selectedMetros]);

  const baku = draftRegions.find((region) => normalize(region.title) === "baki");
  const cities = usePlaces(visible, null);
  const subways = usePlaces(visible && view === "metros" && Boolean(baku), baku?.id ?? null);
  const visibleRegions = cities.places.filter((region) => normalize(region.title).includes(normalize(regionSearch.trim())));
  const visibleMetros = subways.places.filter((station) => normalize(station.title).includes(normalize(metroSearch.trim())));

  const openMetros = () => {
    Keyboard.dismiss();
    setMetroSearch("");
    setView("metros");
  };

  const toggleRegion = (region: Place) => {
    const checked = draftRegions.some((item) => item.id === region.id);
    setDraftRegions(checked ? draftRegions.filter((item) => item.id !== region.id) : [...draftRegions, region]);
    if (normalize(region.title) !== "baki") return;
    if (checked) setDraftMetros([]);
    else openMetros();
  };

  const toggleMetro = (station: Place) => {
    setDraftMetros((current) => current.some((item) => item.id === station.id)
      ? current.filter((item) => item.id !== station.id)
      : [...current, station]);
  };

  const reset = () => {
    setDraftRegions([]);
    setDraftMetros([]);
    setRegionSearch("");
    setMetroSearch("");
    setView("regions");
  };

  const apply = () => {
    onApply(draftRegions, draftMetros);
  };

  const metroSummary = draftMetros.length === 0
    ? t("Fərqi yoxdur")
    : draftMetros.length === 1
      ? draftMetros[0].title
      : draftMetros.length + " " + t("seçildi");

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={view === "metros" ? () => setView("regions") : onClose}
    >
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel={t("Bağla")} />
        <View accessibilityViewIsModal style={[styles.card, { height: height * 0.78, paddingBottom: Math.max(insets.bottom, 12) }]}>
          <View style={styles.handle} />
          <View style={styles.sheetHeader}>
            {view === "metros" ? (
              <Pressable onPress={() => setView("regions")} style={styles.headerButton} accessibilityRole="button" accessibilityLabel={t("Geri")}>
                <Ionicons name="arrow-back" size={21} color={colors.ink} />
              </Pressable>
            ) : null}
            <Text accessibilityRole="header" style={styles.sheetTitle}>{t(view === "metros" ? "Metro" : "Bölgələr")}</Text>
            <Pressable onPress={onClose} style={styles.headerButton} accessibilityRole="button" accessibilityLabel={t("Bağla")}>
              <Ionicons name="close" size={22} color={colors.ink} />
            </Pressable>
          </View>
          {view === "regions" ? (
            <>
              <View style={styles.searchBox}>
                <Ionicons name="search" size={20} color={colors.muted} />
                <TextInput
                  value={regionSearch}
                  onChangeText={setRegionSearch}
                  placeholder={t("Bölgə axtar...")}
                  placeholderTextColor={colors.subtle}
                  style={styles.searchInput}
                  returnKeyType="search"
                  autoCorrect={false}
                  accessibilityLabel={t("Bölgə axtar...")}
                />
                {regionSearch ? (
                  <Pressable onPress={() => setRegionSearch("")} hitSlop={8} accessibilityLabel={t("Təmizlə")}>
                    <Ionicons name="close-circle" size={22} color={colors.muted} />
                  </Pressable>
                ) : null}
              </View>

              <ScrollView
                style={styles.list}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {visibleRegions.map((region) => {
                  const checked = draftRegions.some((item) => item.id === region.id);
                  return (
                    <Pressable
                      key={region.id}
                      onPress={() => toggleRegion(region)}
                      style={[styles.regionRow, checked && styles.regionRowChecked]}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked }}
                    >
                      <View style={[styles.regionCheck, checked && styles.regionCheckChecked]}>
                        {checked ? <Ionicons name="checkmark" size={20} color={colors.white} /> : null}
                      </View>
                      <Text style={styles.regionLabel}>{region.title}</Text>
                    </Pressable>
                  );
                })}
                {cities.loading ? <ActivityIndicator style={styles.emptyText} color={colors.brand} /> : cities.failed ? (
                  <Pressable onPress={cities.retry} accessibilityRole="button" style={styles.retry}>
                    <Text style={styles.emptyText}>{t("Bölgələri yükləmək alınmadı")} · {t("Yenidən yoxla")}</Text>
                  </Pressable>
                ) : visibleRegions.length === 0 ? <Text style={styles.emptyText}>{t("Bölgə tapılmadı")}</Text> : null}

                {baku ? (
                  <Pressable
                    onPress={openMetros}
                    style={styles.metroRow}
                    accessibilityRole="button"
                  >
                    <Ionicons name="train-outline" size={22} color={colors.ink} />
                    <Text style={styles.metroLabel}>{t("Metro")}</Text>
                    <Text style={styles.metroSummary} numberOfLines={1}>{metroSummary}</Text>
                    <Ionicons name="chevron-forward" size={20} color={colors.muted} />
                  </Pressable>
                ) : null}
              </ScrollView>
            </>
          ) : (
            <>
              <View style={styles.searchBox}>
                <Ionicons name="search" size={20} color={colors.muted} />
                <TextInput
                  value={metroSearch}
                  onChangeText={setMetroSearch}
                  placeholder={t("Metro axtar...")}
                  placeholderTextColor={colors.subtle}
                  style={styles.searchInput}
                  returnKeyType="search"
                  autoCorrect={false}
                  accessibilityLabel={t("Metro axtar...")}
                />
                {metroSearch ? (
                  <Pressable onPress={() => setMetroSearch("")} hitSlop={8} accessibilityLabel={t("Təmizlə")}>
                    <Ionicons name="close-circle" size={22} color={colors.muted} />
                  </Pressable>
                ) : null}
              </View>

              <ScrollView
                style={styles.list}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {visibleMetros.map((station) => {
                  const checked = draftMetros.some((item) => item.id === station.id);
                  return (
                    <Pressable
                      key={station.id}
                      onPress={() => toggleMetro(station)}
                      style={styles.metroStationRow}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked }}
                    >
                      <View style={[styles.stationCheck, checked && styles.stationCheckChecked]}>
                        {checked ? <Ionicons name="checkmark" size={16} color={colors.white} /> : null}
                      </View>
                      <Text style={styles.stationLabel}>{station.title}</Text>
                    </Pressable>
                  );
                })}
                {subways.loading ? <ActivityIndicator style={styles.emptyText} color={colors.brand} /> : subways.failed ? (
                  <Pressable onPress={subways.retry} accessibilityRole="button" style={styles.retry}>
                    <Text style={styles.emptyText}>{t("Metroları yükləmək alınmadı")} · {t("Yenidən yoxla")}</Text>
                  </Pressable>
                ) : visibleMetros.length === 0 ? <Text style={styles.emptyText}>{t("Metro tapılmadı")}</Text> : null}
              </ScrollView>
            </>
          )}

          <View style={styles.actions}>
            <Pressable style={styles.resetButton} onPress={reset} accessibilityRole="button">
              <Text style={styles.resetText}>{t("Sıfırla")}</Text>
            </Pressable>
            <Pressable
              style={[styles.applyButton, draftRegions.length === 0 && styles.applyButtonIdle]}
              onPress={apply}
              accessibilityRole="button"
            >
              <Text style={[styles.applyText, draftRegions.length === 0 && styles.applyTextIdle]}>{t("Tətbiq et")}</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: "center", justifyContent: "flex-end", backgroundColor: "rgba(20, 24, 34, 0.4)" },
  card: { width: "100%", maxWidth: 560, flexShrink: 1, paddingHorizontal: 16, paddingTop: 8, borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: colors.white },
  handle: { alignSelf: "center", width: 36, height: 4, borderRadius: 2, backgroundColor: "#D3D7DE" },
  sheetHeader: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 8 },
  sheetTitle: { flex: 1, color: colors.ink, fontSize: 19, fontWeight: "800" },
  headerButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  searchBox: { height: 46, marginBottom: 6, paddingHorizontal: 14, flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 14, borderWidth: 1, borderColor: "#E0E3E8", backgroundColor: colors.white },
  searchInput: { flex: 1, minWidth: 0, height: "100%", paddingVertical: 0, color: colors.ink, fontSize: 15 },
  list: { flex: 1 },
  regionRow: { minHeight: 49, paddingHorizontal: 9, flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 10 },
  regionRowChecked: { backgroundColor: "#F6F7F9" },
  regionCheck: { width: 23, height: 23, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "#C4CAD3", borderRadius: 7, backgroundColor: colors.white },
  regionCheckChecked: { borderColor: colors.brand, backgroundColor: colors.brand },
  regionLabel: { color: colors.ink, fontSize: 16, fontWeight: "500" },
  metroRow: { minHeight: 62, marginTop: 5, paddingHorizontal: 10, flexDirection: "row", alignItems: "center", gap: 10, borderTopWidth: 1, borderTopColor: colors.line },
  metroLabel: { flex: 1, color: colors.ink, fontSize: 18, fontWeight: "500" },
  metroSummary: { maxWidth: "35%", color: colors.muted, fontSize: 15, fontWeight: "500" },
  metroStationRow: { minHeight: 38, paddingHorizontal: 4, flexDirection: "row", alignItems: "center", gap: 10 },
  stationCheck: { width: 17, height: 17, borderWidth: 1.5, borderColor: "#7B7F86", borderRadius: 2, alignItems: "center", justifyContent: "center" },
  stationCheckChecked: { borderColor: colors.brand, backgroundColor: colors.brand },
  stationLabel: { color: colors.ink, fontSize: 15 },
  retry: { minHeight: 44, justifyContent: "center" },
  emptyText: { paddingVertical: 18, color: colors.muted, fontSize: 14, textAlign: "center" },
  actions: { flexDirection: "row", gap: 12, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  resetButton: { flex: 1, height: 42, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#D3D7DE", borderRadius: 11, backgroundColor: colors.white },
  resetText: { color: colors.ink, fontSize: 15, fontWeight: "700" },
  applyButton: { flex: 1, height: 42, alignItems: "center", justifyContent: "center", borderRadius: 11, backgroundColor: colors.brand },
  applyButtonIdle: { backgroundColor: "#FFE7EB" },
  applyText: { color: colors.white, fontSize: 15, fontWeight: "700" },
  applyTextIdle: { color: colors.brand, fontSize: 15, fontWeight: "700" },
});
