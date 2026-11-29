import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useI18n } from "../../../i18n/I18nProvider";

type Toast = { message: string; tone: "success" | "error" };
const AuthToastContext = createContext<(toast: Toast) => void>(() => {});

export function useAuthToast() {
  return useContext(AuthToastContext);
}

export function AuthToastProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<Toast | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), toast.tone === "error" ? 6500 : 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <AuthToastContext.Provider value={setToast}>
      {children}
      {toast ? (
        <View pointerEvents="box-none" style={[styles.overlay, { top: insets.top + 8 }]}>
          <View style={[styles.toast, toast.tone === "error" ? styles.error : styles.success]}>
            <Ionicons name={toast.tone === "error" ? "alert-circle-outline" : "checkmark-circle-outline"} size={22} color="#FFFFFF" />
            <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.message}>{t(toast.message)}</Text>
            <Pressable onPress={() => setToast(null)} hitSlop={8} accessibilityRole="button" accessibilityLabel={t("Bağla")}>
              <Ionicons name="close" size={20} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>
      ) : null}
    </AuthToastContext.Provider>
  );
}

const styles = StyleSheet.create({
  overlay: { position: "absolute", left: 16, right: 16, zIndex: 20 },
  toast: { borderRadius: 14, padding: 12, elevation: 6, flexDirection: "row", alignItems: "center", gap: 10 },
  success: { backgroundColor: "#176044" },
  error: { backgroundColor: "#95243B" },
  message: { flex: 1, color: "#FFFFFF", fontSize: 14, lineHeight: 20 },
});
