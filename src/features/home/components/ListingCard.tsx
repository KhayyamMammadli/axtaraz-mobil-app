import { useFavorites } from "../state/FavoritesProvider";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../../theme/colors";
import type { Listing } from "../data/homeData";
import { useI18n } from "../../../i18n/I18nProvider";

type Props = { listing: Listing; onFavoriteChange?: (id: string, saved: boolean) => void; onPress?: () => void; expanded?: boolean };

export function ListingCard({ listing, onFavoriteChange, onPress, expanded = false }: Props) {
  const { t } = useI18n();
  const favorites = useFavorites();
  const saved = favorites.listings.some(item => item.id === listing.id);

  const toggleFavorite = async () => {
    const nextSaved = await favorites.toggleListing(listing);
    if (nextSaved !== undefined) onFavoriteChange?.(listing.id, nextSaved);
  };

  return (
    <Pressable onPress={onPress} disabled={!onPress} style={[styles.card, expanded && styles.expandedCard]} accessibilityRole={onPress ? "button" : undefined}>
      <View style={styles.imageWrap}>
        <Image source={{ uri: listing.image }} style={styles.image} resizeMode="cover" />
        {listing.badge ? (
          <View style={styles.badges}>
            <View style={styles.badge}>
              <Ionicons name={listing.badge.toLowerCase() === "vip" ? "diamond" : "star"} size={11} color={colors.brand} />
              <Text style={styles.badgeText}>{t(listing.badge)}</Text>
            </View>
          </View>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: saved }}
          disabled={!favorites.ready || favorites.listingPending}
          accessibilityLabel={saved ? "Seçilmişlərdən çıxar" : "Seçilmişlərə əlavə et"}
          onPress={event => { event.stopPropagation(); toggleFavorite(); }}
          hitSlop={8}
          style={styles.favorite}
        >
          <Ionicons name={saved ? "heart" : "heart-outline"} size={19} color={saved ? colors.brand : colors.ink} />
        </Pressable>
      </View>
      <View style={styles.body}>
        <Text style={styles.price}>{t(listing.price)}</Text>
        <Text style={[styles.title, expanded && styles.expandedTitle]} numberOfLines={2}>{t(listing.title)}</Text>
        <View style={styles.meta}>
          <Ionicons name="location" size={12} color={colors.muted} />
          <Text style={[styles.metaText, expanded && styles.expandedMeta]}>{t(listing.location)}</Text>
          <Text style={styles.metaSeparator}>·</Text>
          <Text style={[styles.metaText, expanded && styles.expandedMeta]} numberOfLines={1}>{t(listing.age)}</Text>
          <View style={styles.serviceBadges}>
            {listing.badge ? <Ionicons name={listing.badge === "VIP" ? "diamond" : "ribbon"} size={13} color={colors.gold} /> : null}
            <Ionicons name="flash" size={13} color={colors.gold} />
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  expandedCard: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
  expandedTitle: { fontSize: 15, lineHeight: 22, minHeight: 44 },
  expandedMeta: { fontSize: 11 },
  card: { flex: 1, minWidth: 0, overflow: "hidden", borderRadius: 13, backgroundColor: "transparent" },
  imageWrap: { width: "100%", aspectRatio: 0.98, backgroundColor: colors.soft, position: "relative", borderRadius: 13, overflow: "hidden" },
  image: { width: "100%", height: "100%" },
  badges: { position: "absolute", left: 8, top: 8, gap: 4 },
  badge: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 7, paddingVertical: 4, borderRadius: 7, backgroundColor: "#FFF9F7" },
  badgeText: { color: colors.brand, fontSize: 8, fontWeight: "800", letterSpacing: 0.3 },
  favorite: { position: "absolute", right: 9, top: 9, width: 34, height: 34, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.95)" },
  body: { paddingHorizontal: 9, paddingTop: 8, paddingBottom: 9 },
  price: { color: colors.brand, fontSize: 17, fontWeight: "800", letterSpacing: -0.3 },
  title: { color: colors.ink, fontSize: 11, lineHeight: 15, minHeight: 30, marginTop: 4, fontWeight: "500" },
  meta: { flexDirection: "row", alignItems: "center", gap: 3, marginTop: 7, minHeight: 17 },
  metaText: { color: colors.muted, fontSize: 8, flexShrink: 1 },
  metaSeparator: { color: colors.subtle, fontSize: 10 },
  serviceBadges: { marginLeft: "auto", flexDirection: "row", alignItems: "center", gap: 4 },
});
