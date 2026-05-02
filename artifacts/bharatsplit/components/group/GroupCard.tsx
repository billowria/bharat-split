import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import { Group } from "@/types";
import { AvatarStack } from "@/components/ui/Avatar";
import { BalancePill } from "@/components/ui/BalancePill";
import { formatRelativeTime } from "@/lib/formatters";
import { formatINR } from "@/lib/formatters";
import { ProgressBar } from "@/components/ui/ProgressBar";

interface GroupCardProps {
  group: Group;
  myBalance: number;
  memberNames: string[];
  onPress: () => void;
}

const TYPE_LABELS: Record<string, string> = {
  trip: "Trip", flat: "Flat/PG", office: "Office", event: "Event", other: "Other"
};

export function GroupCard({ group, myBalance, memberNames, onPress }: GroupCardProps) {
  const colors = useColors();
  const accentColor = group.cover_color || colors.primary;

  return (
    <TouchableOpacity style={[styles.card, { backgroundColor: colors.card, borderLeftColor: accentColor }]} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.top}>
        <View style={[styles.emojiWrap, { backgroundColor: `${accentColor}22` }]}>
          <Text style={styles.emoji}>{group.emoji}</Text>
        </View>
        <View style={styles.info}>
          <Text style={[styles.name, { color: colors.foreground }]} numberOfLines={1}>{group.name}</Text>
          <Text style={[styles.type, { color: colors.mutedForeground }]}>{TYPE_LABELS[group.type]} · {group.members.length} members</Text>
        </View>
        <BalancePill amount={myBalance} />
      </View>

      {group.budget && group.budget > 0 && (
        <View style={styles.budgetWrap}>
          <ProgressBar spent={group.total_spent || 0} budget={group.budget} showLabels={false} />
        </View>
      )}

      <View style={styles.bottom}>
        <AvatarStack names={memberNames} size={26} max={4} />
        <Text style={[styles.time, { color: colors.placeholder }]}>{formatRelativeTime(group.created_at)}</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, padding: 16, marginBottom: 12, borderLeftWidth: 3 },
  top: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 10 },
  emojiWrap: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  emoji: { fontSize: 22 },
  info: { flex: 1 },
  name: { fontSize: 16, fontFamily: "Inter_600SemiBold", marginBottom: 2 },
  type: { fontSize: 12, fontFamily: "Inter_400Regular" },
  budgetWrap: { marginBottom: 10 },
  bottom: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  time: { fontSize: 11, fontFamily: "Inter_400Regular" },
});
