import { useEffect, useState } from "react";
import { Alert, BackHandler, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../../../theme/colors";
import { ui } from "../../../theme/metrics";
import { useI18n } from "../../../i18n/I18nProvider";

const categories: Record<string, string[]> = {
  "Elektronika": ["Telefonlar", "Kompüterlər", "Texnologiya"],
  "Daşınmaz əmlak": ["Mənzillər", "Evlər", "Məsləhətlər"],
  "Nəqliyyat": ["Avtomobillər", "Motosikletlər"],
  "Ev və bağ": ["İnteryer", "Bağçılıq"],
  "Həyat tərzi": ["Səyahət", "Moda", "Yemək"],
  "Biznes": ["Sahibkarlıq", "Xidmətlər"],
};
const MAX_CONTENT = 10000;

function Label({ text, required = false }: { text: string; required?: boolean }) {
  return <View style={s.labelRow}><View style={s.accent} /><Text style={s.label}>{text}{required ? <Text style={s.red}> *</Text> : null}</Text></View>;
}

export function CreateBlogScreen({ onBack }: { onBack: () => void }) {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const [preview, setPreview] = useState(false);
  const [liked, setLiked] = useState(false);
  const [cover, setCover] = useState("");
  const [gallery, setGallery] = useState<string[]>([]);
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [category, setCategory] = useState("");
  const [subcategory, setSubcategory] = useState("");
  const [tag, setTag] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [content, setContent] = useState("");
  const [picker, setPicker] = useState<"category" | "subcategory" | null>(null);
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      if (preview) setPreview(false); else onBack();
      return true;
    });
    return () => listener.remove();
  }, [preview, onBack]);

  const pickImages = async (isCover: boolean) => {
    if (picking || (!isCover && gallery.length >= 30)) return;
    setPicking(true);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsMultipleSelection: !isCover, selectionLimit: isCover ? 1 : 30 - gallery.length, quality: 1 });
      if (result.canceled) return;
      const valid = result.assets.filter(asset => !asset.mimeType || ["image/jpeg", "image/png"].includes(asset.mimeType));
      if (valid.length !== result.assets.length) Alert.alert(t("Şəkil formatı"), t("JPEG və ya PNG formatında şəkil seçin."));
      if (isCover) { if (valid[0]) {
        if (valid[0].fileSize !== undefined && valid[0].fileSize < 3 * 1024 * 1024) {
          Alert.alert(t("Şəkil ölçüsü"), t("Cover şəkli minimum 3 MB olmalıdır."));
          return;
        }
        setCover(valid[0].uri);
      } }
      else setGallery(current => [...new Set([...current, ...valid.map(asset => asset.uri)])].slice(0, 30));
    } catch {
      Alert.alert(t("Şəkil seçilmədi"), t("Qalereyanı açmaq alınmadı. Yenidən yoxlayın."));
    } finally { setPicking(false); }
  };
  const addTag = () => {
    const value = tag.trim().replace(/^#+/, "");
    if (value && !tags.includes(value)) setTags(current => [...current, value]);
    setTag("");
  };
  const submit = () => {
    if (!cover || !title.trim() || !category || !content.trim()) {
      setError(t("Cover şəkli, başlıq, kateqoriya və bloq kontentini əlavə edin."));
      return;
    }
    setError(t("Bloq paylaşma API-si hələ qoşulmayıb. Yazınızı önizləmədə yoxlaya bilərsiniz."));
  };

  return <SafeAreaView style={s.safe} edges={["top", "bottom"]}>
    <View style={s.header}>
      <Pressable style={s.back} onPress={() => preview ? setPreview(false) : onBack()} accessibilityRole="button" accessibilityLabel={t("Geri")}><Ionicons name="arrow-back" size={23} color={colors.ink} /></Pressable>
      <Text style={s.headerTitle}>{t(preview ? "Bloqun önizləməsi" : "Yeni bloq yerləşdir")}</Text>
    </View>
    <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView key={preview ? "preview" : "form"} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[s.scroll, preview && s.previewScroll]}>
        {preview ? <View style={s.previewCard}>
          <View style={s.breadcrumb}><Text style={s.small}>{t("Ana səhifə")}</Text><Ionicons name="chevron-forward" size={14} color={colors.subtle} /><Text style={s.small}>{t("Bloqlar")}</Text><Ionicons name="chevron-forward" size={14} color={colors.subtle} /><Text style={s.small}>{t("Yeni bloq")}</Text></View>
          <View style={s.previewCover}>
            {cover ? <Image source={{ uri: cover }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : <><Ionicons name="image-outline" size={36} color={colors.subtle} /><Text style={s.placeholder}>{t("Cover şəklini əlavə edin")}</Text></>}
            <View style={s.badge}><Text style={s.badgeText}>{t(category || "Kateqoriya")}</Text></View>
            <View style={s.coverActions}><Pressable style={s.coverAction} onPress={() => setLiked(value => !value)} accessibilityRole="button" accessibilityLabel={t("Bəyən")} accessibilityState={{ selected: liked }}><Ionicons name={liked ? "heart" : "heart-outline"} size={21} color={liked ? colors.brand : colors.ink} /></Pressable><Pressable style={s.coverAction} onPress={() => { void Share.share({ message: [title, subtitle, content].filter(Boolean).join("\n\n") || t("Yeni bloq") }).catch(() => Alert.alert(t("Paylaşmaq alınmadı"))); }} accessibilityRole="button" accessibilityLabel={t("Paylaş")}><Ionicons name="share-social" size={20} color={colors.ink} /></Pressable></View>
          </View>
          <Text style={s.articleTitle}>{title.trim() || t("Bloq başlığı burada görünəcək")}</Text>
          <View style={s.meta}><Ionicons name="time-outline" size={17} color={colors.muted} /><Text style={s.small}>{t("İndi")}</Text><Ionicons name="eye-outline" size={18} color={colors.muted} /><Text style={s.small}>{t("0 baxış")}</Text><Ionicons name="heart" size={17} color={colors.muted} /></View>
          <View style={s.author}><View style={s.avatar}><Ionicons name="person" size={22} color={colors.white} /></View><Text style={s.label}>{t("Siz")}</Text></View>
          <Text style={s.paragraph}>{subtitle.trim() || t("Qısa təsvir bloqun önizləməsində burada görünəcək.")}</Text>
          <Text style={[s.paragraph, !content.trim() && s.bold]}>{content.trim() || t("Bloq mətnini yazdıqca məzmun burada görünəcək.")}</Text>
          {tags.length > 0 ? <View style={s.chips}>{tags.map(item => <Text key={item} style={s.tag}>#{item}</Text>)}</View> : null}
          {gallery.map(uri => <Image key={uri} source={{ uri }} style={s.articleImage} resizeMode="cover" />)}
        </View> : <View style={s.card}>
          <View style={s.section}>
            <Label text={t("Cover şəkli")} required />
            <Pressable style={s.coverUpload} onPress={() => void pickImages(true)} disabled={picking} accessibilityRole="button" accessibilityLabel={t("Cover şəkli yüklə")}>
              {cover ? <><Image source={{ uri: cover }} style={s.selectedCover} resizeMode="cover" /><View style={s.uploadButton}><Ionicons name="image" size={18} color={colors.brand} /><Text style={s.red}>{t("Şəkli dəyiş")}</Text></View></> : <><Ionicons name="cloud-upload" size={32} color={colors.brand} /><Text style={s.uploadTitle}>{t("Yeni bloq üçün şəkil əlavə edin")}</Text><Text style={s.hint}>{t("JPEG, PNG formatları, minimum ölçü 3 MB")}</Text><View style={s.uploadButton}><Ionicons name="image" size={18} color={colors.brand} /><Text style={s.red}>{t("Yüklə")}</Text></View></>}
            </Pressable>
            <View style={s.galleryHeading}><Text style={s.galleryLabel}>{t("Qalereya şəkilləri")} <Text style={s.optional}>{t("(istəyə bağlı)")}</Text></Text><Text style={s.small}>{gallery.length} / 30 {t("şəkil")}</Text></View>
            <Pressable style={s.galleryUpload} onPress={() => void pickImages(false)} disabled={picking || gallery.length >= 30} accessibilityRole="button" accessibilityLabel={t("Qalereyaya şəkil əlavə et")}><Ionicons name="cloud-upload" size={30} color={colors.ink} /><Text style={s.label}>{t("Şəkil əlavə et")}</Text><Text style={s.hint}>{t("Maksimum 30 şəkil yükləyə bilərsiniz")}</Text></Pressable>
            {gallery.length > 0 ? <View style={s.chips}>{gallery.map(uri => <View key={uri}><Image source={{ uri }} style={s.thumbnail} /><Pressable style={s.remove} onPress={() => setGallery(current => current.filter(item => item !== uri))} accessibilityRole="button" accessibilityLabel={t("Şəkli sil")}><Ionicons name="close" size={16} color={colors.white} /></Pressable></View>)}</View> : null}
          </View>
          <View style={[s.section, s.details]}>
            <Text style={s.sectionTitle}>{t("Bloq məlumatları")}</Text>
            <View style={s.field}><Label text={t("Başlıq")} /><TextInput style={s.input} value={title} onChangeText={setTitle} placeholder={t("Daxil edin")} placeholderTextColor={colors.subtle} accessibilityLabel={t("Başlıq")} maxLength={200} /></View>
            <View style={s.field}><Label text={t("Qısa başlıq")} /><TextInput style={s.input} value={subtitle} onChangeText={setSubtitle} placeholder={t("Daxil edin")} placeholderTextColor={colors.subtle} accessibilityLabel={t("Qısa başlıq")} maxLength={500} /></View>
            <View style={s.field}><Label text={t("Kateqoriya")} required /><Pressable style={s.select} onPress={() => setPicker("category")} accessibilityRole="button"><Text style={s.inputText}>{t(category || "Kateqoriya seçin")}</Text><Ionicons name="chevron-down" size={17} color={colors.ink} /></Pressable></View>
            <View style={s.field}><Label text={t("Alt kateqoriya")} /><Pressable style={[s.select, !category && s.disabled]} onPress={() => setPicker("subcategory")} disabled={!category} accessibilityRole="button" accessibilityState={{ disabled: !category }}><Text style={s.inputText}>{t(subcategory || "Alt kateqoriya seçin")}</Text><Ionicons name="chevron-down" size={17} color={colors.ink} /></Pressable></View>
            <View style={s.field}><Label text={t("Bloq üçün etiketlər")} /><View style={s.tagInput}><TextInput style={[s.input, s.flex]} value={tag} onChangeText={setTag} onSubmitEditing={addTag} returnKeyType="done" placeholder={t("Daxil edin")} placeholderTextColor={colors.subtle} accessibilityLabel={t("Etiket")} maxLength={40} /><Pressable style={s.addTag} onPress={addTag} accessibilityRole="button" accessibilityLabel={t("Etiket əlavə et")}><Ionicons name="add-circle-outline" size={24} color={colors.white} /></Pressable></View>{tags.length > 0 ? <View style={s.chips}>{tags.map(item => <Pressable key={item} style={s.tagChip} onPress={() => setTags(current => current.filter(value => value !== item))} accessibilityRole="button" accessibilityLabel={`${item} — ${t("Sil")}`}><Text style={s.red}>#{item}</Text><Ionicons name="close" size={14} color={colors.brand} /></Pressable>)}</View> : null}</View>
            <View style={s.field}><Label text={t("Bloq kontenti")} /><View style={s.editor}><TextInput style={s.contentInput} multiline textAlignVertical="top" value={content} onChangeText={setContent} maxLength={MAX_CONTENT} placeholder={t("Kontent əlavə edin")} placeholderTextColor={colors.subtle} accessibilityLabel={t("Bloq kontenti")} /><Text style={s.counter}>{content.length}/{MAX_CONTENT}</Text></View></View>
            {error ? <Text style={s.error} accessibilityRole="alert">{error}</Text> : null}
            <Pressable style={s.submit} onPress={submit} accessibilityRole="button"><Text style={s.submitText}>{t("Yeni bloq yarat")}</Text></Pressable>
          </View>
        </View>}
        {preview ? <Pressable style={[s.fab, s.previewBack]} onPress={() => setPreview(false)} accessibilityRole="button" accessibilityLabel={t("Redaktəyə qayıt")}><Ionicons name="arrow-back" size={29} color={colors.white} /></Pressable> : null}
      </ScrollView>
    </KeyboardAvoidingView>
    {!preview ? <Pressable style={[s.fab, { bottom: Math.max(insets.bottom, 12) + 12 }]} onPress={() => setPreview(true)} accessibilityRole="button" accessibilityLabel={t("Bloqa önizləmə")}><Ionicons name="eye-outline" size={29} color={colors.white} /></Pressable> : null}
    <Modal visible={picker !== null} transparent animationType="slide" onRequestClose={() => setPicker(null)}><View style={s.modal}><Pressable style={s.backdrop} onPress={() => setPicker(null)} accessibilityRole="button" accessibilityLabel={t("Bağla")} /><View style={[s.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}><View style={s.sheetHeader}><Text style={s.sectionTitle}>{t(picker === "category" ? "Kateqoriya" : "Alt kateqoriya")}</Text><Pressable onPress={() => setPicker(null)} hitSlop={12} accessibilityRole="button" accessibilityLabel={t("Bağla")}><Ionicons name="close" size={23} color={colors.ink} /></Pressable></View><ScrollView>{(picker === "category" ? Object.keys(categories) : categories[category] || []).map(option => <Pressable key={option} style={s.option} onPress={() => { if (picker === "category") { setCategory(option); setSubcategory(""); } else setSubcategory(option); setPicker(null); }} accessibilityRole="button"><Text style={s.inputText}>{t(option)}</Text>{(picker === "category" ? category : subcategory) === option ? <Ionicons name="checkmark" size={20} color={colors.brand} /> : null}</Pressable>)}</ScrollView></View></View></Modal>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white }, flex: { flex: 1 },
  header: { minHeight: 68, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", gap: 14 },
  back: { width: 40, height: 40, borderRadius: 22, backgroundColor: colors.soft, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: ui.font.title, fontWeight: "800", color: colors.ink, flex: 1 },
  scroll: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 110 },
  card: { borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white },
  section: { padding: 20 }, details: { borderTopWidth: 1, borderTopColor: colors.line },
  labelRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 },
  accent: { width: 3, height: 20, backgroundColor: colors.brand, borderRadius: 2 },
  label: { fontSize: 15, fontWeight: "700", color: colors.ink }, red: { color: colors.brand, fontSize: 14 },
  coverUpload: { minHeight: 216, borderWidth: 1, borderStyle: "dashed", borderColor: "#CBD3E1", borderRadius: 10, backgroundColor: colors.soft, alignItems: "center", justifyContent: "center", padding: 16 },
  uploadTitle: { fontSize: 16, color: colors.brand, textAlign: "center", marginTop: 20, marginBottom: 10 },
  hint: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: "center" },
  uploadButton: { borderWidth: 1, borderColor: colors.brand, borderRadius: 24, paddingHorizontal: 20, minHeight: 40, flexDirection: "row", alignItems: "center", gap: 8, marginTop: 18, backgroundColor: colors.white },
  selectedCover: { width: "100%", height: 150, borderRadius: 6 },
  galleryHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 26, marginBottom: 12 },
  galleryLabel: { fontSize: 14, color: colors.ink, fontWeight: "700", flex: 1 }, optional: { color: colors.muted, fontWeight: "400" },
  small: { color: "#647086", fontSize: 12 },
  galleryUpload: { minHeight: 112, gap: 7, borderWidth: 1, borderColor: "#DFE3EB", borderRadius: 10, backgroundColor: "#FAFBFC", alignItems: "center", justifyContent: "center", padding: 10, marginBottom: 14 },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: colors.ink },
  field: { marginTop: 22 }, input: { minHeight: ui.controlHeight, borderWidth: 1, borderColor: "#DFE3EB", borderRadius: ui.radius.control, paddingHorizontal: 15, paddingVertical: 12, fontSize: 14, color: colors.ink, backgroundColor: colors.white },
  select: { minHeight: ui.controlHeight, borderWidth: 1, borderColor: "#DFE3EB", borderRadius: ui.radius.control, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }, inputText: { fontSize: 14, color: colors.ink }, disabled: { opacity: 0.5 },
  tagInput: { flexDirection: "row", alignItems: "center", gap: 12 }, addTag: { width: 44, height: 44, borderRadius: 10, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 }, tagChip: { flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: colors.paleBrand, borderRadius: 8, padding: 8 }, tag: { color: colors.brand, fontSize: 13 },
  thumbnail: { width: 72, height: 72, borderRadius: 8 }, remove: { position: "absolute", right: 2, top: 2, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.ink, alignItems: "center", justifyContent: "center" },
  editor: { borderWidth: 1, borderColor: "#DFE3EB", borderRadius: 10, padding: 15 }, contentInput: { height: 136, fontSize: 14, lineHeight: 22, color: colors.ink, padding: 0 }, counter: { textAlign: "right", fontSize: 12, color: colors.subtle, marginTop: 8 },
  error: { fontSize: 13, lineHeight: 20, color: colors.brandDark, marginTop: 14 }, submit: { minHeight: ui.buttonHeight, borderRadius: 9, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center", marginTop: 25 }, submitText: { fontSize: 16, fontWeight: "600", color: colors.white },
  fab: { position: "absolute", right: 18, width: 60, height: 60, borderRadius: 30, borderWidth: 4, borderColor: colors.white, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center", shadowColor: colors.brand, shadowOpacity: 0.25, shadowRadius: 16, shadowOffset: { width: 0, height: 4 }, elevation: 7 }, previewBack: { position: "relative", right: 0, alignSelf: "flex-end", marginTop: 16, backgroundColor: "#101827" }, previewScroll: { paddingBottom: 20 },
  previewCard: { padding: 15, borderWidth: 1, borderColor: "#E1E5ED", borderRadius: 10 }, breadcrumb: { flexDirection: "row", gap: 10, alignItems: "center", marginBottom: 20, marginTop: 8 },
  previewCover: { aspectRatio: 1.66, backgroundColor: "#F2F3F5", borderRadius: 11, overflow: "hidden", alignItems: "center", justifyContent: "center", gap: 10 }, placeholder: { fontSize: 14, color: colors.subtle },
  coverActions: { position: "absolute", top: 17, right: 17, flexDirection: "row", gap: 8 }, coverAction: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
  badge: { position: "absolute", top: 17, left: 17, borderRadius: 8, backgroundColor: colors.white, paddingHorizontal: 16, paddingVertical: 12 }, badgeText: { color: colors.brand, fontSize: 13, fontWeight: "700" },
  articleTitle: { fontSize: 23, lineHeight: 30, fontWeight: "800", color: colors.ink, marginTop: 20 }, meta: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.line },
  author: { flexDirection: "row", alignItems: "center", gap: 10, marginVertical: 18 }, avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#F2B91E", alignItems: "center", justifyContent: "center" }, paragraph: { fontSize: 15, lineHeight: 24, color: "#303742", marginBottom: 24 }, bold: { fontWeight: "600" }, articleImage: { width: "100%", aspectRatio: 1.5, borderRadius: 10, marginTop: 12 },
  modal: { flex: 1, justifyContent: "flex-end" }, backdrop: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(20,24,34,0.38)" }, sheet: { maxHeight: "70%", padding: 20, borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: colors.white }, sheetHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }, option: { minHeight: 52, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottomWidth: 1, borderBottomColor: colors.line },
});
