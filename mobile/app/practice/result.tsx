import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowClockwise, CheckCircle, HandPalm, WarningCircle, X } from "phosphor-react-native";
import FeedbackBadge from "../../components/FeedbackBadge";
import { formatWord } from "@/services/learningApi";
import { LinearGradient } from "expo-linear-gradient";
import { Feature, Palette, Theme } from "@/constants/theme";
import { Pop, ProgressFill, haptic } from "@/components/ui/Motion";
import { Icon } from "@/components/ui/Icon";
import { PressableScale } from "@/components/ui/PressableScale";

export default function PracticeResultScreen() {
  const { predicted_word, confidence, feedback_band } = useLocalSearchParams<{
    predicted_word: string;
    confidence: string;
    feedback_band: "green" | "amber" | "red";
  }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const confidenceNum = parseFloat(confidence ?? "0");
  const confidencePercent = Math.round(confidenceNum * 100);

  const isNoSign =
    feedback_band === "red" ||
    confidenceNum < 0.35 ||
    predicted_word?.toLowerCase().includes("no hand") ||
    predicted_word?.toLowerCase().includes("no motion") ||
    predicted_word?.toLowerCase().includes("not recognized") ||
    predicted_word?.toLowerCase() === "nothing";

  const isGreen = feedback_band === "green" && !isNoSign;
  const isAmber = feedback_band === "amber" && !isNoSign;

  // Dynamic pill configuration
  const pillText = isNoSign
    ? predicted_word?.toLowerCase().includes("no hand")
      ? "No hands detected"
      : "Sign not recognized"
    : isGreen
    ? "Practice complete"
    : "Partial match";

  const pillColor = isNoSign ? Palette.rose600 : isGreen ? Theme.success : Theme.warning;
  const barColor = isNoSign ? Palette.rose600 : isAmber ? Palette.amber500 : Feature.voice.from;
  const pillIcon = isNoSign ? HandPalm : isGreen ? CheckCircle : WarningCircle;
  const accent = isNoSign ? Feature.practice : isGreen ? Feature.voice : Feature.dictionary;

  // Haptic matches the outcome, fired once as the result card lands.
  useEffect(() => {
    if (isGreen) haptic.success();
    else if (isAmber) haptic.warning();
    else haptic.error();
  }, [isGreen, isAmber]);

  // Dynamic encouragement
  let encouragementText = "Every attempt builds muscle memory. Give it another go.";
  if (predicted_word?.toLowerCase().includes("no hand")) {
    encouragementText = "Please ensure your hands are clearly visible inside the camera frame while signing.";
  } else if (
    predicted_word?.toLowerCase().includes("no motion") ||
    predicted_word?.toLowerCase().includes("stationary")
  ) {
    encouragementText = "Movement was too subtle or motionless. Please perform the full dynamic sign gesture.";
  } else if (isNoSign) {
    encouragementText = "Could not clearly recognize the gesture. Make sure your hands are centered with steady lighting.";
  } else if (isGreen) {
    encouragementText = "Excellent! Your hand movements were clear, accurate, and confident.";
  } else if (isAmber) {
    encouragementText = "Good effort! Repeat the sign with a steady pace for higher confidence.";
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <PressableScale
        scaleTo={0.9}
        style={[styles.closeBtn, { top: insets.top + 8 }]}
        onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/practice"))}
        accessibilityRole="button"
        accessibilityLabel="Close result"
      >
        <Icon as={X} size="md" color={Theme.textPrimary} weight="bold" />
      </PressableScale>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 64, paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
      >
      <Pop style={styles.card}>
        <LinearGradient colors={[accent.from, accent.to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.topBar} />
        <Icon as={pillIcon} size={56} color={pillColor} weight="duotone" />
        <Text style={[styles.successPillText, { color: pillColor }]}>{pillText}</Text>

        <Text style={styles.label}>{isNoSign ? "Detection Status" : "We understood"}</Text>
        <Text style={[styles.word, isNoSign && styles.wordUnrecognized]}>
          {predicted_word ? formatWord(predicted_word) : "—"}
        </Text>

        <FeedbackBadge band={feedback_band ?? "red"} confidence={confidenceNum} />

        <View style={styles.confidenceRow}>
          <Text style={styles.confidenceLabel}>Confidence</Text>
          <Text style={[styles.confidenceValue, isNoSign && { color: Palette.rose600 }]}>
            {confidencePercent}%
          </Text>
        </View>
        <ProgressFill value={confidenceNum} color={barColor} height={8} delay={300} style={{ width: "100%", marginTop: 8 }} />
        <Text style={styles.encouragement}>{encouragementText}</Text>

        <PressableScale
          scaleTo={0.97}
          style={styles.button}
          onPress={() => router.replace("/(tabs)/practice")}
          accessibilityRole="button"
        >
          <Icon as={ArrowClockwise} size="sm" color={Theme.textWhite} weight="bold" />
          <Text style={styles.buttonText}>
            {isNoSign ? "Try signing again" : "Practice another sign"}
          </Text>
        </PressableScale>
      </Pop>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.background },
  scroll: { flexGrow: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: 20 },
  closeBtn: {
    position: "absolute", left: 20, zIndex: 10, width: 44, height: 44, borderRadius: 22,
    backgroundColor: Theme.surface, alignItems: "center", justifyContent: "center", ...Theme.cardShadow,
  },
  card: {
    width: "100%", maxWidth: 380, backgroundColor: Theme.surface, borderRadius: 22, padding: 28, paddingTop: 32,
    alignItems: "center", overflow: "hidden", ...Theme.raisedShadow,
  },
  topBar: { position: "absolute", top: 0, left: 0, right: 0, height: 5 },
  successPillText: { fontSize: 15, fontWeight: "700", marginTop: 12, marginBottom: 22 },
  label: { fontSize: 13, fontWeight: "500", color: Theme.textMuted },
  word: {
    fontSize: 36, lineHeight: 42, fontWeight: "700", letterSpacing: -0.8, color: Theme.textPrimary,
    marginTop: 4, marginBottom: 10, textTransform: "capitalize", textAlign: "center",
  },
  wordUnrecognized: { fontSize: 22, letterSpacing: -0.3, color: Palette.rose600 },
  button: {
    marginTop: 28, width: "100%", flexDirection: "row", gap: 8, backgroundColor: Theme.primary,
    minHeight: 52, borderRadius: 999, alignItems: "center", justifyContent: "center",
  },
  buttonText: { color: Theme.textWhite, fontSize: 16, fontWeight: "600" },
  confidenceRow: { width: "100%", flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginTop: 18 },
  confidenceLabel: { color: Theme.textSecondary, fontSize: 13, fontWeight: "500" },
  confidenceValue: { color: Theme.textPrimary, fontSize: 15, fontWeight: "700", fontVariant: ["tabular-nums"] },
  encouragement: { color: Theme.textSecondary, fontSize: 14, lineHeight: 21, textAlign: "center", marginTop: 16 },
});
