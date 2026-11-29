import { useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../../theme/colors";
import { useI18n } from "../../../i18n/I18nProvider";
import type { ListingSeller } from "../services/productsApi";

const weekdays = ["Bazar", "Bazar ertəsi", "Çərşənbə axşamı", "Çərşənbə", "Cümə axşamı", "Cümə", "Şənbə"];
const dayOrder = [1, 2, 3, 4, 5, 6, 0];
type Props = { seller: ListingSeller | null; phone: string; loading: boolean; failed: boolean; onRetry: () => void; onCall: () => void; onOpenSeller: () => void };

export function ListingSellerCard({ seller, phone, loading, failed, onRetry, onCall, onOpenSeller }: Props) {
  const { t } = useI18n();
  const [phonesOpen, setPhonesOpen] = useState(false);
  const [hoursOpen, setHoursOpen] = useState(false);
  const today = (new Date().getUTCDay() + (new Date().getUTCHours() >= 20 ? 1 : 0)) % 7;
  const todayHours = seller?.hours?.find(item => item.day === today);
  const todayLabel = todayHours ? todayHours.closed ? t("Bu gün bağlıdır") : `${t("Bu gün")} ${todayHours.start}–${todayHours.end}` : t("Zəng saatları");
  return <View style={s.card}>
    <Pressable style={s.owner} onPress={onOpenSeller} disabled={!seller?.id} accessibilityRole="button" accessibilityLabel={t("Satıcının bütün elanları")}>
      <View style={s.avatar}>{seller?.avatar ? <Image source={{ uri: seller.avatar }} style={s.avatarImage} /> : <Ionicons name="person-circle-outline" size={44} color="#CFD3D9" />}{seller?.online ? <View style={s.online} /> : null}</View>
      <View style={s.identity}><View style={s.nameRow}><Text style={s.name}>{seller?.name || t("Elan sahibi")}</Text>{seller?.verified ? <Ionicons name="checkmark-circle" size={17} color="#20BF65" /> : null}</View><View style={s.badge}><Text style={s.badgeText}>{t("Elan sahibi")}</Text></View></View>
      {loading ? <ActivityIndicator size="small" color={colors.brand} /> : null}
    </Pressable>
    {failed ? <Pressable onPress={onRetry} style={s.retry} accessibilityRole="button"><Text style={s.hint}>{t("Satıcı məlumatları yüklənmədi.")} <Text style={s.brand}>{t("Yenidən yoxla")}</Text></Text></Pressable> : null}
    <View style={s.actions}>
      <Pressable style={s.follow} onPress={() => Alert.alert(t("İzlə"), t("Satıcını izləmək üçün hesabınıza daxil olun."))} accessibilityRole="button"><Text style={s.followText}>{t("İzlə")}</Text></Pressable>
      <Pressable style={s.all} onPress={onOpenSeller} disabled={!seller?.id} accessibilityRole="button"><Text style={s.allText}>{t("Bütün elanlarına bax")}</Text><Ionicons name="arrow-forward" size={18} color="#514AFF" /></Pressable>
    </View>
    <View style={s.contact}>
      <Pressable style={s.contactHeader} onPress={() => setPhonesOpen(value => !value)} accessibilityRole="button" accessibilityState={{ expanded: phonesOpen }} accessibilityLabel={t("Əlaqə nömrələri")}><Ionicons name="call" size={19} color="#18AE65" /><Text style={[s.headerText, s.phone]}>{phone || t("Nömrə göstərilməyib")}</Text><Ionicons name={phonesOpen ? "chevron-up" : "chevron-down"} size={17} color={colors.ink} /></Pressable>
      {phonesOpen ? <View style={s.expanded}><Text style={s.caption}>{t("Əlaqə nömrələri")}</Text>{phone ? <Pressable onPress={onCall} style={s.phoneRow} accessibilityRole="button" accessibilityLabel={`${t("Zəng et")}: ${phone}`}><Ionicons name="call" size={17} color={colors.ink} /><Text style={s.phoneValue}>{phone}</Text><Text style={s.hint}>{t("Əsas")}</Text></Pressable> : <Text style={s.unavailable}>{t("Telefon nömrəsi mövcud deyil")}</Text>}</View> : null}
      <Pressable style={[s.contactHeader, s.divider]} onPress={() => setHoursOpen(value => !value)} accessibilityRole="button" accessibilityState={{ expanded: hoursOpen }}><Ionicons name="time-outline" size={20} color={colors.ink} /><Text style={s.headerText}>{todayLabel}</Text><Ionicons name={hoursOpen ? "chevron-up" : "chevron-down"} size={17} color={colors.ink} /></Pressable>
      {hoursOpen ? <View style={s.expanded}><Text style={s.caption}>{t("Zəng saatları")}</Text>{dayOrder.map(day => {
        const hours = seller?.hours?.find(item => item.day === day);
        return <View key={day} style={[s.dayRow, day === today && s.today]}><Text style={[s.dayText, day === today && s.todayText]}>{t(weekdays[day])}</Text><Text style={[s.dayText, day === today && s.todayText]}>{hours ? hours.closed ? t("Bağlıdır") : `${hours.start}–${hours.end}` : "—"}</Text></View>;
      })}{!seller?.hours?.length ? <View style={s.notice}><Ionicons name="information-circle" size={14} color={colors.muted} /><Text style={s.noticeText}>{t("Satıcının zəng saatları göstərilməyib.")}</Text></View> : null}</View> : null}
    </View>
  </View>;
}

const s = StyleSheet.create({
  card: { marginHorizontal: 13, marginTop: 12, padding: 15, borderWidth: 1, borderColor: "#DFE5F0", borderRadius: 16, backgroundColor: colors.white },
  owner: { flexDirection: "row", alignItems: "center", gap: 17, paddingVertical: 12 }, avatar: { width: 66, height: 66, borderRadius: 33, borderWidth: 1, borderColor: "#EAF0F7", backgroundColor: "#F8F8F9", alignItems: "center", justifyContent: "center" }, avatarImage: { width: "100%", height: "100%", borderRadius: 33 }, online: { position: "absolute", right: 3, bottom: 4, width: 14, height: 14, borderRadius: 7, backgroundColor: "#20BF65", borderWidth: 2, borderColor: colors.white }, identity: { flex: 1, flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }, nameRow: { flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 1 }, name: { color: colors.ink, fontSize: 15, fontWeight: "800", flexShrink: 1 }, badge: { backgroundColor: "#DDF8E8", borderRadius: 6, paddingHorizontal: 7, paddingVertical: 4 }, badgeText: { fontSize: 10, fontWeight: "800", color: "#0AA94F" },
  actions: { flexDirection: "row", gap: 10, marginTop: 3, marginBottom: 15 }, follow: { minWidth: 80, minHeight: 44, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.brand, alignItems: "center", justifyContent: "center" }, followText: { color: colors.brand, fontSize: 14, fontWeight: "800" }, all: { flex: 1, minHeight: 44, paddingHorizontal: 10, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderWidth: 1, borderColor: "#8C85FF", borderRadius: 10 }, allText: { color: "#514AFF", fontSize: 13, fontWeight: "800", flexShrink: 1, textAlign: "center" },
  contact: { borderRadius: 12, borderWidth: 1, borderColor: "#20C66A", overflow: "hidden" }, contactHeader: { minHeight: 50, paddingHorizontal: 14, paddingVertical: 12, flexDirection: "row", alignItems: "center", gap: 10 }, headerText: { flex: 1, fontSize: 15, fontWeight: "800", color: colors.ink }, phone: { color: "#18AE65" }, divider: { borderTopWidth: 1, borderTopColor: "#E1E4EA" }, expanded: { padding: 14, borderTopWidth: 1, borderTopColor: "#E1E4EA" }, caption: { color: "#6C788E", fontSize: 12, fontWeight: "600", marginBottom: 10 }, phoneRow: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 10 }, phoneValue: { flex: 1, color: colors.ink, fontSize: 14 }, hint: { fontSize: 11, lineHeight: 17, color: colors.muted }, dayRow: { minHeight: 38, paddingHorizontal: 9, paddingVertical: 8, flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8, borderBottomWidth: 1, borderBottomColor: "#E1E4EA" }, dayText: { color: colors.ink, fontSize: 13 }, today: { backgroundColor: "#DBFCE7", borderRadius: 8, borderBottomWidth: 0, marginVertical: 3 }, todayText: { color: "#0AA957" }, notice: { marginTop: 10, borderWidth: 1, borderColor: "#E1E4EA", borderRadius: 9, padding: 11, flexDirection: "row", gap: 4, alignItems: "flex-start" }, noticeText: { flex: 1, fontSize: 11, lineHeight: 16, color: colors.muted }, unavailable: { fontSize: 13, color: colors.muted }, retry: { marginBottom: 10, paddingVertical: 5 }, brand: { color: colors.brand },
});
