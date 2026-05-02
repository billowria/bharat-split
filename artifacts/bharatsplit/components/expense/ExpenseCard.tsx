import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { Expense } from "@/types";
import { CATEGORIES } from "@/types";
import { formatINR, formatRelativeTime } from "@/lib/formatters";

interface ExpenseCardProps {
  expense: Expense;
  paidByName: string;
  myShare: number;
  currentUserId: string;
  onPress?: () => void;
  onDelete?: () => void;
}

export function ExpenseCard({ expense, paidByName, myShare, currentUserId, onPress, onDelete }: ExpenseCardProps) {
  const colors = useColors();
  const category = CATEGORIES.find(c => c.id === expense.category);
  const iPaid = expense.paid_by === currentUserId;

  return (
    <TouchableOpacity style={[styles.card, { backgroundColor: colors.card }]} onPress={onPress} activeOpacity={0.85}>
      <View style={[styles.iconWrap, { backgroundColor: colors.elevated }]}>
        <Text style={styles.categoryIcon}>{category?.icon || "📋"}</Text>
      </View>
      <View style={styles.middle}>
        <Text style={[styles.title, { color: colors.foreground }]} numberOfLines={1}>{expense.title}</Text>
        <Text style={[styles.sub, { color: colors.mutedForeground }]}>
          {iPaid ? "You paid" : `${paidByName} paid`} · {formatRelativeTime(expense.created_at)}
        </Text>
      </View>
      <View style={styles.right}>
        <Text style={[styles.amount, { color: colors.foreground }]}>{formatINR(expense.amount)}</Text>
        <Text style={[styles.share, { color: iPaid ? colors.success : colors.destructive }]}>
          {iPaid ? `you lent ${formatINR(expense.amount - myShare)}` : `your share ${formatINR(myShare)}`}
        </Text>
      </View>
      {onDelete && (
        <TouchableOpacity style={styles.deleteBtn} onPress={onDelete} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Feather name="trash-2" size={14} color={colors.destructive} />
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", alignItems: "center", borderRadius: 14, padding: 14, marginBottom: 10, gap: 12 },
  iconWrap: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  categoryIcon: { fontSize: 20 },
  middle: { flex: 1 },
  title: { fontSize: 15, fontFamily: "Inter_600SemiBold", marginBottom: 3 },
  sub: { fontSize: 12, fontFamily: "Inter_400Regular" },
  right: { alignItems: "flex-end" },
  amount: { fontSize: 15, fontFamily: "Inter_700Bold", marginBottom: 2 },
  share: { fontSize: 11, fontFamily: "Inter_500Medium" },
  deleteBtn: { padding: 4 },
});
