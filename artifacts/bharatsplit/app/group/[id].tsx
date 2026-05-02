import React, { useEffect, useState } from "react";
import { FlatList, Platform, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { useGroups } from "@/context/GroupsContext";
import { Expense, Settlement, SimplifiedDebt } from "@/types";
import { ExpenseCard } from "@/components/expense/ExpenseCard";
import { AddExpenseSheet } from "@/components/expense/AddExpenseSheet";
import { SettleSheet } from "@/components/payment/SettleSheet";
import { Avatar } from "@/components/ui/Avatar";
import { BalancePill } from "@/components/ui/BalancePill";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatINR, formatRelativeTime } from "@/lib/formatters";

type Tab = "expenses" | "balances" | "settlements";

export default function GroupDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { getGroup, getExpenses, deleteExpense, getSettlements, getGroupBalances, getSimplifiedDebts, memberProfiles, fetchMemberProfiles } = useGroups();

  const group = getGroup(id);
  const [tab, setTab] = useState<Tab>("expenses");
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [settleDebt, setSettleDebt] = useState<SimplifiedDebt | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (group) { fetchMemberProfiles(group.members); loadData(); }
  }, [group]);

  async function loadData() {
    if (!group) return;
    setLoading(true);
    const [exp, set] = await Promise.all([getExpenses(group.id), getSettlements(group.id)]);
    setExpenses(exp); setSettlements(set);
    setLoading(false);
  }

  if (!group) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <EmptyState icon="alert-circle" title="Group not found" subtitle="This group may have been deleted." />
      </View>
    );
  }

  const balances = getGroupBalances(group.id, group.members, expenses);
  const myBalance = balances[user?.id || ""] || 0;
  const simplifiedDebts = getSimplifiedDebts(group.id, group.members, expenses);

  const TABS: { id: Tab; label: string }[] = [
    { id: "expenses", label: "Expenses" },
    { id: "balances", label: "Balances" },
    { id: "settlements", label: "History" },
  ];

  const topPad = Platform.OS === "web" ? 80 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 10, backgroundColor: colors.header }]}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Feather name="arrow-left" size={22} color={colors.foreground} />
          </TouchableOpacity>
          <View style={styles.groupInfo}>
            <Text style={styles.groupEmoji}>{group.emoji}</Text>
            <View>
              <Text style={[styles.groupName, { color: colors.foreground }]} numberOfLines={1}>{group.name}</Text>
              <Text style={[styles.groupType, { color: colors.mutedForeground }]}>{group.members.length} members</Text>
            </View>
          </View>
          <TouchableOpacity onPress={() => setShowAddExpense(true)} style={[styles.addBtn, { backgroundColor: colors.primary }]}>
            <Feather name="plus" size={20} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Budget */}
        {group.budget && group.budget > 0 && (
          <View style={[styles.budgetSection, { backgroundColor: colors.card }]}>
            <ProgressBar spent={group.total_spent || 0} budget={group.budget} />
          </View>
        )}

        {/* My balance summary */}
        <View style={[styles.balanceSummary, { backgroundColor: colors.card }]}>
          <View style={styles.balanceItem}>
            <Text style={[styles.balanceLabel, { color: colors.mutedForeground }]}>Total Spent</Text>
            <Text style={[styles.balanceValue, { color: colors.foreground }]}>{formatINR(group.total_spent || 0)}</Text>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.balanceItem}>
            <Text style={[styles.balanceLabel, { color: colors.mutedForeground }]}>Your Balance</Text>
            <Text style={[styles.balanceValue, { color: myBalance >= 0 ? colors.success : colors.destructive }]}>
              {myBalance >= 0 ? `+${formatINR(myBalance)}` : `-${formatINR(Math.abs(myBalance))}`}
            </Text>
          </View>
        </View>

        {/* Member avatars */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.membersScroll}>
          {group.members.map(uid => {
            const name = memberProfiles[uid]?.display_name || "?";
            const bal = balances[uid] || 0;
            return (
              <View key={uid} style={styles.memberChip}>
                <Avatar name={name} uri={memberProfiles[uid]?.avatar_url} size={36} />
                <Text style={[styles.memberChipName, { color: colors.mutedForeground }]} numberOfLines={1}>{uid === user?.id ? "You" : name.split(" ")[0]}</Text>
                <BalancePill amount={bal} size="sm" />
              </View>
            );
          })}
        </ScrollView>

        {/* Tabs */}
        <View style={[styles.tabs, { backgroundColor: colors.elevated }]}>
          {TABS.map(t => (
            <TouchableOpacity key={t.id} style={[styles.tabBtn, tab === t.id && { backgroundColor: colors.primary }]} onPress={() => setTab(t.id)}>
              <Text style={[styles.tabText, { color: tab === t.id ? "#fff" : colors.mutedForeground }]}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Content */}
      {tab === "expenses" && (
        <FlatList
          data={expenses}
          keyExtractor={e => e.id}
          contentContainerStyle={[styles.listContent, expenses.length === 0 && { flex: 1 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={loadData} tintColor={colors.primary} />}
          renderItem={({ item }) => (
            <ExpenseCard
              expense={item}
              paidByName={memberProfiles[item.paid_by]?.display_name || "Someone"}
              myShare={item.splits[user?.id || ""] || 0}
              currentUserId={user?.id || ""}
              onDelete={() => { deleteExpense(group.id, item.id); setExpenses(prev => prev.filter(e => e.id !== item.id)); }}
            />
          )}
          ListEmptyComponent={
            <EmptyState icon="file-text" title="No expenses yet" subtitle="Add your first expense to start tracking" action="Add Expense" onAction={() => setShowAddExpense(true)} />
          }
        />
      )}

      {tab === "balances" && (
        <ScrollView contentContainerStyle={[styles.listContent, simplifiedDebts.length === 0 && { flex: 1 }]} showsVerticalScrollIndicator={false}>
          {simplifiedDebts.length === 0 ? (
            <EmptyState icon="check-circle" title="All settled up!" subtitle="Everyone is even — no debts to pay" />
          ) : (
            <>
              <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Minimum transactions to settle</Text>
              {simplifiedDebts.map((d, i) => (
                <View key={i} style={[styles.debtCard, { backgroundColor: colors.card }]}>
                  <Avatar name={d.from_name} size={40} />
                  <View style={styles.debtMiddle}>
                    <Text style={[styles.debtFrom, { color: colors.foreground }]}>{d.from_uid === user?.id ? "You" : d.from_name}</Text>
                    <View style={styles.debtArrow}>
                      <View style={[styles.debtLine, { backgroundColor: colors.destructive }]} />
                      <Feather name="arrow-right" size={14} color={colors.destructive} />
                    </View>
                    <Text style={[styles.debtTo, { color: colors.foreground }]}>{d.to_uid === user?.id ? "You" : d.to_name}</Text>
                  </View>
                  <View style={styles.debtRight}>
                    <Text style={[styles.debtAmount, { color: colors.destructive }]}>{formatINR(d.amount)}</Text>
                    {d.from_uid === user?.id && (
                      <TouchableOpacity style={[styles.settleBtn, { backgroundColor: colors.primary }]} onPress={() => setSettleDebt(d)}>
                        <Text style={styles.settleBtnText}>Settle</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ))}
            </>
          )}
        </ScrollView>
      )}

      {tab === "settlements" && (
        <FlatList
          data={settlements}
          keyExtractor={s => s.id}
          contentContainerStyle={[styles.listContent, settlements.length === 0 && { flex: 1 }]}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <View style={[styles.settlementCard, { backgroundColor: colors.card }]}>
              <Avatar name={memberProfiles[item.from_uid]?.display_name || "?"} size={36} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.settlementText, { color: colors.foreground }]}>
                  <Text style={{ fontFamily: "Inter_600SemiBold" }}>{item.from_uid === user?.id ? "You" : memberProfiles[item.from_uid]?.display_name || "?"}</Text>
                  {" paid "}<Text style={{ fontFamily: "Inter_600SemiBold" }}>{item.to_uid === user?.id ? "you" : memberProfiles[item.to_uid]?.display_name || "?"}</Text>
                </Text>
                <Text style={[styles.settlementTime, { color: colors.placeholder }]}>{formatRelativeTime(item.created_at)}</Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={[styles.settlementAmount, { color: colors.success }]}>{formatINR(item.amount)}</Text>
                <Text style={[styles.settlementStatus, { color: item.confirmed_by_creditor ? colors.success : colors.warning }]}>
                  {item.confirmed_by_creditor ? "Confirmed" : "Pending"}
                </Text>
              </View>
            </View>
          )}
          ListEmptyComponent={<EmptyState icon="clock" title="No settlements yet" subtitle="Settlements will appear here once debts are paid" />}
        />
      )}

      <AddExpenseSheet
        visible={showAddExpense}
        onClose={() => setShowAddExpense(false)}
        groupId={group.id}
        members={group.members}
        onAdded={loadData}
      />
      <SettleSheet
        visible={!!settleDebt}
        onClose={() => setSettleDebt(null)}
        debt={settleDebt}
        groupId={group.id}
        onSettled={loadData}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 4 },
  headerTop: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 14 },
  backBtn: { padding: 4 },
  groupInfo: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  groupEmoji: { fontSize: 28 },
  groupName: { fontSize: 18, fontFamily: "Inter_700Bold", maxWidth: 180 },
  groupType: { fontSize: 12, fontFamily: "Inter_400Regular" },
  addBtn: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  budgetSection: { borderRadius: 14, padding: 14, marginBottom: 10 },
  balanceSummary: { flexDirection: "row", borderRadius: 14, marginBottom: 12, overflow: "hidden" },
  balanceItem: { flex: 1, alignItems: "center", paddingVertical: 12 },
  balanceLabel: { fontSize: 11, fontFamily: "Inter_500Medium", marginBottom: 4 },
  balanceValue: { fontSize: 18, fontFamily: "Inter_700Bold" },
  divider: { width: 1 },
  membersScroll: { marginBottom: 12 },
  memberChip: { alignItems: "center", marginRight: 14, gap: 4 },
  memberChipName: { fontSize: 11, fontFamily: "Inter_400Regular" },
  tabs: { flexDirection: "row", borderRadius: 12, padding: 4, marginBottom: 4 },
  tabBtn: { flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: "center" },
  tabText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  listContent: { padding: 16 },
  sectionLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", letterSpacing: 0.5, textTransform: "uppercase", marginBottom: 12 },
  debtCard: { flexDirection: "row", alignItems: "center", borderRadius: 14, padding: 14, marginBottom: 10, gap: 12 },
  debtMiddle: { flex: 1, alignItems: "center" },
  debtFrom: { fontSize: 13, fontFamily: "Inter_500Medium" },
  debtArrow: { flexDirection: "row", alignItems: "center", marginVertical: 4 },
  debtLine: { width: 40, height: 1, marginRight: 2 },
  debtTo: { fontSize: 13, fontFamily: "Inter_500Medium" },
  debtRight: { alignItems: "flex-end", gap: 6 },
  debtAmount: { fontSize: 16, fontFamily: "Inter_700Bold" },
  settleBtn: { borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  settleBtnText: { color: "#fff", fontSize: 12, fontFamily: "Inter_600SemiBold" },
  settlementCard: { flexDirection: "row", alignItems: "center", borderRadius: 14, padding: 14, marginBottom: 10, gap: 12 },
  settlementText: { fontSize: 14, fontFamily: "Inter_400Regular", marginBottom: 3 },
  settlementTime: { fontSize: 12, fontFamily: "Inter_400Regular" },
  settlementAmount: { fontSize: 16, fontFamily: "Inter_700Bold", marginBottom: 2 },
  settlementStatus: { fontSize: 11, fontFamily: "Inter_500Medium" },
});
