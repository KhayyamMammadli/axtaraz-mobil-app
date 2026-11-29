import { Image, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../../theme/colors";
import { useI18n } from "../../../i18n/I18nProvider";
import { ownershipCover, type Business } from "../data/homeData";
import { useFavorites } from "../state/FavoritesProvider";

export function BusinessCard({ business, onPress, style, variant }: { business: Business; onPress: () => void; style?: StyleProp<ViewStyle>; variant?: "directory" }) {
  const { t } = useI18n();
  const favorites = useFavorites();
  const following = favorites.businesses.some(item => item.id === business.id);
  const directory = variant === "directory";
  return (
            <Pressable style={[styles.businessCard, directory && styles.directoryCard, style]} onPress={onPress} accessibilityRole="button">
              <View style={[styles.businessCover, directory && styles.directoryCover]}>
                <Image source={{ uri: business.coverImage || business.image || ownershipCover }} style={styles.businessCoverImage} resizeMode="cover" />
              </View>
              <View style={[styles.businessActions, directory && styles.directoryActions]}>
                <View style={[styles.businessLogoWrap, directory && styles.directoryLogo]}>
                  <Image source={{ uri: business.image || ownershipCover }} style={styles.businessLogo} resizeMode="cover" />
                </View>
                <View style={styles.businessActionButtons}>
                  <View style={[styles.starButton, directory && styles.directoryStar]}><Ionicons name="star" size={16} color={colors.white} /></View>
                  <Pressable hitSlop={directory ? 6 : undefined} style={[styles.followButton, directory && styles.directoryFollow, directory && following && styles.directoryFollowing]} disabled={!favorites.ready} accessibilityRole="button" accessibilityLabel={t(following ? "İzləməni dayandır" : "İzlə")} accessibilityState={{ selected: following }} onPress={event => { event.stopPropagation(); favorites.toggleBusiness(business); }}>
                    <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.followText, directory && styles.directoryFollowText]}>{t(following ? "İzlənir" : "İzlə")}</Text>
                  </Pressable>
                </View>
              </View>
              <View style={[styles.businessInfo, directory && styles.directoryInfo]}>
                <Text style={styles.businessName} numberOfLines={1}>{business.name}</Text>
                {business.slogan && !directory ? <Text style={styles.businessSlogan} numberOfLines={1}>{business.slogan}</Text> : null}
                <View style={[styles.listingCount, directory && styles.directoryCount]}>
                  {!directory ? <Ionicons name="grid-outline" size={13} color={colors.muted} /> : null}
                  <Text style={styles.businessCount}>{t(business.listings)}</Text>
                </View>
              </View>
              <View style={[styles.businessMeta, directory && styles.directoryMeta]}>
                <Ionicons name="location-outline" size={16} color={colors.muted} />
                <View style={directory ? styles.directoryDivider : styles.metaDivider} />
                <Ionicons name={"car-outline"} size={16} color={colors.muted} />
                <View style={directory ? styles.directoryDivider : styles.metaDivider} />
                <Ionicons name="card-outline" size={16} color={colors.muted} />
                <View style={styles.onlineDot} />
              </View>
            </Pressable>
  );
}
const styles = StyleSheet.create({
  directoryCard: { backgroundColor: "white", borderWidth: 1, borderColor: "#E3E6ED", borderRadius: 17 },
  directoryCover: { height: undefined, aspectRatio: 1.55, borderRadius: 0, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  directoryActions: { minHeight: 35, paddingRight: 7 },
  directoryLogo: { width: 40, height: 40, top: -20, left: 7 },
  directoryStar: { width: 22, height: 26, borderRadius: 8 },
  directoryFollow: { width: 52, minHeight: 0, height: 27, borderRadius: 7, borderColor: colors.brand, paddingHorizontal: 3 },
  directoryFollowing: { backgroundColor: "#FFF1F3" },
  directoryFollowText: { fontWeight: "500" },
  directoryDivider: { width: StyleSheet.hairlineWidth, height: 24, backgroundColor: "#E3E6ED" },
  directoryInfo: { paddingHorizontal: 9, paddingTop: 2, paddingBottom: 8 },
  directoryCount: { backgroundColor: "#F2F3F6", borderRadius: 8, paddingHorizontal: 7, paddingVertical: 5 },
  directoryMeta: { borderTopWidth: 1, borderColor: "#E8EAF0", marginHorizontal: 7, height: 38 },
  businessCard: { overflow: "hidden", borderRadius: 14, backgroundColor: "#FFF9F7" },
  businessCover: { height: 102, backgroundColor: "#080808", overflow: "hidden", borderRadius: 13 },
  businessCoverImage: { width: "100%", height: "100%" },
  businessActions: { minHeight: 39, paddingLeft: 50, paddingRight: 4, flexDirection: "row", alignItems: "center", justifyContent: "flex-end" },
  businessLogoWrap: { position: "absolute", left: 4, top: -22, width: 44, height: 44, borderRadius: 30, borderWidth: 3, borderColor: colors.white, overflow: "hidden", backgroundColor: colors.white },
  businessLogo: { width: "100%", height: "100%" },
  businessActionButtons: { flexDirection: "row", alignItems: "center", gap: 4 },
  starButton: { width: 24, height: 29, borderRadius: 9, alignItems: "center", justifyContent: "center", backgroundColor: colors.gold },
  followButton: { minWidth: 52, minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: "#FFD4DA", alignItems: "center", justifyContent: "center" },
  followText: { color: colors.brand, fontSize: 11, fontWeight: "700" },
  businessInfo: { minHeight: 59, paddingHorizontal: 7, paddingTop: 0 },
  businessName: { color: colors.ink, fontSize: 15, fontWeight: "800", letterSpacing: -0.4 },
  businessSlogan: { color: colors.muted, fontSize: 10, marginTop: 3 },
  listingCount: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 5, marginTop: 6, paddingHorizontal: 2, paddingVertical: 2 },
  businessCount: { color: colors.muted, fontSize: 11, fontWeight: "600" },
  businessMeta: { height: 34, flexDirection: "row", alignItems: "center", justifyContent: "space-around", paddingHorizontal: 6 },
  metaDivider: { width: 0 },
  onlineDot: { width: 14, height: 14, borderRadius: 8, backgroundColor: colors.green, borderWidth: 4, borderColor: "#E5F8EE" },
});
