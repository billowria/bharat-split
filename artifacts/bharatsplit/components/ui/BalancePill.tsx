import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { formatINR } from "@/lib/formatters";

interface BalancePillProps {
  amount: number;
  size?: "sm" | "md" | "lg";
}

export function BalancePill({ amount, size = "sm" }: BalancePillProps) {
  const isPositive = amount > 0;
  const isNeutral = Math.abs(amount) < 0.5;
  const color = isNeutral ? "#A1A1AA" : isPositive ? "#10B981" : "#F43F5E";
  const bg = isNeutral ? "#A1A1AA22" : isPositive ? "#10B98122" : "#F43F5E22";
  const label = isNeutral ? "Settled" : isPositive ? `+${formatINR(amount)}` : `-${formatINR(Math.abs(amount))}`;
  const fontSize = size === "lg" ? 16 : size === "md" ? 13 : 11;
  const px = size === "lg" ? 12 : size === "md" ? 10 : 8;
  const py = size === "lg" ? 6 : size === "md" ? 4 : 3;

  return (
    <View style={[styles.pill, { backgroundColor: bg, paddingHorizontal: px, paddingVertical: py }]}>
      <Text style={[styles.text, { color, fontSize }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { borderRadius: 999, alignSelf: "flex-start" },
  text: { fontFamily: "Inter_700Bold" },
});
