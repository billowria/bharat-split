import React, { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useColors } from "@/hooks/useColors";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";
import { UPI_APPS } from "@/types";

export default function OnboardingScreen() {
  const colors = useColors();
  const { user, refreshProfile } = useAuth();
  const [step, setStep] = useState(0);
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [usernameStatus, setUsernameStatus] = useState<"idle" | "checking" | "available" | "taken">("idle");
  const [upiId, setUpiId] = useState("");
  const [selectedApps, setSelectedApps] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  let timer: ReturnType<typeof setTimeout>;
  async function checkUsername(val: string) {
    setUsername(val.toLowerCase().replace(/[^a-z0-9_]/g, ""));
    clearTimeout(timer);
    if (val.length < 3) { setUsernameStatus("idle"); return; }
    setUsernameStatus("checking");
    timer = setTimeout(async () => {
      const { data } = await supabase.from("splitwise_profiles").select("id").eq("username", val).single();
      setUsernameStatus(data ? "taken" : "available");
    }, 400);
  }

  function toggleApp(id: string) {
    setSelectedApps(prev => prev.includes(id) ? prev.filter(a => a !== id) : [...prev, id]);
  }

  async function handleFinish() {
    if (!displayName.trim() || !username.trim()) { Alert.alert("Required", "Enter your name and username."); return; }
    if (usernameStatus !== "available") { Alert.alert("Username", "Choose an available username."); return; }
    setLoading(true);
    const { error } = await supabase.from("splitwise_profiles").upsert({
      id: user!.id,
      display_name: displayName.trim(),
      username: username.trim(),
      upi_id: upiId.trim() || null,
      upi_apps: selectedApps,
      trust_score: 50,
      preferred_language: "en",
    });
    if (error) { Alert.alert("Error", error.message); setLoading(false); return; }
    await refreshProfile();
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setLoading(false);
    router.replace("/");
  }

  const steps = ["Profile", "UPI Setup"];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {/* Progress */}
          <View style={styles.progressRow}>
            {steps.map((s, i) => (
              <View key={i} style={[styles.progressBar, { backgroundColor: i <= step ? colors.primary : colors.border, flex: 1, marginHorizontal: 3 }]} />
            ))}
          </View>
          <Text style={[styles.stepLabel, { color: colors.mutedForeground }]}>Step {step + 1} of {steps.length}</Text>

          {step === 0 && (
            <>
              <Text style={[styles.title, { color: colors.foreground }]}>Set up your profile</Text>
              <Text style={[styles.sub, { color: colors.mutedForeground }]}>Your friends will recognize you by this</Text>

              <Text style={[styles.label, { color: colors.mutedForeground }]}>Display Name</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border }]}
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="Your full name"
                placeholderTextColor={colors.placeholder}
                autoFocus
              />

              <Text style={[styles.label, { color: colors.mutedForeground }]}>Username</Text>
              <View style={{ position: "relative" }}>
                <View style={[styles.usernameRow, { backgroundColor: colors.card, borderColor: usernameStatus === "available" ? colors.success : usernameStatus === "taken" ? colors.destructive : colors.border }]}>
                  <Text style={[styles.atSign, { color: colors.mutedForeground }]}>@</Text>
                  <TextInput
                    style={[styles.usernameInput, { color: colors.foreground }]}
                    value={username}
                    onChangeText={checkUsername}
                    placeholder="yourusername"
                    placeholderTextColor={colors.placeholder}
                    autoCapitalize="none"
                    autoCorrect={false}
                    maxLength={20}
                  />
                  {usernameStatus === "available" && <Feather name="check-circle" size={18} color={colors.success} />}
                  {usernameStatus === "taken" && <Feather name="x-circle" size={18} color={colors.destructive} />}
                  {usernameStatus === "checking" && <Feather name="loader" size={18} color={colors.mutedForeground} />}
                </View>
              </View>
              <Text style={[styles.hint, { color: usernameStatus === "available" ? colors.success : usernameStatus === "taken" ? colors.destructive : colors.placeholder }]}>
                {usernameStatus === "available" ? "✓ Username available" : usernameStatus === "taken" ? "✗ Username taken" : "3-20 chars, lowercase letters, numbers, underscores"}
              </Text>
            </>
          )}

          {step === 1 && (
            <>
              <Text style={[styles.title, { color: colors.foreground }]}>Payment Setup</Text>
              <Text style={[styles.sub, { color: colors.mutedForeground }]}>Help friends pay you back easily</Text>

              <Text style={[styles.label, { color: colors.mutedForeground }]}>Your UPI ID</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border }]}
                value={upiId}
                onChangeText={setUpiId}
                placeholder="yourname@okicici"
                placeholderTextColor={colors.placeholder}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
              />

              <Text style={[styles.label, { color: colors.mutedForeground }]}>UPI Apps you use</Text>
              <View style={styles.appsGrid}>
                {UPI_APPS.map(app => {
                  const selected = selectedApps.includes(app.id);
                  return (
                    <TouchableOpacity
                      key={app.id}
                      style={[styles.appChip, { backgroundColor: selected ? `${app.color}22` : colors.card, borderColor: selected ? app.color : colors.border }]}
                      onPress={() => toggleApp(app.id)}
                    >
                      <Text style={[styles.appChipText, { color: selected ? app.color : colors.mutedForeground }]}>{app.label}</Text>
                      {selected && <Feather name="check" size={14} color={app.color} />}
                    </TouchableOpacity>
                  );
                })}
              </View>
              <Text style={[styles.skip, { color: colors.placeholder }]}>You can update this later in Settings</Text>
            </>
          )}

          <View style={styles.footer}>
            {step < steps.length - 1 ? (
              <TouchableOpacity
                style={[styles.nextBtn, { backgroundColor: colors.primary }]}
                onPress={() => setStep(s => s + 1)}
                activeOpacity={0.85}
              >
                <Text style={styles.nextBtnText}>Continue</Text>
                <Feather name="arrow-right" size={18} color="#fff" />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.nextBtn, { backgroundColor: loading ? colors.elevated : colors.success }]}
                onPress={handleFinish}
                disabled={loading}
                activeOpacity={0.85}
              >
                <Text style={styles.nextBtnText}>{loading ? "Setting up..." : "Let's Go!"}</Text>
              </TouchableOpacity>
            )}
            {step > 0 && (
              <TouchableOpacity style={styles.backBtn} onPress={() => setStep(s => s - 1)}>
                <Text style={[styles.backBtnText, { color: colors.mutedForeground }]}>← Back</Text>
              </TouchableOpacity>
            )}
          </View>
          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 24, paddingTop: Platform.OS === "web" ? 80 : 60, paddingBottom: 40 },
  progressRow: { flexDirection: "row", marginBottom: 8 },
  progressBar: { height: 4, borderRadius: 2 },
  stepLabel: { fontSize: 12, fontFamily: "Inter_500Medium", marginBottom: 32 },
  title: { fontSize: 26, fontFamily: "Inter_700Bold", marginBottom: 8 },
  sub: { fontSize: 15, fontFamily: "Inter_400Regular", marginBottom: 32 },
  label: { fontSize: 12, fontFamily: "Inter_600SemiBold", letterSpacing: 0.5, textTransform: "uppercase", marginBottom: 10 },
  input: { borderRadius: 14, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 14, fontSize: 15, fontFamily: "Inter_400Regular", marginBottom: 20 },
  usernameRow: { flexDirection: "row", alignItems: "center", borderRadius: 14, borderWidth: 1, paddingHorizontal: 16, marginBottom: 8 },
  atSign: { fontSize: 16, fontFamily: "Inter_600SemiBold", marginRight: 4, paddingVertical: 14 },
  usernameInput: { flex: 1, fontSize: 16, fontFamily: "Inter_400Regular", paddingVertical: 14 },
  hint: { fontSize: 12, fontFamily: "Inter_400Regular", marginBottom: 20 },
  appsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 12 },
  appChip: { flexDirection: "row", alignItems: "center", borderRadius: 10, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10, gap: 6 },
  appChipText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  skip: { fontSize: 12, fontFamily: "Inter_400Regular", marginBottom: 32 },
  footer: { gap: 12, marginTop: 32 },
  nextBtn: { flexDirection: "row", borderRadius: 14, paddingVertical: 16, alignItems: "center", justifyContent: "center", gap: 8 },
  nextBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_700Bold" },
  backBtn: { alignItems: "center", paddingVertical: 8 },
  backBtnText: { fontSize: 14, fontFamily: "Inter_500Medium" },
});
