import React, { useEffect, useState } from "react";
import { FlatList, Platform, RefreshControl, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { Badge } from "@/components/ui/Badge";

interface Friend { id: string; display_name: string; username: string; avatar_url?: string; upi_apps: string[] }
interface Request { id: string; initiator_uid: string; display_name: string; username: string }

export default function FriendsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [tab, setTab] = useState<"friends" | "requests">("friends");
  const [search, setSearch] = useState("");
  const [friends, setFriends] = useState<Friend[]>([]);
  const [requests, setRequests] = useState<Request[]>([]);
  const [searchResults, setSearchResults] = useState<Friend[]>([]);
  const [loading, setLoading] = useState(false);

  const topPad = Platform.OS === "web" ? 80 : insets.top;

  useEffect(() => { loadFriends(); }, []);

  async function loadFriends() {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from("splitwise_friendships")
      .select("id, initiator_uid, status, uids")
      .contains("uids", [user.id])
      .eq("status", "accepted");

    if (data) {
      const friendIds = data.map(f => f.uids.find((u: string) => u !== user.id)).filter(Boolean);
      if (friendIds.length) {
        const { data: profiles } = await supabase.from("splitwise_profiles").select("id, display_name, username, avatar_url, upi_apps").in("id", friendIds);
        setFriends((profiles || []) as Friend[]);
      }
    }

    const { data: pending } = await supabase
      .from("splitwise_friendships")
      .select("id, initiator_uid, uids")
      .contains("uids", [user.id])
      .eq("status", "pending")
      .neq("initiator_uid", user.id);

    if (pending) {
      const initiatorIds = pending.map(r => r.initiator_uid);
      const { data: profiles } = await supabase.from("splitwise_profiles").select("id, display_name, username").in("id", initiatorIds);
      setRequests(pending.map(r => {
        const p = (profiles || []).find((x: any) => x.id === r.initiator_uid);
        return { id: r.id, initiator_uid: r.initiator_uid, display_name: p?.display_name || "?", username: p?.username || "?" };
      }));
    }
    setLoading(false);
  }

  let timer: ReturnType<typeof setTimeout>;
  async function searchUsers(q: string) {
    setSearch(q);
    clearTimeout(timer);
    if (q.length < 2) { setSearchResults([]); return; }
    timer = setTimeout(async () => {
      const { data } = await supabase.from("splitwise_profiles").select("id, display_name, username, avatar_url, upi_apps").ilike("username", `%${q}%`).neq("id", user?.id).limit(8);
      setSearchResults((data || []) as Friend[]);
    }, 400);
  }

  async function sendFriendRequest(toId: string) {
    if (!user) return;
    const compositeId = [user.id, toId].sort().join("_");
    await supabase.from("splitwise_friendships").upsert({ id: compositeId, uids: [user.id, toId], status: "pending", initiator_uid: user.id });
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setSearchResults(prev => prev.filter(r => r.id !== toId));
  }

  async function acceptRequest(requestId: string) {
    await supabase.from("splitwise_friendships").update({ status: "accepted" }).eq("id", requestId);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    loadFriends();
  }

  const displayedFriends = friends.filter(f =>
    f.display_name.toLowerCase().includes(search.toLowerCase()) ||
    f.username.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 16, backgroundColor: colors.header }]}>
        <View style={styles.headerTop}>
          <Text style={[styles.title, { color: colors.foreground }]}>Friends</Text>
          {requests.length > 0 && <Badge label={`${requests.length}`} color={colors.primary} />}
        </View>

        <View style={[styles.searchBar, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="search" size={16} color={colors.placeholder} />
          <TextInput
            style={[styles.searchInput, { color: colors.foreground }]}
            value={search}
            onChangeText={searchUsers}
            placeholder="Search @username to add..."
            placeholderTextColor={colors.placeholder}
          />
        </View>

        <View style={[styles.tabs, { backgroundColor: colors.elevated }]}>
          {(["friends", "requests"] as const).map(t => (
            <TouchableOpacity key={t} style={[styles.tabBtn, tab === t && { backgroundColor: colors.primary }]} onPress={() => setTab(t)}>
              <Text style={[styles.tabText, { color: tab === t ? "#fff" : colors.mutedForeground }]}>
                {t === "friends" ? "My Friends" : `Requests${requests.length > 0 ? ` (${requests.length})` : ""}`}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {searchResults.length > 0 && (
        <View style={[styles.searchDropdown, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {searchResults.map(r => (
            <View key={r.id} style={styles.searchResult}>
              <Avatar name={r.display_name} uri={r.avatar_url} size={40} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.resultName, { color: colors.foreground }]}>{r.display_name}</Text>
                <Text style={[styles.resultUsername, { color: colors.mutedForeground }]}>@{r.username}</Text>
              </View>
              <TouchableOpacity style={[styles.addBtn, { backgroundColor: colors.primary }]} onPress={() => sendFriendRequest(r.id)}>
                <Feather name="user-plus" size={16} color="#fff" />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      {tab === "friends" && (
        <FlatList
          data={displayedFriends}
          keyExtractor={f => f.id}
          contentContainerStyle={[styles.list, displayedFriends.length === 0 && { flex: 1 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={loadFriends} tintColor={colors.primary} />}
          renderItem={({ item }) => (
            <View style={[styles.friendCard, { backgroundColor: colors.card }]}>
              <Avatar name={item.display_name} uri={item.avatar_url} size={48} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.friendName, { color: colors.foreground }]}>{item.display_name}</Text>
                <Text style={[styles.friendUsername, { color: colors.mutedForeground }]}>@{item.username}</Text>
                {item.upi_apps?.length > 0 && (
                  <View style={styles.appsRow}>
                    {item.upi_apps.slice(0, 3).map(app => <Text key={app} style={[styles.appTag, { color: colors.placeholder }]}>{app}</Text>)}
                  </View>
                )}
              </View>
            </View>
          )}
          ListEmptyComponent={
            <EmptyState icon="users" title="No friends yet" subtitle="Search for friends by their @username to connect" />
          }
        />
      )}

      {tab === "requests" && (
        <FlatList
          data={requests}
          keyExtractor={r => r.id}
          contentContainerStyle={[styles.list, requests.length === 0 && { flex: 1 }]}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <View style={[styles.friendCard, { backgroundColor: colors.card }]}>
              <Avatar name={item.display_name} size={48} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.friendName, { color: colors.foreground }]}>{item.display_name}</Text>
                <Text style={[styles.friendUsername, { color: colors.mutedForeground }]}>@{item.username}</Text>
              </View>
              <TouchableOpacity style={[styles.acceptBtn, { backgroundColor: colors.success }]} onPress={() => acceptRequest(item.id)}>
                <Feather name="check" size={16} color="#fff" />
                <Text style={styles.acceptText}>Accept</Text>
              </TouchableOpacity>
            </View>
          )}
          ListEmptyComponent={<EmptyState icon="inbox" title="No pending requests" subtitle="Friend requests will appear here" />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 12 },
  headerTop: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 16 },
  title: { fontSize: 26, fontFamily: "Inter_700Bold" },
  searchBar: { flexDirection: "row", alignItems: "center", borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10, gap: 10, marginBottom: 12 },
  searchInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  tabs: { flexDirection: "row", borderRadius: 12, padding: 4 },
  tabBtn: { flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: "center" },
  tabText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  searchDropdown: { marginHorizontal: 16, borderRadius: 14, borderWidth: 1, marginBottom: 8, overflow: "hidden" },
  searchResult: { flexDirection: "row", alignItems: "center", padding: 14, gap: 12 },
  resultName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  resultUsername: { fontSize: 13, fontFamily: "Inter_400Regular" },
  addBtn: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  list: { padding: 16 },
  friendCard: { flexDirection: "row", alignItems: "center", borderRadius: 14, padding: 14, marginBottom: 10, gap: 12 },
  friendName: { fontSize: 16, fontFamily: "Inter_600SemiBold", marginBottom: 2 },
  friendUsername: { fontSize: 13, fontFamily: "Inter_400Regular" },
  appsRow: { flexDirection: "row", gap: 6, marginTop: 4 },
  appTag: { fontSize: 11, fontFamily: "Inter_400Regular" },
  acceptBtn: { flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  acceptText: { color: "#fff", fontSize: 13, fontFamily: "Inter_600SemiBold" },
});
