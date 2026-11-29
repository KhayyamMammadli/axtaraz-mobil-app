import { useState } from "react";
import {
  Dimensions,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { GalleryViewerModal } from "../components/GalleryViewerModal";
import { colors } from "../../../theme/colors";
import { useI18n } from "../../../i18n/I18nProvider";

import { useFavorites } from "../state/FavoritesProvider";

export type BlogPost = {
  id: string;
  slug?: string;
  category: string;
  title: string;
  excerpt: string;
  content?: string;
  createdAt?: string;
  viewCount?: number;
  author?: string;
  image: string;
  images?: string[];
};

type Props = {
  blog: BlogPost;
  images: string[];
  onBack: () => void;
};

const pageWidth = Dimensions.get("window").width - 32;

function formatPostDate(value: string | undefined, language: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const locale = language === "ru" ? "ru-RU" : language === "en" ? "en-GB" : "az-AZ";
  return date.toLocaleDateString(locale);
}

export function BlogDetailScreen({ blog, images, onBack }: Props) {
  const { t, language } = useI18n();
  const [galleryVisible, setGalleryVisible] = useState(false);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [activeSlide, setActiveSlide] = useState(0);
  const [liked, setLiked] = useState(false);
  const favorites = useFavorites();
  const saved = favorites.blogs.some(item => item.id === blog.id);

  const handleSlideChange = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setActiveSlide(Math.round(event.nativeEvent.contentOffset.x / pageWidth));
  };

  const openGallery = (index: number) => {
    setGalleryIndex(index);
    setGalleryVisible(true);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.headerButton} accessibilityRole="button" accessibilityLabel={t("Geri")}>
          <Ionicons name="arrow-back" size={22} color={colors.ink} />
        </Pressable>
        <Text style={styles.headerTitle}>{t("Blog detalı")}</Text>
        <Pressable style={styles.headerButton} onPress={() => favorites.toggleBlog(blog)} disabled={!favorites.ready} accessibilityRole="button" accessibilityLabel={t(saved ? "Seçilmişlərdən çıxar" : "Seçilmişlərə əlavə et")} accessibilityState={{ selected: saved }}><Ionicons name={saved ? "heart" : "heart-outline"} size={22} color={saved ? colors.brand : colors.ink} /></Pressable>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Pressable onPress={() => openGallery(Math.max(0, images.indexOf(blog.image)))} accessibilityRole="button" accessibilityLabel={t("Şəkli tam ekranda aç")}>
          <Image source={{ uri: blog.image }} style={styles.cover} resizeMode="cover" />
          <View style={styles.coverTag}><Text style={styles.coverTagText}>{t(blog.category)}</Text></View>
        </Pressable>

        <View style={styles.articleCard}>
          <Text style={styles.category}>{t(blog.category)}</Text>
          <Text style={styles.title}>{t(blog.title)}</Text>
          <View style={styles.metaRow}>
            <Ionicons name="time-outline" size={16} color={colors.muted} />
            <Text style={styles.metaText}>{formatPostDate(blog.createdAt, language)}</Text>
            <Ionicons name="eye-outline" size={17} color={colors.muted} />
            <Text style={styles.metaText}>{blog.viewCount ?? 0}</Text>
          </View>
          <View style={styles.authorRow}>
            <View style={styles.authorAvatar}><Ionicons name="person" size={22} color={colors.brand} /></View>
            <Text style={styles.authorName} numberOfLines={1}>{blog.author ?? "Axtar.az"}</Text>
            <Ionicons name="ribbon" size={21} color={colors.gold} />
          </View>
        </View>

        <View style={styles.articleBody}>
          {blog.content ? (
            <Text style={styles.paragraph}>{blog.content}</Text>
          ) : (
            <Text style={styles.paragraph}>{t(blog.excerpt)}</Text>
          )}

          {images.length > 1 ? <View style={styles.gallerySection}>
            <ScrollView
              horizontal
              pagingEnabled
              nestedScrollEnabled
              directionalLockEnabled
              snapToInterval={pageWidth}
              decelerationRate="fast"
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={handleSlideChange}
            >
              {images.map((uri, index) => (
                <Pressable
                  key={uri + index}
                  onPress={() => openGallery(index)}
                  style={styles.slide}
                  accessibilityRole="button"
                  accessibilityLabel={t("Şəkli tam ekranda aç")}
                >
                  <Image source={{ uri }} style={styles.slideImage} resizeMode="contain" />
                  <View style={styles.expandIcon}><Ionicons name="expand-outline" size={18} color={colors.ink} /></View>
                </Pressable>
              ))}
            </ScrollView>
            <View style={styles.pagination}>
              {images.map((uri, index) => (
                <View key={uri + "-dot-" + index} style={[styles.dot, index === activeSlide && styles.dotActive]} />
              ))}
            </View>
          </View> : null}
        </View>

        <View style={styles.feedbackCard}>
          <Text style={styles.feedbackTitle}>{t("Bu məqaləni faydalı hesab etdiniz?")}</Text>
          <Text style={styles.feedbackSubtitle}>{t("Rəyiniz bizim üçün önəmlidir.")}</Text>
          <Pressable onPress={() => setLiked((current) => !current)} style={[styles.likeButton, liked && styles.likeButtonActive]} accessibilityRole="button">
            <Ionicons name={liked ? "thumbs-up" : "thumbs-up-outline"} size={20} color={liked ? colors.green : colors.ink} />
            <Text style={styles.likeText}>{t(liked ? "Bəyəndiniz" : "Bəyənirəm")}</Text>
          </Pressable>
        </View>
      </ScrollView>

      <GalleryViewerModal
        visible={galleryVisible}
        images={images}
        initialIndex={galleryIndex}
        onClose={() => setGalleryVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F5F6F8" },
  header: { height: 58, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", backgroundColor: "#FFFFFF", borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  headerButton: { width: 42, height: 42, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: colors.soft },
  headerTitle: { flex: 1, marginLeft: 14, color: colors.ink, fontSize: 17, fontWeight: "700" },
  headerSpacer: { width: 42 },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 28 },
  cover: { width: "100%", height: 238, backgroundColor: colors.soft },
  coverTag: { position: "absolute", left: 16, top: 16, paddingHorizontal: 13, paddingVertical: 9, borderRadius: 13, backgroundColor: "#FFFFFF" },
  coverTagText: { color: colors.brand, fontSize: 13, fontWeight: "800" },
  articleCard: { marginHorizontal: 14, marginTop: -1, paddingHorizontal: 18, paddingVertical: 18, borderWidth: 1, borderColor: colors.line, borderBottomLeftRadius: 20, borderBottomRightRadius: 20, backgroundColor: "#FFFFFF" },
  category: { color: colors.brand, fontSize: 12, fontWeight: "700" },
  title: { marginTop: 7, color: colors.ink, fontSize: 24, fontWeight: "800" },
  metaRow: { minHeight: 45, flexDirection: "row", alignItems: "center", gap: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  metaText: { marginRight: 7, color: colors.muted, fontSize: 13, fontWeight: "600" },
  authorRow: { minHeight: 68, flexDirection: "row", alignItems: "center", gap: 10 },
  authorAvatar: { width: 42, height: 42, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: colors.paleBrand },
  authorName: { flex: 1, color: colors.ink, fontSize: 14, fontWeight: "700" },
  articleBody: { marginHorizontal: 14, marginTop: 14, paddingHorizontal: 17, paddingVertical: 18, borderWidth: 1, borderColor: colors.line, backgroundColor: "#FFFFFF" },
  paragraph: { color: "#252C3B", fontSize: 15, lineHeight: 25, marginBottom: 20 },
  sectionTitle: { marginTop: 9, marginBottom: 10, color: colors.ink, fontSize: 19, lineHeight: 26, fontWeight: "800" },
  gallerySection: { marginHorizontal: -17, marginBottom: 25 },
  slide: { width: pageWidth, height: 235, paddingHorizontal: 17, alignItems: "center", justifyContent: "center", position: "relative" },
  slideImage: { width: "100%", height: "100%", borderRadius: 14, backgroundColor: "#F2F3F5" },
  expandIcon: { position: "absolute", right: 27, bottom: 10, width: 34, height: 34, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.95)" },
  pagination: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingTop: 12 },
  dot: { width: 8, height: 8, borderRadius: 5, backgroundColor: "#D5D8DF" },
  dotActive: { backgroundColor: colors.brand, width: 9, height: 9 },
  feedbackCard: { margin: 16, padding: 18, borderRadius: 17, backgroundColor: "#F1F2F4" },
  feedbackTitle: { color: colors.ink, fontSize: 16, fontWeight: "800" },
  feedbackSubtitle: { marginTop: 4, color: colors.muted, fontSize: 13 },
  likeButton: { minHeight: 48, marginTop: 17, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12, borderWidth: 1, borderColor: colors.line, borderRadius: 13, backgroundColor: "#FFFFFF" },
  likeButtonActive: { borderColor: colors.green, backgroundColor: "#F0FFF8" },
  likeText: { color: colors.ink, fontSize: 14, fontWeight: "700" },
});
