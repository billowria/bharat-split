import React, { useState } from "react";
import { Alert, Linking, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";
import { Sheet } from "@/components/ui/Sheet";
import { SimplifiedDebt, UPI_APPS } from "@/types";
import { formatINR, generateUPILink } from "@/lib/formatters";
import { useGroups } from "@/context/GroupsContext";

interface Props {
  visible: boolean;
  onClose: () => void;
  debt: SimplifiedDebt | null;
  groupId: string;
  onSettled: () => void;
}

export function SettleSheet({ visible, onClose, debt, groupId, onSettled }: Props) {
  const colors = useColors();
  const { addSettlement, memberProfiles } = useGroups();
  const [method, setMethod] = useState<"upi" | "cash" | null>(null);
  const [loading, setLoading] = useState(false);

  if (!debt) return null;

  const toProfile = memberProfiles[debt.to_uid];
  const upiId = toProfile?.upi_id;

  async function openUPIApp(app: string) {
    if (!upiId) { Alert.alert("No UPI ID", "This person hasn't set their UPI ID yet."); return; }
    const link = generateUPILink(upiId, debt!.to_name, debt!.amount, `BharatSplit settlement`);
    await Linking.openURL(link).catch(() => Alert.alert("Error", "Could not open payment app."));
  }

  async function markAsPaid() {
    setLoading(true);
    await addSettlement(groupId, { from_uid: debt!.from_uid, to_uid: debt!.to_uid, amount: debt!.amount });
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setLoading(false);
    onSettled();
    onClose();
  }

  return (
    <Sheet visible={visible} onClose={onClose} height={520}>
      <View style={styles.inner}>
        <Text style={[styles.title, { color: colors.foreground }]}>Settle Up</Text>
        <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>You owe {debt.to_name}</Text>
          <Text style={[styles.summaryAmount, { color: colors.destructive }]}>{formatINR(debt.amount)}</Text>
          {upiId && <Text style={[styles.upiId, { color: colors.mutedForeground }]}>UPI: {upiId}</Text>}
        </View>

        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Pay with</Text>

        <View style={styles.methodRow}>
          {UPI_APPS.slice(0, 3).map(app => (
            <TouchableOpacity
              key={app.id}
              style={[styles.appBtn, { backgroundColor: `${app.color}22`, borderColor: `${app.color}44` }]}
              onPress={() => openUPIApp(app.id)}
              activeOpacity={0.8}
            >
              <Text style={[styles.appLabel, { color: app.color }]}>{app.label}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity
            style={[styles.appBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => openUPIApp("bhim")}
            activeOpacity={0.8}
          >
            <Text style={[styles.appLabel, { color: "#FF6B35" }]}>BHIM</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.cashBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={() => setMethod("cash")}
          activeOpacity={0.8}
        >
          <Feather name="dollar-sign" size={18} color={colors.mutedForeground} />
          <Text style={[styles.cashLabel, { color: colors.foreground }]}>Cash / Bank Transfer</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.markPaidBtn, { backgroundColor: loading ? colors.elevated : colors.success }]}
          onPress={markAsPaid}
          disabled={loading}
          activeOpacity={0.85}
        >
          <Feather name="check-circle" size={18} color="#fff" />
          <Text style={styles.markPaidText}>{loading ? "Recording..." : "Mark as Paid"}</Text>
        </TouchableOpacity>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  inner: { padding: 24, flex: 1 },
  title: { fontSize: 22, fontFamily: "Inter_700Bold", marginBottom: 16 },
  summaryCard: { borderRadius: 16, padding: 20, alignItems: "center", marginBottom: 24 },
  summaryLabel: { fontSize: 14, fontFamily: "Inter_400Regular", marginBottom: 8 },
  summaryAmount: { fontSize: 36, fontFamily: "Inter_700Bold", marginBottom: 4 },
  upiId: { fontSize: 13, fontFamily: "Inter_400Regular" },
  sectionLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", letterSpacing: 0.5, textTransform: "uppercase", marginBottom: 12 },
  methodRow: { flexDirection: "row", gap: 10, marginBottom: 16 },
  appBtn: { flex: 1, borderRadius: 12, borderWidth: 1, paddingVertical: 12, alignItems: "center" },
  appLabel: { fontSize: 12, fontFamily: "Inter_700Bold" },
  cashBtn: { flexDirection: "row", borderRadius: 12, borderWidth: 1, paddingVertical: 14, paddingHorizontal: 16, alignItems: "center", gap: 10, marginBottom: 16 },
  cashLabel: { fontSize: 15, fontFamily: "Inter_500Medium" },
  markPaidBtn: { flexDirection: "row", borderRadius: 14, paddingVertical: 16, alignItems: "center", justifyContent: "center", gap: 8 },
  markPaidText: { color: "#fff", fontSize: 16, fontFamily: "Inter_700Bold" },
});
