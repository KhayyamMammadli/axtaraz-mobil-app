import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Easing, Image, StatusBar, StyleSheet, View } from "react-native";
import * as SplashScreen from "expo-splash-screen";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthToastProvider } from "./src/features/home/components/AuthToast";
import { HomeScreen } from "./src/features/home/screens/HomeScreen";
import { I18nProvider } from "./src/i18n/I18nProvider";
import { FavoritesProvider } from "./src/features/home/state/FavoritesProvider";
import { colors } from "./src/theme/colors";

const WORDMARK = "axtar.az".split("");

// Keep the native background visible until the animated launch screen is laid out.
void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [splashReady, setSplashReady] = useState(false);
  const letters = useRef(WORDMARK.map(() => new Animated.Value(0))).current;
  const splashOpacity = useRef(new Animated.Value(1)).current;
  const splashScale = useRef(new Animated.Value(1)).current;

  const onSplashLayout = useCallback(() => {
    void SplashScreen.hideAsync().catch(() => undefined);
    setSplashReady(true);
  }, []);

  useEffect(() => {
    if (!splashReady) return;
    const animation = Animated.sequence([
      Animated.delay(150),
      Animated.stagger(95, letters.map(letter => Animated.timing(letter, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }))),
      Animated.delay(650),
      Animated.parallel([
        Animated.timing(splashOpacity, { toValue: 0, duration: 350, useNativeDriver: true }),
        Animated.timing(splashScale, { toValue: 1.04, duration: 350, useNativeDriver: true }),
      ]),
    ]);
    animation.start(({ finished }) => { if (finished) setShowSplash(false); });
    return () => animation.stop();
  }, [letters, splashOpacity, splashReady, splashScale]);

  return (
    <SafeAreaProvider>
      <I18nProvider>
        <StatusBar barStyle="dark-content" />
        <View style={styles.root}>
          <View style={styles.root} accessibilityElementsHidden={showSplash} importantForAccessibility={showSplash ? "no-hide-descendants" : "auto"}>
            <AuthToastProvider><FavoritesProvider><HomeScreen /></FavoritesProvider></AuthToastProvider>
          </View>
          {showSplash ? (
            <Animated.View onLayout={onSplashLayout} style={[styles.splashOverlay, { opacity: splashOpacity }]}>
              <View style={styles.glowTop} />
              <View style={styles.glowBottom} />
              <View style={styles.brandGroup}>
                <Image source={require("./assets/images/axtar-launch-logo.png")} style={styles.launchLogo} resizeMode="contain" accessible={false} />
              <Animated.View accessible accessibilityRole="text" accessibilityLabel="Axtar.az" style={[styles.wordmarkRow, { transform: [{ scale: splashScale }] }]}>
                {WORDMARK.map((letter, index) => (
                  <View key={index} style={styles.letterClip}>
                    <Animated.Text accessible={false} style={[styles.letter, {
                      opacity: letters[index],
                      transform: [{ translateX: letters[index].interpolate({ inputRange: [0, 1], outputRange: [-25, 0] }) }],
                    }]}>{letter}</Animated.Text>
                  </View>
                ))}
              </Animated.View>
              </View>
            </Animated.View>
          ) : null}
        </View>
      </I18nProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  splashOverlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 100,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    backgroundColor: "#FFF9F7",
  },
  glowTop: { position: "absolute", width: 360, height: 360, borderRadius: 180, top: -170, right: -160, backgroundColor: colors.paleBrand },
  glowBottom: { position: "absolute", width: 280, height: 280, borderRadius: 140, bottom: -140, left: -130, backgroundColor: colors.paleBrand },
  brandGroup: { alignItems: "center", gap: 22 },
  launchLogo: { width: 88, height: 84 },
  wordmarkRow: { flexDirection: "row", alignItems: "center" },
  letterClip: { overflow: "hidden" },
  letter: { color: colors.brand, fontSize: 48, lineHeight: 64, fontWeight: "800", letterSpacing: -1.5 },
});
