import React, { useCallback, useEffect, useState } from "react";
import { FlatList, Platform, RefreshControl, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { useGroups } from "@/context/GroupsContext";
import { GroupCard } from "@/components/group/GroupCard";
import { CreateGroupSheet } from "@/components/group/CreateGroupSheet";
import { EmptyState } from "@/components/ui/EmptyState";
import { BalancePill } from "@/components/ui/BalancePill";
import { Group } from "@/types";

type Filter = "all" | "trip" | "flat" | "office" | "event";

export default function GroupsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const { groups, loading, fetchGroups, memberProfiles, fetchMemberProfiles } = useGroups();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => { fetchGroups(); }, []);
  useEffect(() => {
    const allMemberIds = groups.flatMap(g => g.members);
    const unique = [...new Set(allMemberIds)];
    if (unique.length) fetchMemberProfiles(unique);
  }, [groups]);

  const topPad = Platform.OS === "web" ? 80 : insets.top;

  const filtered = groups.filter(g => {
    const matchSearch = g.name.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === "all" || g.type === filter;
    return matchSearch && matchFilter;
  });

  const FILTERS: { id: Filter; label: string }[] = [
    { id: "all", label: "All" },
    { id: "trip", label: "Trips" },
    { id: "flat", label: "Flat" },
    { id: "office", label: "Office" },
    { id: "event", label: "Events" },
  ];

  function getMyBalance(group: Group): number {
    return 0;
  }

  function getMemberNames(group: Group): string[] {
    return group.members.map(uid => memberProfiles[uid]?.display_name || "?").slice(0, 5);
  }

  const renderItem = ({ item }: { item: Group }) => (
    <GroupCard
      group={item}
      myBalance={getMyBalance(item)}
      memberNames={getMemberNames(item)}
      onPress={() => router.push({ pathname: "/group/[id]", params: { id: item.id } })}
    />
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 16, backgroundColor: colors.header }]}>
        <View style={styles.headerTop}>
          <View>
            <Text style={[styles.greeting, { color: colors.mutedForeground }]}>Hey, {profile?.username ? `@${profile.username}` : "there"} 👋</Text>
            <Text style={[styles.headerTitle, { color: colors.foreground }]}>Your Groups</Text>
          </View>
          <BalancePill amount={0} size="md" />
        </View>

        <View style={[styles.searchBar, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="search" size={16} color={colors.placeholder} />
          <TextInput
            style={[styles.searchInput, { color: colors.foreground }]}
            value={search}
            onChangeText={setSearch}
            placeholder="Search groups..."
            placeholderTextColor={colors.placeholder}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Feather name="x" size={16} color={colors.placeholder} />
            </TouchableOpacity>
          )}
        </View>

        <FlatList
          horizontal
          data={FILTERS}
          keyExtractor={i => i.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.filterChip, { backgroundColor: filter === item.id ? colors.primary : colors.card, borderColor: filter === item.id ? colors.primary : colors.border }]}
              onPress={() => setFilter(item.id)}
            >
              <Text style={[styles.filterText, { color: filter === item.id ? "#fff" : colors.mutedForeground }]}>{item.label}</Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {/* Groups List */}
      <FlatList
        data={filtered}
        keyExtractor={g => g.id}
        renderItem={renderItem}
        contentContainerStyle={[styles.list, filtered.length === 0 && { flex: 1 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchGroups} tintColor={colors.primary} />}
        ListEmptyComponent={
          <EmptyState
            icon="users"
            title={search ? "No groups found" : "No groups yet"}
            subtitle={search ? "Try a different search" : "Create a group to start splitting bills with friends"}
            action={search ? undefined : "Create Group"}
            onAction={() => setShowCreate(true)}
          />
        }
      />

      {/* FAB */}
      <TouchableOpacity
        style={[styles.fab, { backgroundColor: colors.primary, bottom: (Platform.OS === "web" ? 34 : insets.bottom) + 84 }]}
        onPress={() => setShowCreate(true)}
        activeOpacity={0.85}
      >
        <Feather name="plus" size={26} color="#fff" />
      </TouchableOpacity>

      <CreateGroupSheet visible={showCreate} onClose={() => setShowCreate(false)} onCreated={id => router.push({ pathname: "/group/[id]", params: { id } })} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 12 },
  headerTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 },
  greeting: { fontSize: 13, fontFamily: "Inter_400Regular", marginBottom: 2 },
  headerTitle: { fontSize: 26, fontFamily: "Inter_700Bold" },
  searchBar: { flexDirection: "row", alignItems: "center", borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10, gap: 10, marginBottom: 12 },
  searchInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  filterRow: { paddingRight: 20, gap: 8 },
  filterChip: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 7 },
  filterText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  list: { padding: 16 },
  fab: { position: "absolute", right: 20, width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center", shadowColor: "#6366F1", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.5, shadowRadius: 16, elevation: 8 },
});
