import React, { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";
import { Sheet } from "@/components/ui/Sheet";
import { CATEGORIES, Expense, SplitType } from "@/types";
import { useAuth } from "@/context/AuthContext";
import { useGroups } from "@/context/GroupsContext";
import { formatINR } from "@/lib/formatters";

interface Props {
  visible: boolean;
  onClose: () => void;
  groupId: string;
  members: string[];
  onAdded: () => void;
}

const SPLIT_TYPES: { id: SplitType; label: string }[] = [
  { id: "equal", label: "Equal" },
  { id: "exact", label: "Exact" },
  { id: "percentage", label: "%" },
];

export function AddExpenseSheet({ visible, onClose, groupId, members, onAdded }: Props) {
  const colors = useColors();
  const { user, profile } = useAuth();
  const { addExpense, memberProfiles } = useGroups();

  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("restaurant");
  const [splitType, setSplitType] = useState<SplitType>("equal");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [exactSplits, setExactSplits] = useState<Record<string, string>>({});

  function computeSplits(): Record<string, number> {
    const total = parseFloat(amount) || 0;
    if (splitType === "equal") {
      const share = total / members.length;
      return Object.fromEntries(members.map(m => [m, Math.round(share * 100) / 100]));
    }
    if (splitType === "exact") {
      return Object.fromEntries(members.map(m => [m, parseFloat(exactSplits[m] || "0")]));
    }
    return Object.fromEntries(members.map(m => [m, total / members.length]));
  }

  async function handleSubmit() {
    if (!title.trim() || !amount || parseFloat(amount) <= 0) {
      Alert.alert("Missing fields", "Please enter a title and amount.");
      return;
    }
    setLoading(true);
    await addExpense(groupId, {
      title: title.trim(),
      amount: parseFloat(amount),
      category,
      paid_by: user!.id,
      split_type: splitType,
      splits: computeSplits(),
      note: note.trim(),
    });
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setTitle(""); setAmount(""); setCategory("restaurant"); setNote("");
    setLoading(false);
    onAdded();
    onClose();
  }

  const remainingForExact = parseFloat(amount || "0") - Object.values(exactSplits).reduce((s, v) => s + (parseFloat(v) || 0), 0);

  return (
    <Sheet visible={visible} onClose={onClose}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Add Expense</Text>
        <TouchableOpacity onPress={onClose}><Feather name="x" size={22} color={colors.mutedForeground} /></TouchableOpacity>
      </View>
      <ScrollView style={styles.body} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {/* Amount */}
        <View style={styles.amountWrap}>
          <Text style={[styles.rupeeSign, { color: colors.primary }]}>₹</Text>
          <TextInput
            style={[styles.amountInput, { color: colors.foreground }]}
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
            placeholder="0"
            placeholderTextColor={colors.placeholder}
          />
        </View>

        {/* Title */}
        <TextInput
          style={[styles.input, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border }]}
          value={title}
          onChangeText={setTitle}
          placeholder="What's this for?"
          placeholderTextColor={colors.placeholder}
        />

        {/* Category */}
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Category</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
          {CATEGORIES.slice(0, 12).map(cat => (
            <TouchableOpacity
              key={cat.id}
              style={[styles.catChip, { backgroundColor: category === cat.id ? colors.primary : colors.card, borderColor: category === cat.id ? colors.primary : colors.border }]}
              onPress={() => setCategory(cat.id)}
            >
              <Text style={styles.catIcon}>{cat.icon}</Text>
              <Text style={[styles.catLabel, { color: category === cat.id ? "#fff" : colors.mutedForeground }]}>{cat.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Split Type */}
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Split</Text>
        <View style={[styles.splitTabs, { backgroundColor: colors.card }]}>
          {SPLIT_TYPES.map(s => (
            <TouchableOpacity
              key={s.id}
              style={[styles.splitTab, splitType === s.id && { backgroundColor: colors.primary }]}
              onPress={() => setSplitType(s.id)}
            >
              <Text style={[styles.splitTabText, { color: splitType === s.id ? "#fff" : colors.mutedForeground }]}>{s.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Split Preview */}
        {members.map(uid => {
          const name = memberProfiles[uid]?.display_name || uid.slice(0, 6);
          const share = splitType === "equal"
            ? (parseFloat(amount || "0") / members.length)
            : parseFloat(exactSplits[uid] || "0");
          return (
            <View key={uid} style={styles.splitRow}>
              <Text style={[styles.splitName, { color: colors.foreground }]}>{uid === user?.id ? "You" : name}</Text>
              {splitType === "exact" ? (
                <TextInput
                  style={[styles.splitInput, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border }]}
                  value={exactSplits[uid] || ""}
                  onChangeText={v => setExactSplits(prev => ({ ...prev, [uid]: v }))}
                  keyboardType="decimal-pad"
                  placeholder="₹0"
                  placeholderTextColor={colors.placeholder}
                />
              ) : (
                <Text style={[styles.splitAmount, { color: colors.primary }]}>{formatINR(share)}</Text>
              )}
            </View>
          );
        })}

        {splitType === "exact" && (
          <Text style={[styles.remaining, { color: Math.abs(remainingForExact) < 0.5 ? colors.success : colors.warning }]}>
            {Math.abs(remainingForExact) < 0.5 ? "✓ Balanced" : `Remaining: ${formatINR(remainingForExact)}`}
          </Text>
        )}

        {/* Note */}
        <TextInput
          style={[styles.input, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border }]}
          value={note}
          onChangeText={setNote}
          placeholder="Add a note (optional)"
          placeholderTextColor={colors.placeholder}
        />

        <TouchableOpacity
          style={[styles.submitBtn, { backgroundColor: loading ? colors.elevated : colors.primary }]}
          onPress={handleSubmit}
          disabled={loading}
          activeOpacity={0.85}
        >
          <Text style={styles.submitText}>{loading ? "Adding..." : "Add Expense"}</Text>
        </TouchableOpacity>
        <View style={{ height: 40 }} />
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1 },
  headerTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  body: { paddingHorizontal: 20 },
  amountWrap: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 24 },
  rupeeSign: { fontSize: 36, fontFamily: "Inter_700Bold", marginRight: 4 },
  amountInput: { fontSize: 48, fontFamily: "Inter_700Bold", minWidth: 100 },
  input: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 14, fontSize: 15, fontFamily: "Inter_400Regular", marginBottom: 14 },
  sectionLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", letterSpacing: 0.5, textTransform: "uppercase", marginBottom: 10 },
  catScroll: { marginBottom: 16 },
  catChip: { alignItems: "center", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, marginRight: 8, gap: 4 },
  catIcon: { fontSize: 18 },
  catLabel: { fontSize: 11, fontFamily: "Inter_500Medium" },
  splitTabs: { flexDirection: "row", borderRadius: 12, padding: 4, marginBottom: 14 },
  splitTab: { flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: "center" },
  splitTabText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  splitRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  splitName: { fontSize: 14, fontFamily: "Inter_500Medium" },
  splitAmount: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  splitInput: { borderRadius: 8, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 6, width: 100, fontSize: 14, textAlign: "right", fontFamily: "Inter_400Regular" },
  remaining: { textAlign: "right", fontSize: 13, fontFamily: "Inter_600SemiBold", marginBottom: 14 },
  submitBtn: { borderRadius: 14, paddingVertical: 16, alignItems: "center", marginTop: 8 },
  submitText: { color: "#fff", fontSize: 16, fontFamily: "Inter_700Bold" },
});
