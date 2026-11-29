import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { FavoriteTabIcon } from "../components/FavoriteTabIcon";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../../../theme/colors";
import { useI18n } from "../../../i18n/I18nProvider";
import { useAuthToast } from "../components/AuthToast";
import {
  AuthError, registerCustomer, requestPasswordReset, resetPassword, sendOtp, signIn,
  verifyRegistration, type AuthSession,
} from "../services/authApi";

const rememberedPhoneKey = "axtar:remembered-login-phone";

function maskPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  const localDigits = (digits.length >= 12 && digits.startsWith("994") ? `0${digits.slice(3)}`
    : digits && !digits.startsWith("0") ? `0${digits}` : digits).slice(0, 10);
  if (!localDigits) return "";
  if (localDigits.length <= 3) return `(${localDigits}`;
  const subscriber = [localDigits.slice(3, 6), localDigits.slice(6, 8), localDigits.slice(8)];
  return `(${localDigits.slice(0, 3)}) ${subscriber.filter(Boolean).join("-")}`;
}

type AuthPage = "login" | "register" | "verify" | "forgot" | "reset";
type Props = { onHome: () => void; onFavorites: () => void; onLoginSuccess: (session: AuthSession) => void };

export function AuthScreen({ onHome, onFavorites, onLoginSuccess }: Props) {
  const { t } = useI18n();
  const showToast = useAuthToast();
  const [page, setPage] = useState<AuthPage>("login");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [name, setName] = useState("");
  const [surname, setSurname] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState<"submit" | "resend" | null>(null);
  const [retryAt, setRetryAt] = useState(0);
  const [now, setNow] = useState(Date.now);
  const activeRequest = useRef<AbortController | null>(null);
  const editedPhone = useRef(false);
  const insets = useSafeAreaInsets();
  const codeRequired = page === "verify" || page === "reset";
  const resendWait = Math.max(0, Math.ceil((retryAt - now) / 1000));

  useEffect(() => {
    let mounted = true;
    void AsyncStorage.getItem(rememberedPhoneKey).then((savedPhone) => {
      if (mounted && savedPhone && !editedPhone.current) {
        setPhone(maskPhone(savedPhone));
        setRemember(true);
      }
    }).catch(() => {});
    return () => {
      mounted = false;
      activeRequest.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!resendWait) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.min(1000, retryAt - now));
    return () => clearTimeout(timer);
  }, [now, resendWait, retryAt]);

  const changePage = (next: AuthPage) => {
    setPage(next);
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    setOtp("");
    setRetryAt(0);
  };

  const setRetryDelay = (seconds = 30) => {
    const time = Date.now();
    setNow(time);
    setRetryAt(time + seconds * 1000);
  };

  const goTo = (next: AuthPage) => {
    if (!activeRequest.current) changePage(next);
  };

  const fail = (message: string) => showToast({ tone: "error", message });
  const succeed = (message: string) => showToast({ tone: "success", message });

  const runRequest = async <T,>(
    action: "submit" | "resend",
    request: (signal: AbortSignal) => Promise<T>,
    onSuccess: (result: T) => void,
  ) => {
    if (activeRequest.current) return;
    Keyboard.dismiss();
    const controller = new AbortController();
    activeRequest.current = controller;
    setPending(action);
    const timeout = setTimeout(() => {
      if (activeRequest.current !== controller || controller.signal.aborted) return;
      controller.abort();
      activeRequest.current = null;
      setPending(null);
      fail("Sorğunun vaxtı bitdi. Yenidən cəhd edin.");
    }, 15000);

    try {
      const result = await request(controller.signal);
      if (!controller.signal.aborted) onSuccess(result);
    } catch (error) {
      if (controller.signal.aborted) return;
      if (page === "login" && error instanceof AuthError && error.verificationRequired) changePage("verify");
      fail(error instanceof AuthError ? error.message : "Bağlantı xətası baş verdi. Yenidən cəhd edin.");
    } finally {
      clearTimeout(timeout);
      if (activeRequest.current === controller) {
        activeRequest.current = null;
        if (!controller.signal.aborted) setPending(null);
      }
    }
  };

  const finishSignIn = (result: { session: AuthSession; message?: string }) => {
    const savePhone = remember
      ? AsyncStorage.setItem(rememberedPhoneKey, phone)
      : AsyncStorage.removeItem(rememberedPhoneKey);
    void savePhone.catch(() => {});
    succeed(result.message ?? (page === "verify" ? "Mobil nömrə təsdiqləndi." : "Uğurla daxil oldunuz."));
    onLoginSuccess(result.session);
  };

  const submit = () => {
    if (!/^\(0\d{2}\) \d{3}-\d{2}-\d{2}$/.test(phone)) return fail("Mobil nömrəni (050) 000-00-00 formatında daxil edin.");
    if (codeRequired && !/^\d{6}$/.test(otp)) return fail("Altı rəqəmli təsdiq kodunu daxil edin.");

    const passwordFields = { password, password_confirmation: confirmPassword };
    switch (page) {
      case "login":
        if (!password) return fail("Şifrəni daxil edin.");
        return void runRequest("submit", (signal) => signIn(phone, password, signal), finishSignIn);
      case "verify":
        return void runRequest("submit", (signal) => verifyRegistration(phone, otp, signal), finishSignIn);
      case "forgot":
        return void runRequest("submit", (signal) => requestPasswordReset(phone, signal), (result) => {
          changePage("reset");
          setRetryDelay(result.retryAfter);
          succeed(result.message ?? "Təsdiq kodu göndərildi.");
        });
      case "register":
      case "reset":
        if (page === "register" && (!name.trim() || !surname.trim() || !email.trim())) {
          return fail("Ad, soyad və e-poçt ünvanını daxil edin.");
        }
        if (password.length < 8) return fail("Şifrə ən azı 8 simvol olmalıdır.");
        if (password !== confirmPassword) return fail("Şifrə və təkrar şifrəni eyni daxil edin.");
        if (page === "reset") {
          return void runRequest("submit", (signal) => resetPassword(phone, otp, passwordFields, signal), (message) => {
            changePage("login");
            succeed(message ?? "Şifrə uğurla yeniləndi.");
          });
        }
        return void runRequest("submit", (signal) => registerCustomer({
          mobile_number: phone, name: name.trim(), last_name: surname.trim(), email: email.trim(), ...passwordFields,
        }, signal), (result) => {
          changePage("verify");
          if (result.failed) {
            if (result.retryAfter) setRetryDelay(result.retryAfter);
            fail(result.message ?? "Təsdiq kodu göndərilmədi.");
          } else {
            setRetryDelay(result.retryAfter);
            succeed(result.message ?? "Qeydiyyat tamamlandı. Təsdiq kodu göndərildi.");
          }
        });
    }
  };

  const resend = () => {
    if (resendWait) return;
    const request = page === "reset" ? requestPasswordReset : sendOtp;
    void runRequest("resend", (signal) => request(phone, signal), (result) => {
      setOtp("");
      setRetryDelay(result.retryAfter);
      succeed(result.message ?? "Təsdiq kodu göndərildi.");
    });
  };

  const labels = {
    login: ["Xoş gəlmisiniz", "Zəhmət olmasa giriş üçün məlumatları daxil edin", "Daxil olun", "Giriş edilir…"],
    register: ["Qeydiyyat", "Zəhmət olmasa qeydiyyat üçün məlumatları daxil edin", "Qeydiyyatdan keç", "Qeydiyyat aparılır…"],
    verify: ["Mobil nömrənin təsdiqi", "SMS ilə göndərilən 6 rəqəmli kodu daxil edin.", "Nömrəni təsdiqlə", "Kod yoxlanılır…"],
    forgot: ["Şifrəmi unutmuşam", "Şifrənizi sıfırlamaq üçün mobil nömrənizi daxil edin.", "Kod göndər", "Kod göndərilir…"],
    reset: ["Yeni şifrə", "SMS kodunu və yeni şifrənizi daxil edin.", "Şifrəni yenilə", "Şifrə yenilənir…"],
  };
  const [title, subtitle, submitLabel, busyLabel] = labels[page];

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <KeyboardAvoidingView style={styles.keyboard} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: 105 + insets.bottom }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.form, page === "login" && styles.loginForm]}>
            <View style={styles.logoMark}><View style={styles.logoCircle} /><Text style={styles.logo}>{t("axtar.az")}</Text></View>
            <Text style={styles.heading}>{t(title)}</Text>
            <Text style={styles.subtitle}>{t(subtitle)}</Text>

            {page === "register" ? (
              <>
                <InputField label="Ad" icon="person-outline" value={name} onChangeText={setName} editable={!pending} placeholder={t("Adınız")} />
                <InputField label="Soyad" icon="person-outline" value={surname} onChangeText={setSurname} editable={!pending} placeholder={t("Soyadınız")} />
              </>
            ) : null}

            <InputField
              label="Mobil nömrə"
              icon="call"
              value={phone}
              editable={!pending && !codeRequired}
              onChangeText={(value) => {
                editedPhone.current = true;
                setPhone(maskPhone(value));
              }}
              placeholder={t("(050) 000-00-00")}
              keyboardType="phone-pad"
              autoComplete="tel"
            />

            {page === "register" ? (
              <InputField label="E-poçt ünvanı" icon="mail" value={email} onChangeText={setEmail} editable={!pending} placeholder={t("hello@mail.com")} keyboardType="email-address" autoCapitalize="none" />
            ) : null}

            {page === "login" || page === "register" || page === "reset" ? (
              <>
                <InputField
                  label={page === "reset" ? "Yeni şifrə" : "Şifrə"}
                  icon="lock-closed"
                  value={password}
                  onChangeText={setPassword}
                  editable={!pending}
                  placeholder={t("Şifrənizi daxil edin")}
                  secureTextEntry={!showPassword}
                  rightAction={() => setShowPassword((value) => !value)}
                  rightIcon={showPassword ? "eye-off-outline" : "eye-outline"}
                />
                {page === "register" || page === "reset" ? (
                  <InputField
                    label="Şifrənin təkrarı"
                    icon="lock-closed"
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    editable={!pending}
                    placeholder={t("Şifrəni təkrar daxil edin")}
                    secureTextEntry={!showPassword}
                    rightAction={() => setShowPassword((value) => !value)}
                    rightIcon={showPassword ? "eye-off-outline" : "eye-outline"}
                  />
                ) : null}
              </>
            ) : null}

            {codeRequired ? (
              <InputField label="SMS kodu" icon="key-outline" value={otp}
                onChangeText={(value) => setOtp(value.replace(/\D/g, "").slice(0, 6))}
                editable={!pending} placeholder={t("6 rəqəmli kod")} keyboardType="number-pad" autoComplete="one-time-code" />
            ) : null}

            {page === "login" ? (
              <View style={styles.loginOptions}>
                <Pressable onPress={() => setRemember((value) => !value)} style={styles.remember} accessibilityRole="checkbox" accessibilityState={{ checked: remember }}>
                  <View style={[styles.smallCheckbox, remember && styles.smallCheckboxChecked]}>{remember ? <Ionicons name="checkmark" size={12} color="#FFFFFF" /> : null}</View>
                  <Text style={styles.optionText}>{t("Məni yadda saxla")}</Text>
                </Pressable>
                <Pressable onPress={() => goTo("forgot")}><Text style={styles.linkText}>{t("Şifrəni unutmusunuz?")}</Text></Pressable>
              </View>
            ) : null}

            <Pressable
              onPress={submit}
              disabled={Boolean(pending)}
              accessibilityState={{ disabled: Boolean(pending), busy: pending === "submit" }}
              style={[styles.submit, pending && styles.disabled]}
              accessibilityRole="button"
            >
              {pending === "submit" ? <ActivityIndicator size="small" color={colors.white} /> : null}
              <Text style={styles.submitText}>{t(pending === "submit" ? busyLabel : submitLabel)}</Text>
            </Pressable>

            {codeRequired ? (
              <Pressable
                onPress={resend}
                disabled={Boolean(pending) || Boolean(resendWait)}
                accessibilityRole="button"
                accessibilityState={{ disabled: Boolean(pending) || Boolean(resendWait), busy: pending === "resend" }}
                style={[styles.resend, (pending || resendWait > 0) && styles.disabled]}
              >
                {pending === "resend" ? <ActivityIndicator size="small" color={colors.brand} /> : null}
                <Text style={styles.linkText}>
                  {t(pending === "resend" ? "Kod göndərilir…" : "Kodu yenidən göndər")}{resendWait ? ` (${resendWait} ${t("san.")})` : ""}
                </Text>
              </Pressable>
            ) : null}

            <View style={styles.switchRow}>
              <Text style={styles.switchText}>
                {page === "login" ? "Hələ də qeydiyyatdan keçməmisiniz?" : page === "register" ? "Artıq hesabınız var?" : "Hesabınız artıq mövcuddur?"}
              </Text>
              <Pressable onPress={() => goTo(page === "login" ? "register" : "login")} style={styles.switchButton}>
                <Text style={styles.switchButtonText}>{t(page === "login" ? "Qeydiyyat" : "Giriş et")}</Text>
              </Pressable>
            </View>
          </View>
          {page === "register" || page === "forgot" ? (
            <View style={styles.footer}><Text style={styles.footerText}>{t("Müəllif hüquqları qorunur — 2026")}</Text></View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
      <View style={[styles.bottomBar, { height: 64 + insets.bottom, paddingBottom: insets.bottom }]}>
        <BottomItem icon="home" label="Ana səhifə" onPress={onHome} />
        <BottomItem icon="heart" label="Seçilmişlər" onPress={onFavorites} />
        <Pressable style={styles.addButton} onPress={() => Alert.alert(t("Yeni elan"), t("Elan yerləşdirmək üçün əvvəlcə giriş edin."))} accessibilityLabel={t("Yeni elan")}>
          <Ionicons name="add" size={27} color={colors.brand} />
        </Pressable>
        <BottomItem icon="chatbubble-ellipses" label="Mesajlarım" onPress={() => Alert.alert(t("Mesajlarım"), t("Bu bölməyə baxmaq üçün giriş edin."))} />
        <BottomItem icon="person-circle-outline" label="Daxil ol" active onPress={() => goTo("login")} />
      </View>
    </SafeAreaView>
  );
}

function InputField({
  label,
  icon,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  secureTextEntry,
  rightAction,
  rightIcon,
  autoComplete,
  autoCapitalize,
  editable,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  keyboardType?: "default" | "email-address" | "phone-pad" | "number-pad";
  secureTextEntry?: boolean;
  rightAction?: () => void;
  rightIcon?: keyof typeof Ionicons.glyphMap;
  autoComplete?: "tel" | "one-time-code";
  editable?: boolean;
  autoCapitalize?: "none" | "sentences";
}) {
  const { t } = useI18n();
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{t(label)}</Text>
      <View style={styles.inputWrap}>
        <Ionicons name={icon} size={19} color="#98A0AE" />
        <TextInput
          value={value}
          editable={editable}
          onChangeText={onChangeText}
          placeholder={t(placeholder)}
          placeholderTextColor="#8F96A3"
          keyboardType={keyboardType}
          secureTextEntry={secureTextEntry}
          autoComplete={autoComplete}
          autoCapitalize={autoCapitalize}
          style={styles.input}
        />
        {rightAction && rightIcon ? (
          <Pressable onPress={rightAction} hitSlop={10} accessibilityLabel={t("Şifrəni göstər/gizlət")}>
            <Ionicons name={rightIcon} size={21} color="#707887" />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

function BottomItem({ icon, label, active, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; active?: boolean; onPress: () => void }) {
  const { t } = useI18n();
  return (
    <Pressable onPress={onPress} style={styles.bottomItem} accessibilityRole="tab" accessibilityState={{ selected: active }}>
      {icon === "heart" ? <FavoriteTabIcon color={active ? colors.ink : "#596477"} /> : <Ionicons name={icon} size={20} color={active ? colors.ink : "#596477"} />}
      <Text style={[styles.bottomLabel, active && styles.bottomLabelActive]} numberOfLines={1}>{t(label)}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  keyboard: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  form: { paddingHorizontal: 28, paddingTop: 16, paddingBottom: 28 },
  loginForm: { paddingTop: 46 },
  logoMark: { alignSelf: "center", height: 86, justifyContent: "flex-end", alignItems: "center", marginBottom: 18 },
  logoCircle: { position: "absolute", top: 0, width: 72, height: 72, borderRadius: 40, backgroundColor: "#F7F8FA", borderWidth: 1, borderColor: "#ECEEF1" },
  logo: { color: colors.brand, fontSize: 31, fontWeight: "900", letterSpacing: -1 },
  heading: { color: "#12151D", fontSize: 23, lineHeight: 30, fontWeight: "700", textAlign: "center", marginTop: 8 },
  subtitle: { color: "#596171", fontSize: 14, lineHeight: 22, textAlign: "center", marginTop: 7, marginBottom: 28 },
  field: { marginBottom: 17 },
  label: { color: "#171A22", fontSize: 14, fontWeight: "600", marginBottom: 7 },
  inputWrap: { height: 52, paddingHorizontal: 13, flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderColor: "#DDE1E8", borderRadius: 13, backgroundColor: "#FFFFFF" },
  input: { flex: 1, minWidth: 0, paddingVertical: 0, color: "#171A22", fontSize: 15 },
  loginOptions: { minHeight: 38, marginTop: -3, marginBottom: 15, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 7 },
  remember: { flexDirection: "row", alignItems: "center", gap: 7 },
  smallCheckbox: { width: 19, height: 19, borderWidth: 1.5, borderColor: "#DDE1E8", borderRadius: 4, alignItems: "center", justifyContent: "center" },
  smallCheckboxChecked: { backgroundColor: colors.brand, borderColor: colors.brand },
  optionText: { color: "#303644", fontSize: 11 },
  linkText: { color: "#3764F5", fontSize: 12, fontWeight: "500" },
  submit: { flexDirection: "row", gap: 8, minHeight: 54, borderRadius: 28, alignItems: "center", justifyContent: "center", backgroundColor: colors.brand, marginTop: 1 },
  disabled: { opacity: 0.6 },
  resend: { flexDirection: "row", justifyContent: "center", alignItems: "center", minHeight: 44, marginTop: 10, gap: 8 },
  submitText: { color: "#FFFFFF", fontSize: 16, fontWeight: "600" },
  switchRow: { marginTop: 24, flexDirection: "row", alignItems: "center", justifyContent: "center", flexWrap: "wrap", gap: 8 },
  switchText: { color: "#596171", fontSize: 12, textAlign: "center" },
  switchButton: { minHeight: 39, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1, borderColor: "#E0E3E9", alignItems: "center", justifyContent: "center", backgroundColor: "#FFFFFF", elevation: 1 },
  switchButtonText: { color: "#303849", fontSize: 13, fontWeight: "600" },
  footer: { marginTop: "auto", paddingHorizontal: 15, paddingVertical: 12, flexDirection: "row", justifyContent: "space-between" },
  footerText: { color: "#171A22", fontSize: 10 },
  bottomBar: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: "rgba(255,255,255,0.98)", borderTopWidth: 1, borderTopColor: "#EEF0F3" },
  bottomItem: { width: "18%", height: 54, alignItems: "center", justifyContent: "center", gap: 2 },
  bottomLabel: { color: "#596477", fontSize: 8, fontWeight: "500" },
  bottomLabelActive: { color: colors.brand, fontWeight: "700" },
  addButton: { width: 65, height: 65, marginTop: -20, borderRadius: 34, borderWidth: 2, borderColor: colors.brand, alignItems: "center", justifyContent: "center", backgroundColor: "#FFFFFF" },
});
