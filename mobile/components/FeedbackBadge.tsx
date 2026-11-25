import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { FontSize, Radius, Spacing } from "../constants/app-theme";

interface FeedbackBadgeProps {
  band: "green" | "amber" | "red";
  confidence: number; // 0-1
}

const BAND_CONFIG = {
  green: { label: "Great work!", color: "#2BC48A", text: "#071412" },
  amber: { label: "Close — try again", color: "#F6B94A", text: "#071412" },
  red: { label: "Not quite yet", color: "#D96A6A", text: "#FFFFFF" },
};

export default function FeedbackBadge({ band, confidence }: FeedbackBadgeProps) {
  const config = BAND_CONFIG[band];
  const confidencePercent = Math.round(confidence * 100);

  return (
    <View style={[styles.container, { backgroundColor: config.color }]}>
      <Text style={[styles.label, { color: config.text }]}>{config.label}</Text>
      <Text style={[styles.confidence, { color: config.text }]}>{confidencePercent}% confident</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: Radius?.md ?? 12,
    padding: Spacing?.md ?? 16,
    alignItems: "center",
    marginVertical: Spacing?.sm ?? 8,
  },
  label: {
    fontSize: FontSize?.lg ?? 20,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  confidence: {
    fontSize: FontSize?.sm ?? 14,
    color: "#FFFFFF",
    marginTop: 4,
    opacity: 0.9,
  },
});