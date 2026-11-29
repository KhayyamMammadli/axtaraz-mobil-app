import { Image, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../../theme/colors";
import { useI18n } from "../../../i18n/I18nProvider";
import { useFavorites } from "../state/FavoritesProvider";
import type { BlogPost } from "../screens/BlogDetailScreen";

type Props = { blog: BlogPost; onPress: () => void; style?: StyleProp<ViewStyle>; expanded?: boolean; removable?: boolean };
export function BlogCard({ blog, onPress, style, expanded = false, removable = false }: Props) {
  const { t, language } = useI18n();
  const favorites = useFavorites();
  const saved = favorites.blogs.some(item => item.id === blog.id);
  const date = blog.createdAt ? new Date(blog.createdAt) : null;
  const dateText = date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString(language === "az" ? "az-AZ" : language === "ru" ? "ru-RU" : "en-GB") : "";
  return <Pressable style={[s.card, style]} onPress={onPress} accessibilityRole="button">
    <View><Image source={{ uri: blog.image }} style={s.image} resizeMode="cover" /><Pressable style={s.favorite} disabled={!favorites.ready} onPress={event => { event.stopPropagation(); favorites.toggleBlog(blog); }} accessibilityRole="button" accessibilityLabel={t(saved ? "Seçilmişlərdən çıxar" : "Seçilmişlərə əlavə et")} accessibilityState={{ selected: saved }}><Ionicons name={removable ? "trash-outline" : saved ? "heart" : "heart-outline"} size={20} color={saved ? colors.brand : colors.ink} /></Pressable></View>
    <View style={[s.body, expanded && s.expandedBody]}>
      <Text style={s.category} numberOfLines={1}>{t(blog.category)}</Text>
      <Text style={[s.title, expanded && s.expandedTitle]} numberOfLines={2}>{blog.title}</Text>
      <Text style={[s.excerpt, expanded && s.expandedExcerpt]} numberOfLines={2}>{blog.excerpt}</Text>
      <View style={s.meta}><Text style={s.date}>{dateText}</Text><View style={s.views}><Ionicons name="eye-outline" size={13} color={colors.muted} /><Text style={s.date}>{blog.viewCount ?? 0}</Text></View></View>
    </View>
  </Pressable>;
}
const s = StyleSheet.create({
  card: { overflow: "hidden", borderRadius: 16, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white },
  image: { width: "100%", aspectRatio: 1.67, backgroundColor: colors.soft },
  favorite: { position: "absolute", top: 12, right: 12, width: 42, height: 42, borderRadius: 21, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
  body: { padding: 12 }, expandedBody: { padding: 18 }, category: { color: colors.brand, fontSize: 10, fontWeight: "700" },
  title: { color: colors.ink, fontSize: 14, lineHeight: 20, fontWeight: "800", marginTop: 5 }, expandedTitle: { fontSize: 20, lineHeight: 28 },
  excerpt: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 5 }, expandedExcerpt: { fontSize: 14, lineHeight: 22 },
  meta: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 12 }, date: { fontSize: 10, color: colors.muted }, views: { flexDirection: "row", alignItems: "center", gap: 4 },
});
