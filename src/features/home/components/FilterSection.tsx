import { useRef, useState, type ComponentRef } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useI18n } from "../../../i18n/I18nProvider";
import { colors } from "../../../theme/colors";

type Option = { value: string; label: string; disabled?: boolean };
export type FilterField = {
  id: string;
  label: string;
  options: readonly Option[];
  multiple?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  disabled?: boolean;
};
export type FilterValues = Record<string, string[]>;
export type FilterGroup = { title: string; fields: readonly FilterField[]; previewSize?: number };

type Props = {
  groups: readonly FilterGroup[];
  values: FilterValues;
  defaults: FilterValues;
  onChange: (values: FilterValues) => void;
  countResults: (values: FilterValues) => number;
  notice?: string;
};

export function FilterSection({ groups, values, defaults, onChange, countResults, notice }: Props) {
  const { t } = useI18n();
  const { width, height } = useWindowDimensions();
  const [draft, setDraft] = useState<FilterValues | null>(null);
  const [expanded, setExpanded] = useState<string[]>([]);
  const [menu, setMenu] = useState<{ field: FilterField; x: number; top: number; bottom: number } | null>(null);
  const anchors = useRef(new Map<string, ComponentRef<typeof Pressable>>());
  const menuWidth = Math.min(225, width - 24);
  const [overlayHeight, setOverlayHeight] = useState(0);
  const viewportHeight = overlayHeight || height;
  const spaceBelow = menu ? viewportHeight - menu.bottom - 17 : 0;
  const spaceAbove = menu ? menu.top - 17 : 0;
  const opensAbove = spaceBelow < 155 && spaceAbove > spaceBelow;

  const choose = (current: FilterValues, field: FilterField, value?: string): FilterValues => {
    const selected = current[field.id] ?? [];
    if (value === undefined) return { ...current, [field.id]: [] };
    const next = field.multiple
      ? selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value]
      : [value];
    return { ...current, [field.id]: next };
  };

  return (
    <>
      <View style={styles.bar}>
        <Pressable style={styles.filterButton} accessibilityRole="button" onPress={() => { setExpanded([]); setDraft(values); }}>
          <Ionicons name="funnel-outline" size={19} color="white" />
          <Text style={styles.filterLabel}>{t("Filter")}</Text>
        </Pressable>
        <ScrollView style={styles.chipScroll} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {groups.flatMap((group) => group.fields).map((field) => (
            <Pressable
              key={field.id}
              style={[styles.chip, values[field.id]?.length && !defaults[field.id]?.length ? styles.activeChip : undefined]}
              accessibilityRole="button"
              accessibilityState={{ expanded: menu?.field.id === field.id }}
              ref={(anchor) => {
                if (anchor) anchors.current.set(field.id, anchor);
                else anchors.current.delete(field.id);
              }}
              onPress={() => {
                anchors.current.get(field.id)?.measureInWindow((x, y, _width, chipHeight) => {
                  setMenu({ field, x, top: y, bottom: y + chipHeight });
                });
              }}
            >
              {field.icon ? <Ionicons name={field.icon} size={20} color={field.iconColor ?? colors.ink} /> : null}
              <Text style={styles.chipText}>{t(field.label)}</Text>
              <Ionicons name={menu?.field.id === field.id ? "chevron-up" : "chevron-down"} size={16} color={colors.ink} />
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {menu ? (
        <Modal transparent animationType="none" visible onRequestClose={() => setMenu(null)}>
          <View style={styles.menuOverlay} onLayout={(event) => setOverlayHeight(event.nativeEvent.layout.height)}>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setMenu(null)} accessibilityLabel={t("Bağla")} />
            <View style={[styles.menu, {
              width: menuWidth,
              left: Math.max(12, Math.min(menu.x, width - menuWidth - 12)),
              top: opensAbove ? undefined : menu.bottom + 5,
              bottom: opensAbove ? viewportHeight - menu.top + 5 : undefined,
              maxHeight: Math.min(360, Math.max(0, opensAbove ? spaceAbove : spaceBelow)),
            }]}>
              <ScrollView keyboardShouldPersistTaps="handled">
                {(!defaults[menu.field.id]?.length ? [{ label: "Hamısı", value: undefined }, ...menu.field.options] : menu.field.options).map((option) => {
                  const selected = values[menu.field.id] ?? [];
                  const checked = option.value === undefined ? !selected.length : selected.includes(option.value);
                  const disabled = option.value !== undefined && (menu.field.disabled || ("disabled" in option && option.disabled));
                  return (
                    <Pressable
                      key={option.value ?? "all"}
                      disabled={disabled}
                      accessibilityRole="button"
                      accessibilityState={{ selected: checked, disabled }}
                      style={[styles.menuOption, checked && styles.menuSelected]}
                      onPress={() => {
                        onChange(choose(values, menu.field, option.value));
                        setMenu(null);
                      }}
                    >
                      <Text style={[styles.optionText, disabled && styles.disabled]}>{t(option.label)}</Text>
                    </Pressable>
                  );
                })}
                {(menu.field.disabled || menu.field.options.some((option) => option.disabled)) && notice ? <Text style={styles.notice}>{t(notice)}</Text> : null}
              </ScrollView>
            </View>
          </View>
        </Modal>
      ) : null}

      {draft ? (
        <Modal transparent animationType="fade" statusBarTranslucent visible onRequestClose={() => setDraft(null)}>
          <View style={styles.backdrop}>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setDraft(null)} accessibilityLabel={t("Bağla")} />
            <SafeAreaView accessibilityViewIsModal style={styles.drawer} edges={["top", "bottom", "left"]}>
              <View style={styles.drawerHeader}>
                <Text style={styles.title}>{t("Filter et")}</Text>
                <Pressable style={styles.close} onPress={() => setDraft(null)} accessibilityRole="button" accessibilityLabel={t("Bağla")}>
                  <Ionicons name="close" size={25} color={colors.ink} />
                </Pressable>
              </View>
              <ScrollView contentContainerStyle={styles.drawerBody}>
                {groups.map((group) => (
                  <View key={group.title} style={styles.group}>
                    <Text style={styles.groupTitle}>
                      {t(group.title)}
                      {group.fields.some((field) => field.multiple) ? (
                        <Text style={styles.count}> ({group.fields.reduce((count, field) => count + (draft[field.id]?.length ?? 0), 0)})</Text>
                      ) : null}
                    </Text>
                    {group.fields.map((field) => {
                      const options = expanded.includes(field.id) ? field.options : field.options.slice(0, group.previewSize);
                      return (
                        <View key={field.id} style={styles.options}>
                          {options.map((option) => {
                            const checked = draft[field.id]?.includes(option.value) ?? false;
                            const disabled = field.disabled || option.disabled;
                            return (
                              <Pressable
                                key={option.value}
                                disabled={disabled}
                                style={styles.checkOption}
                                accessibilityRole={field.multiple || !defaults[field.id]?.length ? "checkbox" : "radio"}
                                accessibilityState={{ checked, disabled }}
                                onPress={() => setDraft(choose(draft, field, !defaults[field.id]?.length && !field.multiple && checked ? undefined : option.value))}
                              >
                                <View style={[styles.checkbox, checked && styles.checked]}>
                                  {checked ? <Ionicons name="checkmark" size={15} color="white" /> : null}
                                </View>
                                <Text style={[styles.optionText, disabled && styles.disabled]}>{t(option.label)}</Text>
                              </Pressable>
                            );
                          })}
                          {options.length < field.options.length ? (
                            <Pressable style={styles.more} onPress={() => setExpanded([...expanded, field.id])} accessibilityRole="button">
                              <Ionicons name="add" size={20} color={colors.brand} />
                              <Text style={styles.count}>{t("Daha çox göstər")}</Text>
                            </Pressable>
                          ) : null}
                        </View>
                      );
                    })}
                    {notice && group.fields.some((field) => field.disabled || field.options.some((option) => option.disabled)) ? (
                      <Text style={styles.notice}>{t(notice)}</Text>
                    ) : null}
                  </View>
                ))}
              </ScrollView>
              <View style={styles.drawerFooter}>
                <Pressable style={styles.reset} onPress={() => setDraft(defaults)} accessibilityRole="button"><Text style={styles.resetText}>{t("Sıfırla")}</Text></Pressable>
                <Pressable style={styles.apply} onPress={() => { onChange(draft); setDraft(null); }} accessibilityRole="button">
                  <Text style={styles.applyText}>{countResults(draft)} {t("nəticə")}</Text>
                </Pressable>
              </View>
            </SafeAreaView>
          </View>
        </Modal>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingVertical: 8, gap: 6, borderTopWidth: StyleSheet.hairlineWidth, borderColor: "#E6E8EC" },
  filterButton: { flexDirection: "row", minHeight: 40, paddingHorizontal: 11, gap: 6, alignItems: "center", borderRadius: 24, backgroundColor: "#354052" },
  filterLabel: { color: "white", fontWeight: "600" },
  chipScroll: { flex: 1 },
  chips: { gap: 7 },
  chip: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 40, borderRadius: 24, borderWidth: 1, borderColor: "#E8EAF0", backgroundColor: "#F6F6F7", paddingHorizontal: 11, gap: 12 },
  activeChip: { borderColor: "#A8B7DB", backgroundColor: "#F2F5FF" },
  chipText: { color: colors.ink, fontSize: 13 },
  menuOverlay: { flex: 1 },
  menu: { position: "absolute", backgroundColor: "white", borderRadius: 22, borderWidth: 1, borderColor: "#EEF0F3", padding: 5, shadowColor: "#172033", shadowOpacity: 0.16, shadowOffset: { width: 0, height: 8 }, shadowRadius: 15, elevation: 8 },
  menuOption: { minHeight: 43, justifyContent: "center", paddingHorizontal: 12, borderRadius: 16 },
  menuSelected: { backgroundColor: "#F4F5F7" },
  backdrop: { flex: 1, backgroundColor: "rgba(14, 18, 26, 0.63)" },
  drawer: { flex: 1, width: "89%", maxWidth: 475, backgroundColor: "white" },
  drawerHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottomWidth: 1, borderColor: "#F0F1F3", minHeight: 64, paddingLeft: 18, paddingRight: 12 },
  title: { color: colors.ink, fontSize: 23, fontWeight: "800" },
  close: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  drawerBody: { paddingHorizontal: 18 },
  group: { borderBottomWidth: 1, borderColor: "#E3E5E9", paddingVertical: 19, gap: 7 },
  groupTitle: { color: colors.ink, fontSize: 16, fontWeight: "800", marginBottom: 5 },
  count: { color: colors.brand, fontSize: 14 },
  options: { gap: 7 },
  checkOption: { flexDirection: "row", alignSelf: "flex-start", alignItems: "center", gap: 8, paddingHorizontal: 9, minHeight: 33, borderRadius: 20, backgroundColor: "#F5F5F6" },
  checkbox: { width: 19, height: 19, borderRadius: 6, borderWidth: 2, borderColor: "#DDE1E7", backgroundColor: "white", alignItems: "center", justifyContent: "center" },
  checked: { borderColor: "#515BFF", backgroundColor: "#515BFF" },
  optionText: { color: colors.ink, fontSize: 14 },
  disabled: { color: "#737C8C" },
  notice: { color: colors.muted, fontSize: 12, padding: 6 },
  more: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 34 },
  drawerFooter: { flexDirection: "row", gap: 9, paddingHorizontal: 18, paddingVertical: 10 },
  reset: { flex: 1, alignItems: "center", justifyContent: "center", minHeight: 46, borderRadius: 14, backgroundColor: "#F4F4F5" },
  apply: { flex: 1, alignItems: "center", justifyContent: "center", minHeight: 46, borderRadius: 14, backgroundColor: colors.brand },
  resetText: { color: colors.ink, fontWeight: "800" },
  applyText: { color: "white", fontWeight: "800" },
});
