import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Linking,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ScrollViewInstance,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useI18n } from "../../../i18n/I18nProvider";
import { colors } from "../../../theme/colors";

type MenuPage = "menu" | "about" | "rules";
type MenuLink = { title: string; icon: keyof typeof Ionicons.glyphMap; page: Exclude<MenuPage, "menu"> };

const menuLinks: MenuLink[] = [
  { title: "Haqqımızda", icon: "flag", page: "about" },
  { title: "Qaydalar", icon: "document-text", page: "rules" },
];

const pageContent: Record<Exclude<MenuPage, "menu">, { title: string; body: string }> = {
  about: {
    title: "Haqqımızda",
    body: "Axtar.az Azərbaycanın ən yeni, ən sərfəli və ən yenilikçi elan platformasıdır. Bizimlə iş görmək sizə sərf edəcək.",
  },
  rules: {
    title: "Qaydalar",
    body: "Saytda yerləşdirilmiş elanların məzmununa görə Axtar.az məsuliyyət daşımır. Satıcı ilə alıcı arasında baş verən razılaşmalara görə sayt məsuliyyət daşımır.",
  },
};

type Props = {
  visible: boolean;
  onClose: () => void;
};

export function MenuModal({ visible, onClose }: Props) {
  const { t } = useI18n();
  const [page, setPage] = useState<MenuPage>("menu");
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const contactY = useRef(0);

  useEffect(() => {
    if (visible) {
      setPage("menu");
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    }
  }, [visible]);

  const openContact = () => {
    setPage("menu");
    requestAnimationFrame(() => scrollRef.current?.scrollTo({ y: contactY.current, animated: true }));
  };

  const openUrl = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(t("Açılmadı"), t("Bu əməliyyat üçün uyğun tətbiq tapılmadı."));
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={() => (page === "menu" ? onClose() : setPage("menu"))}
    >
      <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
        <View style={styles.header}>
          {page === "menu" ? (
            <View style={styles.wordmark}><Image source={require("../../../../assets/images/menu/logo.jpeg")} style={styles.logo} resizeMode="contain" accessibilityLabel="Axtar.az" /></View>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("Menyuya qayıt")}
              onPress={() => setPage("menu")}
              style={styles.backButton}
            >
              <Ionicons name="arrow-back" size={22} color="#17191F" />
            </Pressable>
          )}
          {page !== "menu" ? (
            <Text style={styles.pageTitle}>{t(pageContent[page].title)}</Text>
          ) : null}
          <Pressable
            onPress={onClose}
            style={styles.closeButton}
            accessibilityRole="button"
            accessibilityLabel={t("Menyunu bağla")}
            hitSlop={6}
          >
            <Ionicons name="close" size={25} color="#17191F" />
          </Pressable>
        </View>

        {page === "menu" ? (
          <ScrollView
            ref={scrollRef}
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.navigation}>
              {menuLinks.map((item) => (
                <Pressable
                  key={item.page}
                  onPress={() => setPage(item.page)}
                  style={({ pressed }) => [styles.navigationRow, pressed && styles.pressed]}
                  accessibilityRole="button"
                >
                  <Ionicons name={item.icon} size={24} color="#C6CBD3" />
                  <Text style={styles.navigationLabel}>{t(item.title)}</Text>
                </Pressable>
              ))}
              <Pressable
                onPress={openContact}
                style={({ pressed }) => [styles.navigationRow, pressed && styles.pressed]}
                accessibilityRole="button"
              >
                <Ionicons name="call" size={24} color="#C6CBD3" />
                <Text style={styles.navigationLabel}>{t("Əlaqə")}</Text>
              </Pressable>
            </View>

            <View style={styles.separator} />

            <View style={styles.contactList} onLayout={event => { contactY.current = event.nativeEvent.layout.y; }}>
              <ContactRow
                icon="at"
                label="Email:"
                value="support@axtar.az"
                onPress={() => openUrl("mailto:support@axtar.az")}
              />
              <ContactRow
                icon="call"
                label="Nömrə:"
                value="+99450 000 00 00"
                onPress={() => openUrl("tel:+994500000000")}
              />
              <ContactRow
                icon="location"
                label="Ünvan:"
                value="Bəşir Abbasquluzadə 46/2"
                onPress={() =>
                  openUrl("https://maps.google.com/?q=B%C9%99%C5%9Fir+Abbasquluzad%C9%99+46%2F2+Baku")
                }
              />
            </View>

            <View style={styles.separator} />

            <View style={styles.socialSection}>
              <Text style={styles.sectionLabel}>{t("Sosial şəbəkələr")}</Text>
              <View style={styles.socialRow}>
                <Image source={require("../../../../assets/images/menu/Facebook.png")} style={styles.socialIcon} accessibilityLabel="Facebook" />
                <Image source={require("../../../../assets/images/menu/Instagram.png")} style={styles.socialIcon} accessibilityLabel="Instagram" />
                <Image source={require("../../../../assets/images/menu/Linkedin.png")} style={styles.socialIcon} accessibilityLabel="LinkedIn" />
                <Image source={require("../../../../assets/images/menu/WhatsApp.png")} style={styles.socialIcon} accessibilityLabel="WhatsApp" />
              </View>
            </View>

            <View style={styles.paymentSection}>
              <Image source={require("../../../../assets/images/menu/payment-item.png")} style={styles.paymentImage} resizeMode="contain" accessibilityLabel={t("Ödəniş üsulları")} />
            </View>

            <Text style={styles.copyright}>{t("© Müəllif hüquqları qorunur ©2025")}</Text>
          </ScrollView>
        ) : (
          <View style={styles.detailPage}>
            <View style={styles.detailIcon}>
              <Ionicons
                name={page === "about" ? "information-circle-outline" : "shield-checkmark-outline"}
                size={30}
                color="#F14350"
              />
            </View>
            <Text style={styles.detailTitle}>{pageContent[page].title}</Text>
            <Text style={styles.detailBody}>{t(pageContent[page].body)}</Text>
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );
}

function ContactRow({
  icon,
  label,
  value,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  onPress: () => void;
}) {
  const { t } = useI18n();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.contactRow, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`${t(label)} ${value}`}
    >
      <View style={styles.contactIcon}>
        <Ionicons name={icon} size={20} color="#17191F" />
      </View>
      <View style={styles.contactCopy}>
        <Text style={styles.contactLabel}>{t(label)}</Text>
        <Text style={styles.contactValue}>{value}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  header: {
    minHeight: 90,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  wordmark: { flex: 1 },
  logo: { width: 130, height: 34 },
  pageTitle: { flex: 1, marginLeft: 14, color: colors.ink, fontSize: 16, fontWeight: "800" },
  backButton: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: colors.soft },
  closeButton: { width: 50, height: 50, borderRadius: 25, alignItems: "center", justifyContent: "center", backgroundColor: "#F3F4F6" },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 12 },
  navigation: { paddingHorizontal: 25, paddingTop: 24, paddingBottom: 24 },
  navigationRow: { minHeight: 55, flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 10, borderRadius: 12 },
  navigationLabel: { flex: 1, color: colors.ink, fontSize: 18, fontWeight: "800", letterSpacing: -0.2 },
  pressed: { backgroundColor: colors.soft },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.line, marginHorizontal: 18 },
  contactList: { paddingHorizontal: 25, paddingTop: 12, paddingBottom: 12 },
  contactRow: { minHeight: 68, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 6, borderRadius: 12 },
  contactIcon: { width: 30, alignItems: "center" },
  contactCopy: { flex: 1, gap: 3 },
  contactLabel: { color: "#B6B8C2", fontSize: 16, fontWeight: "600" },
  contactValue: { color: colors.ink, fontSize: 16, fontWeight: "700" },
  socialSection: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 23, marginTop: 26, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  sectionLabel: { color: "#B6B8C2", fontSize: 16, fontWeight: "500" },
  socialRow: { flexDirection: "row", alignItems: "center", gap: 30, marginTop: 22 },
  socialIcon: { width: 21, height: 21, resizeMode: "contain" },
  paymentImage: { width: "100%", maxWidth: 310, aspectRatio: 292 / 24 },
  paymentSection: { minHeight: 58, paddingHorizontal: 24, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  copyright: { paddingHorizontal: 24, paddingTop: 20, paddingBottom: 14, color: colors.ink, fontSize: 14, fontWeight: "500" },
  detailPage: { flex: 1, paddingHorizontal: 20, paddingTop: 28 },
  detailIcon: { width: 56, height: 56, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: colors.paleBrand },
  detailTitle: { marginTop: 18, color: colors.ink, fontSize: 20, fontWeight: "700" },
  detailBody: { marginTop: 10, color: colors.muted, fontSize: 14, lineHeight: 22 },
});
