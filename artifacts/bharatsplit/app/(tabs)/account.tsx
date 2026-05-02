import React, { useState } from "react";
import { Alert, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { Avatar } from "@/components/ui/Avatar";
import { UPI_APPS } from "@/types";

export default function AccountScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { profile, user, signOut, updateProfile } = useAuth();
  const [editing, setEditing] = useState(false);
  const [upiId, setUpiId] = useState(profile?.upi_id || "");
  const [selectedApps, setSelectedApps] = useState<string[]>(profile?.upi_apps || []);
  const [saving, setSaving] = useState(false);

  const topPad = Platform.OS === "web" ? 80 : insets.top;

  function toggleApp(id: string) {
    setSelectedApps(prev => prev.includes(id) ? prev.filter(a => a !== id) : [...prev, id]);
  }

  async function handleSave() {
    setSaving(true);
    await updateProfile({ upi_id: upiId.trim() || undefined, upi_apps: selectedApps });
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setSaving(false);
    setEditing(false);
  }

  async function handleSignOut() {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign Out", style: "destructive", onPress: signOut },
    ]);
  }

  function getTrustBadge(): { label: string; color: string } {
    const score = profile?.trust_score || 0;
    if (score >= 90) return { label: "Trusted", color: colors.success };
    if (score >= 70) return { label: "Reliable", color: colors.primary };
    if (score >= 50) return { label: "Good", color: "#06B6D4" };
    return { label: "New", color: colors.mutedForeground };
  }

  const trustBadge = getTrustBadge();

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingTop: topPad + 16, paddingBottom: (Platform.OS === "web" ? 34 : insets.bottom) + 100 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Profile Header */}
      <View style={[styles.profileCard, { backgroundColor: colors.card }]}>
        <Avatar name={profile?.display_name || "?"} uri={profile?.avatar_url} size={72} />
        <View style={styles.profileInfo}>
          <Text style={[styles.displayName, { color: colors.foreground }]}>{profile?.display_name || "Set up profile"}</Text>
          <Text style={[styles.username, { color: colors.mutedForeground }]}>@{profile?.username || "username"}</Text>
          <View style={[styles.trustBadge, { backgroundColor: `${trustBadge.color}22` }]}>
            <Text style={[styles.trustText, { color: trustBadge.color }]}>{trustBadge.label}</Text>
          </View>
        </View>
      </View>

      {/* Payment Settings */}
      <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>Payment Settings</Text>
      <View style={[styles.section, { backgroundColor: colors.card }]}>
        <View style={styles.settingRow}>
          <View style={styles.settingLabel}>
            <Feather name="credit-card" size={18} color={colors.primary} />
            <Text style={[styles.settingText, { color: colors.foreground }]}>UPI ID</Text>
          </View>
          {editing ? (
            <TextInput
              style={[styles.inlineInput, { color: colors.foreground, borderColor: colors.border }]}
              value={upiId}
              onChangeText={setUpiId}
              placeholder="yourname@bank"
              placeholderTextColor={colors.placeholder}
              autoCapitalize="none"
            />
          ) : (
            <Text style={[styles.settingValue, { color: colors.mutedForeground }]}>{profile?.upi_id || "Not set"}</Text>
          )}
        </View>

        <View style={[styles.separator, { backgroundColor: colors.border }]} />

        <View style={styles.settingCol}>
          <View style={styles.settingLabel}>
            <Feather name="smartphone" size={18} color={colors.primary} />
            <Text style={[styles.settingText, { color: colors.foreground }]}>UPI Apps</Text>
          </View>
          <View style={styles.appsRow}>
            {UPI_APPS.map(app => {
              const active = selectedApps.includes(app.id);
              return (
                <TouchableOpacity
                  key={app.id}
                  onPress={() => editing && toggleApp(app.id)}
                  style={[styles.appPill, { backgroundColor: active ? `${app.color}22` : colors.elevated, borderColor: active ? app.color : "transparent" }]}
                  disabled={!editing}
                >
                  <Text style={[styles.appPillText, { color: active ? app.color : colors.mutedForeground }]}>{app.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <TouchableOpacity
          style={[styles.editBtn, { backgroundColor: editing ? (saving ? colors.elevated : colors.success) : colors.primary }]}
          onPress={editing ? handleSave : () => setEditing(true)}
          disabled={saving}
          activeOpacity={0.85}
        >
          <Feather name={editing ? "check" : "edit-2"} size={16} color="#fff" />
          <Text style={styles.editBtnText}>{editing ? (saving ? "Saving..." : "Save Changes") : "Edit Payment Info"}</Text>
        </TouchableOpacity>
      </View>

      {/* Account Info */}
      <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>Account</Text>
      <View style={[styles.section, { backgroundColor: colors.card }]}>
        <View style={styles.settingRow}>
          <View style={styles.settingLabel}>
            <Feather name="mail" size={18} color={colors.primary} />
            <Text style={[styles.settingText, { color: colors.foreground }]}>Email</Text>
          </View>
          <Text style={[styles.settingValue, { color: colors.mutedForeground }]} numberOfLines={1}>{user?.email || user?.phone || "—"}</Text>
        </View>
        <View style={[styles.separator, { backgroundColor: colors.border }]} />
        <View style={styles.settingRow}>
          <View style={styles.settingLabel}>
            <Feather name="star" size={18} color={colors.warning} />
            <Text style={[styles.settingText, { color: colors.foreground }]}>Trust Score</Text>
          </View>
          <Text style={[styles.settingValue, { color: trustBadge.color }]}>{trustBadge.label}</Text>
        </View>
      </View>

      {/* Sign Out */}
      <TouchableOpacity style={[styles.signOutBtn, { backgroundColor: colors.card, borderColor: colors.destructive }]} onPress={handleSignOut} activeOpacity={0.85}>
        <Feather name="log-out" size={18} color={colors.destructive} />
        <Text style={[styles.signOutText, { color: colors.destructive }]}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  profileCard: { flexDirection: "row", alignItems: "center", marginHorizontal: 16, marginBottom: 24, borderRadius: 18, padding: 20, gap: 16 },
  profileInfo: { flex: 1, gap: 4 },
  displayName: { fontSize: 20, fontFamily: "Inter_700Bold" },
  username: { fontSize: 14, fontFamily: "Inter_400Regular" },
  trustBadge: { alignSelf: "flex-start", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, marginTop: 4 },
  trustText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  sectionTitle: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8, textTransform: "uppercase", marginHorizontal: 20, marginBottom: 8 },
  section: { marginHorizontal: 16, marginBottom: 24, borderRadius: 16, overflow: "hidden" },
  settingRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14 },
  settingCol: { paddingHorizontal: 16, paddingVertical: 14 },
  settingLabel: { flexDirection: "row", alignItems: "center", gap: 10 },
  settingText: { fontSize: 15, fontFamily: "Inter_500Medium" },
  settingValue: { fontSize: 14, fontFamily: "Inter_400Regular", maxWidth: 160 },
  separator: { height: 1, marginHorizontal: 16 },
  inlineInput: { borderRadius: 8, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 6, fontSize: 14, fontFamily: "Inter_400Regular", width: 160 },
  appsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  appPill: { borderRadius: 8, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 7 },
  appPillText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  editBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, margin: 14, borderRadius: 12, paddingVertical: 12 },
  editBtnText: { color: "#fff", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  signOutBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, marginHorizontal: 16, borderRadius: 14, borderWidth: 1, paddingVertical: 14 },
  signOutText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
