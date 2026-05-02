import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { formatINR } from "@/lib/formatters";

interface ProgressBarProps {
  spent: number;
  budget: number;
  showLabels?: boolean;
}

export function ProgressBar({ spent, budget, showLabels = true }: ProgressBarProps) {
  const pct = Math.min((spent / budget) * 100, 100);
  const color = pct >= 80 ? "#F43F5E" : pct >= 70 ? "#F59E0B" : "#10B981";
  const remaining = Math.max(budget - spent, 0);

  return (
    <View>
      {showLabels && (
        <View style={styles.labels}>
          <Text style={styles.label}>{formatINR(spent)} spent</Text>
          <Text style={styles.label}>{formatINR(remaining)} left</Text>
        </View>
      )}
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct}%` as any, backgroundColor: color }]} />
      </View>
      {showLabels && (
        <Text style={[styles.pct, { color }]}>{pct.toFixed(0)}% of {formatINR(budget)} budget</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  labels: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  label: { fontSize: 12, color: "#A1A1AA", fontFamily: "Inter_400Regular" },
  track: { height: 6, backgroundColor: "#2A2A3A", borderRadius: 999, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 999 },
  pct: { fontSize: 11, fontFamily: "Inter_500Medium", marginTop: 4 },
});
