import React, { createContext, useCallback, useContext, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Group, Expense, Settlement, SimplifiedDebt } from "@/types";
import { simplifyDebts } from "@/lib/formatters";
import { useAuth } from "./AuthContext";

interface GroupsContextType {
  groups: Group[];
  loading: boolean;
  fetchGroups: () => Promise<void>;
  createGroup: (data: Partial<Group>) => Promise<Group | null>;
  getGroup: (id: string) => Group | undefined;
  getExpenses: (groupId: string) => Promise<Expense[]>;
  addExpense: (groupId: string, expense: Partial<Expense>) => Promise<void>;
  deleteExpense: (groupId: string, expenseId: string) => Promise<void>;
  getSettlements: (groupId: string) => Promise<Settlement[]>;
  addSettlement: (groupId: string, settlement: Partial<Settlement>) => Promise<void>;
  confirmSettlement: (groupId: string, settlementId: string) => Promise<void>;
  getGroupBalances: (groupId: string, members: string[], expenses: Expense[]) => Record<string, number>;
  getSimplifiedDebts: (groupId: string, members: string[], expenses: Expense[]) => SimplifiedDebt[];
  memberProfiles: Record<string, { display_name: string; avatar_url?: string; upi_id?: string }>;
  fetchMemberProfiles: (uids: string[]) => Promise<void>;
}

const GroupsContext = createContext<GroupsContextType | null>(null);

export function GroupsProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(false);
  const [memberProfiles, setMemberProfiles] = useState<Record<string, { display_name: string; avatar_url?: string; upi_id?: string }>>({});

  const fetchGroups = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from("splitwise_groups")
      .select("*")
      .contains("members", [user.id])
      .eq("is_archived", false)
      .order("created_at", { ascending: false });
    if (data) setGroups(data as Group[]);
    setLoading(false);
  }, [user]);

  const createGroup = useCallback(async (data: Partial<Group>): Promise<Group | null> => {
    if (!user) return null;
    const { data: group, error } = await supabase
      .from("splitwise_groups")
      .insert({ ...data, admin_uid: user.id, members: [user.id, ...(data.members || [])], currency: "INR", total_spent: 0, is_archived: false })
      .select()
      .single();
    if (!error && group) {
      setGroups(prev => [group as Group, ...prev]);
      return group as Group;
    }
    return null;
  }, [user]);

  const getGroup = useCallback((id: string) => groups.find(g => g.id === id), [groups]);

  const getExpenses = useCallback(async (groupId: string): Promise<Expense[]> => {
    const { data } = await supabase
      .from("splitwise_expenses")
      .select("*")
      .eq("group_id", groupId)
      .eq("is_settled", false)
      .order("created_at", { ascending: false });
    return (data || []) as Expense[];
  }, []);

  const addExpense = useCallback(async (groupId: string, expense: Partial<Expense>) => {
    if (!user) return;
    await supabase.from("splitwise_expenses").insert({ ...expense, group_id: groupId, created_by: user.id, is_settled: false });
    const group = groups.find(g => g.id === groupId);
    if (group) {
      await supabase.from("splitwise_groups").update({ total_spent: (group.total_spent || 0) + (expense.amount || 0) }).eq("id", groupId);
      setGroups(prev => prev.map(g => g.id === groupId ? { ...g, total_spent: (g.total_spent || 0) + (expense.amount || 0) } : g));
    }
  }, [user, groups]);

  const deleteExpense = useCallback(async (groupId: string, expenseId: string) => {
    await supabase.from("splitwise_expenses").delete().eq("id", expenseId).eq("group_id", groupId);
  }, []);

  const getSettlements = useCallback(async (groupId: string): Promise<Settlement[]> => {
    const { data } = await supabase.from("splitwise_settlements").select("*").eq("group_id", groupId).order("created_at", { ascending: false });
    return (data || []) as Settlement[];
  }, []);

  const addSettlement = useCallback(async (groupId: string, settlement: Partial<Settlement>) => {
    if (!user) return;
    await supabase.from("splitwise_settlements").insert({ ...settlement, group_id: groupId, confirmed_by_creditor: false });
  }, [user]);

  const confirmSettlement = useCallback(async (groupId: string, settlementId: string) => {
    await supabase.from("splitwise_settlements").update({ confirmed_by_creditor: true }).eq("id", settlementId).eq("group_id", groupId);
  }, []);

  const getGroupBalances = useCallback((groupId: string, members: string[], expenses: Expense[]): Record<string, number> => {
    const balances: Record<string, number> = {};
    members.forEach(m => { balances[m] = 0; });
    expenses.forEach(exp => {
      balances[exp.paid_by] = (balances[exp.paid_by] || 0) + exp.amount;
      Object.entries(exp.splits).forEach(([uid, share]) => {
        balances[uid] = (balances[uid] || 0) - share;
      });
    });
    return balances;
  }, []);

  const getSimplifiedDebts = useCallback((groupId: string, members: string[], expenses: Expense[]): SimplifiedDebt[] => {
    const balances = getGroupBalances(groupId, members, expenses);
    const raw = simplifyDebts(balances);
    return raw.map(d => ({
      ...d,
      from_uid: d.from,
      to_uid: d.to,
      from_name: memberProfiles[d.from]?.display_name || "Unknown",
      to_name: memberProfiles[d.to]?.display_name || "Unknown",
      from_avatar: memberProfiles[d.from]?.avatar_url,
      to_avatar: memberProfiles[d.to]?.avatar_url,
    }));
  }, [getGroupBalances, memberProfiles]);

  const fetchMemberProfiles = useCallback(async (uids: string[]) => {
    const missing = uids.filter(uid => !memberProfiles[uid]);
    if (missing.length === 0) return;
    const { data } = await supabase.from("splitwise_profiles").select("id, display_name, avatar_url, upi_id").in("id", missing);
    if (data) {
      const map: typeof memberProfiles = {};
      data.forEach(p => { map[p.id] = p; });
      setMemberProfiles(prev => ({ ...prev, ...map }));
    }
  }, [memberProfiles]);

  return (
    <GroupsContext.Provider value={{
      groups, loading, fetchGroups, createGroup, getGroup,
      getExpenses, addExpense, deleteExpense,
      getSettlements, addSettlement, confirmSettlement,
      getGroupBalances, getSimplifiedDebts,
      memberProfiles, fetchMemberProfiles
    }}>
      {children}
    </GroupsContext.Provider>
  );
}

export function useGroups() {
  const ctx = useContext(GroupsContext);
  if (!ctx) throw new Error("useGroups must be used inside GroupsProvider");
  return ctx;
}
