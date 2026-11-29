import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../../theme/colors";
import { useFavorites } from "../state/FavoritesProvider";

export function FavoriteTabIcon({ color }: { color: string }) {
  const { listings } = useFavorites();
  const count = listings.length;
  return (
    <View>
      <Ionicons name="heart" size={20} color={color} />
      {count > 0 ? (
        <View style={styles.badge} accessible accessibilityLabel={String(count)} accessibilityLiveRegion="polite">
          <Text style={styles.count}>{count > 99 ? "99+" : count}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { position: "absolute", top: -6, left: 12, minWidth: 16, height: 16, paddingHorizontal: 3, borderRadius: 8, backgroundColor: colors.brand, borderWidth: 1, borderColor: colors.white, alignItems: "center", justifyContent: "center" },
  count: { color: colors.white, fontSize: 9, fontWeight: "800", includeFontPadding: false },
});
