import React from "react";
import { StyleSheet, Text, View } from "react-native";

interface BadgeProps {
  label: string;
  color?: string;
  bgColor?: string;
  size?: "sm" | "md";
}

export function Badge({ label, color = "#6366F1", bgColor, size = "sm" }: BadgeProps) {
  const bg = bgColor || `${color}22`;
  return (
    <View style={[styles.badge, { backgroundColor: bg, paddingHorizontal: size === "md" ? 10 : 8, paddingVertical: size === "md" ? 4 : 3 }]}>
      <Text style={[styles.text, { color, fontSize: size === "md" ? 12 : 11 }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { borderRadius: 999, alignSelf: "flex-start" },
  text: { fontFamily: "Inter_600SemiBold", letterSpacing: 0.2 },
});
