import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import FeedbackBadge from "../../components/FeedbackBadge";
import { AppColors, FontSize, Radius, Spacing, Shadow } from "../../constants/app-theme";

export default function PracticeResultScreen() {
  const { predicted_word, confidence, feedback_band } = useLocalSearchParams<{
    predicted_word: string;
    confidence: string;
    feedback_band: "green" | "amber" | "red";
  }>();
  const router = useRouter();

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
      ? "NO HANDS DETECTED"
      : "SIGN NOT RECOGNIZED"
    : isGreen
    ? "PRACTICE COMPLETE"
    : "PARTIAL MATCH";

  const pillIcon = isNoSign ? "alert-circle" : isGreen ? "sparkles" : "information-circle";
  const pillBg = isNoSign ? "#FEE2E2" : isGreen ? AppColors.accentLight : "#FEF3C7";
  const pillColor = isNoSign ? "#DC2626" : isGreen ? AppColors.accent : "#D97706";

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
      <View style={styles.card}>
        <View style={[styles.successPill, { backgroundColor: pillBg }]}>
          <Ionicons name={pillIcon as any} size={16} color={pillColor} />
          <Text style={[styles.successPillText, { color: pillColor }]}>{pillText}</Text>
        </View>

        <Text style={styles.label}>{isNoSign ? "Detection Status" : "We understood"}</Text>
        <Text style={[styles.word, isNoSign && styles.wordUnrecognized]}>
          {predicted_word ?? "—"}
        </Text>

        <FeedbackBadge band={feedback_band ?? "red"} confidence={confidenceNum} />

        <View style={styles.confidenceRow}>
          <Text style={styles.confidenceLabel}>Confidence</Text>
          <Text style={[styles.confidenceValue, isNoSign && { color: "#DC2626" }]}>
            {confidencePercent}%
          </Text>
        </View>
        <View style={styles.confidenceTrack}>
          <View
            style={[
              styles.confidenceFill,
              {
                width: `${confidencePercent}%`,
                backgroundColor: isNoSign ? "#DC2626" : isAmber ? "#D97706" : AppColors.secondary,
              },
            ]}
          />
        </View>
        <Text style={styles.encouragement}>{encouragementText}</Text>

        <TouchableOpacity
          style={styles.button}
          onPress={() => router.replace("/(tabs)/practice")}
          activeOpacity={0.85}
        >
          <Ionicons name="refresh" size={18} color="#FFFFFF" />
          <Text style={styles.buttonText}>
            {isNoSign ? "Try signing again" : "Practice another sign"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: Spacing.lg,
    backgroundColor: AppColors.background,
  },
  card: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: AppColors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    alignItems: "center",
    borderWidth: 1,
    borderColor: AppColors.border,
    ...Shadow,
  },
  successPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    marginBottom: Spacing.lg,
  },
  successPillText: {
    fontSize: FontSize.xs,
    fontWeight: "900",
    letterSpacing: 1,
  },
  label: {
    fontSize: FontSize.sm,
    fontWeight: "600",
    color: AppColors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  word: {
    fontSize: FontSize.xxl,
    fontWeight: "800",
    color: AppColors.textPrimary,
    marginVertical: Spacing.xs,
    textTransform: "capitalize",
    textAlign: "center",
  },
  wordUnrecognized: {
    fontSize: FontSize.lg,
    color: "#B91C1C",
  },
  button: {
    marginTop: Spacing.xl,
    width: "100%",
    backgroundColor: AppColors.primaryVibrant,
    paddingVertical: 16,
    borderRadius: Radius.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: FontSize.base,
    fontWeight: "700",
  },
  confidenceRow: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: Spacing.md,
  },
  confidenceLabel: { color: AppColors.textSecondary, fontSize: FontSize.sm, fontWeight: "700" },
  confidenceValue: { color: AppColors.secondary, fontSize: FontSize.sm, fontWeight: "900" },
  confidenceTrack: {
    width: "100%",
    height: 8,
    borderRadius: 4,
    backgroundColor: AppColors.surfaceMuted,
    overflow: "hidden",
    marginTop: 8,
  },
  confidenceFill: { height: "100%", borderRadius: 4 },
  encouragement: {
    color: AppColors.textSecondary,
    fontSize: FontSize.sm,
    lineHeight: 20,
    textAlign: "center",
    marginTop: Spacing.md,
  },
});
