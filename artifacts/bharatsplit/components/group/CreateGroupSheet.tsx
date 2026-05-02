import React, { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";
import { Sheet } from "@/components/ui/Sheet";
import { GroupType, COVER_COLORS, GROUP_TEMPLATES } from "@/types";
import { useGroups } from "@/context/GroupsContext";
import { supabase } from "@/lib/supabase";

interface Props {
  visible: boolean;
  onClose: () => void;
  onCreated: (groupId: string) => void;
}

const GROUP_TYPES: { id: GroupType; label: string; emoji: string }[] = [
  { id: "trip", label: "Trip", emoji: "🏔️" },
  { id: "flat", label: "Flat/PG", emoji: "🏠" },
  { id: "office", label: "Office", emoji: "🏢" },
  { id: "event", label: "Event", emoji: "🎉" },
  { id: "other", label: "Other", emoji: "📋" },
];

const EMOJIS = ["🏔️","🏠","🏢","🎉","📋","🌊","🎸","🍕","✈️","🚗","💼","🎮","🏋️","🛒","🎓","💡","🎯","🌴","❄️","🔥","🌸","🎪","🏄","🎺","🍺","🎂","🏕️","🎭","🎼","🎁","🐾","🦁","🐬","🌿","🎋","🌈","🎨","📸","🚀","🌟"];

export function CreateGroupSheet({ visible, onClose, onCreated }: Props) {
  const colors = useColors();
  const { createGroup } = useGroups();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("🏔️");
  const [type, setType] = useState<GroupType>("trip");
  const [coverColor, setCoverColor] = useState(COVER_COLORS[0]);
  const [budget, setBudget] = useState("");
  const [hasBudget, setHasBudget] = useState(false);
  const [searchUser, setSearchUser] = useState("");
  const [addedMembers, setAddedMembers] = useState<{ id: string; name: string }[]>([]);
  const [searchResults, setSearchResults] = useState<{ id: string; display_name: string; username: string }[]>([]);
  const [loading, setLoading] = useState(false);

  async function searchUsers(q: string) {
    setSearchUser(q);
    if (q.length < 2) { setSearchResults([]); return; }
    const { data } = await supabase.from("splitwise_profiles").select("id, display_name, username").ilike("username", `%${q}%`).limit(5);
    setSearchResults((data || []) as { id: string; display_name: string; username: string }[]);
  }

  function addMember(m: { id: string; display_name: string }) {
    if (!addedMembers.find(a => a.id === m.id)) {
      setAddedMembers(prev => [...prev, { id: m.id, name: m.display_name }]);
    }
    setSearchUser(""); setSearchResults([]);
  }

  async function handleCreate() {
    if (!name.trim()) { Alert.alert("Name required", "Please enter a group name."); return; }
    setLoading(true);
    const group = await createGroup({
      name: name.trim(), emoji, type,
      cover_color: coverColor,
      budget: hasBudget && budget ? parseFloat(budget) : undefined,
      members: addedMembers.map(m => m.id),
    });
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setLoading(false);
    if (group) { reset(); onCreated(group.id); onClose(); }
  }

  function reset() {
    setStep(0); setName(""); setEmoji("🏔️"); setType("trip");
    setCoverColor(COVER_COLORS[0]); setBudget(""); setHasBudget(false);
    setAddedMembers([]); setSearchUser(""); setSearchResults([]);
  }

  const steps = ["Name", "Type", "Members", "Budget"];

  return (
    <Sheet visible={visible} onClose={() => { reset(); onClose(); }}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => step > 0 ? setStep(s => s - 1) : (reset(), onClose())}>
          <Feather name={step === 0 ? "x" : "arrow-left"} size={22} color={colors.mutedForeground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>{steps[step]}</Text>
        <View style={styles.stepDots}>
          {steps.map((_, i) => <View key={i} style={[styles.dot, { backgroundColor: i === step ? colors.primary : colors.border }]} />)}
        </View>
      </View>

      <ScrollView style={styles.body} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {step === 0 && (
          <>
            <Text style={[styles.label, { color: colors.mutedForeground }]}>Emoji</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20 }}>
              {EMOJIS.map(e => (
                <TouchableOpacity key={e} style={[styles.emojiChip, { backgroundColor: emoji === e ? colors.primary : colors.card }]} onPress={() => setEmoji(e)}>
                  <Text style={{ fontSize: 22 }}>{e}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <Text style={[styles.label, { color: colors.mutedForeground }]}>Group Name</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border }]}
              value={name} onChangeText={setName}
              placeholder="e.g. Goa Trip 2025"
              placeholderTextColor={colors.placeholder}
              autoFocus
            />
            <Text style={[styles.label, { color: colors.mutedForeground }]}>Cover Color</Text>
            <View style={styles.colorsRow}>
              {COVER_COLORS.map(c => (
                <TouchableOpacity key={c} style={[styles.colorDot, { backgroundColor: c, borderWidth: coverColor === c ? 3 : 0, borderColor: "#fff" }]} onPress={() => setCoverColor(c)} />
              ))}
            </View>
          </>
        )}

        {step === 1 && (
          <View style={styles.typeGrid}>
            {GROUP_TYPES.map(t => (
              <TouchableOpacity
                key={t.id}
                style={[styles.typeCard, { backgroundColor: type === t.id ? colors.primary : colors.card, borderColor: type === t.id ? colors.primary : colors.border }]}
                onPress={() => setType(t.id)}
              >
                <Text style={{ fontSize: 32, marginBottom: 8 }}>{t.emoji}</Text>
                <Text style={[styles.typeLabel, { color: type === t.id ? "#fff" : colors.foreground }]}>{t.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {step === 2 && (
          <>
            <TextInput
              style={[styles.input, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border }]}
              value={searchUser} onChangeText={searchUsers}
              placeholder="Search by @username"
              placeholderTextColor={colors.placeholder}
            />
            {searchResults.map(r => (
              <TouchableOpacity key={r.id} style={[styles.memberRow, { backgroundColor: colors.card }]} onPress={() => addMember(r)}>
                <Text style={[styles.memberName, { color: colors.foreground }]}>{r.display_name}</Text>
                <Text style={[styles.memberUsername, { color: colors.mutedForeground }]}>@{r.username}</Text>
              </TouchableOpacity>
            ))}
            {addedMembers.map(m => (
              <View key={m.id} style={[styles.memberRow, { backgroundColor: colors.card }]}>
                <Text style={[styles.memberName, { color: colors.foreground }]}>{m.name}</Text>
                <TouchableOpacity onPress={() => setAddedMembers(prev => prev.filter(a => a.id !== m.id))}>
                  <Feather name="x" size={16} color={colors.destructive} />
                </TouchableOpacity>
              </View>
            ))}
          </>
        )}

        {step === 3 && (
          <>
            <TouchableOpacity style={[styles.toggleRow, { backgroundColor: colors.card }]} onPress={() => setHasBudget(b => !b)}>
              <Text style={[styles.toggleLabel, { color: colors.foreground }]}>Set a budget</Text>
              <View style={[styles.toggle, { backgroundColor: hasBudget ? colors.primary : colors.border }]}>
                <View style={[styles.toggleThumb, { left: hasBudget ? 22 : 2 }]} />
              </View>
            </TouchableOpacity>
            {hasBudget && (
              <TextInput
                style={[styles.input, { backgroundColor: colors.card, color: colors.foreground, borderColor: colors.border, marginTop: 12 }]}
                value={budget} onChangeText={setBudget}
                placeholder="₹ Total budget"
                placeholderTextColor={colors.placeholder}
                keyboardType="decimal-pad"
              />
            )}
          </>
        )}

        <View style={styles.footer}>
          {step < steps.length - 1 ? (
            <TouchableOpacity style={[styles.nextBtn, { backgroundColor: colors.primary }]} onPress={() => setStep(s => s + 1)} activeOpacity={0.85}>
              <Text style={styles.nextBtnText}>Next</Text>
              <Feather name="arrow-right" size={18} color="#fff" />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={[styles.nextBtn, { backgroundColor: loading ? colors.elevated : colors.success }]} onPress={handleCreate} disabled={loading} activeOpacity={0.85}>
              <Text style={styles.nextBtnText}>{loading ? "Creating..." : "Create Group"}</Text>
            </TouchableOpacity>
          )}
        </View>
        <View style={{ height: 40 }} />
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1 },
  headerTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  stepDots: { flexDirection: "row", gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  body: { paddingHorizontal: 20, paddingTop: 20 },
  label: { fontSize: 12, fontFamily: "Inter_600SemiBold", letterSpacing: 0.5, textTransform: "uppercase", marginBottom: 10 },
  input: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 14, fontSize: 15, fontFamily: "Inter_400Regular", marginBottom: 14 },
  emojiChip: { width: 48, height: 48, borderRadius: 12, alignItems: "center", justifyContent: "center", marginRight: 8 },
  colorsRow: { flexDirection: "row", gap: 12, marginBottom: 20, flexWrap: "wrap" },
  colorDot: { width: 36, height: 36, borderRadius: 18 },
  typeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12, paddingBottom: 20 },
  typeCard: { width: "47%", borderRadius: 16, borderWidth: 1, alignItems: "center", paddingVertical: 24 },
  typeLabel: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  memberRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderRadius: 12, padding: 14, marginBottom: 8 },
  memberName: { fontSize: 15, fontFamily: "Inter_500Medium" },
  memberUsername: { fontSize: 13, fontFamily: "Inter_400Regular" },
  toggleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderRadius: 12, padding: 16 },
  toggleLabel: { fontSize: 15, fontFamily: "Inter_500Medium" },
  toggle: { width: 46, height: 26, borderRadius: 13 },
  toggleThumb: { position: "absolute", top: 3, width: 20, height: 20, borderRadius: 10, backgroundColor: "#fff" },
  footer: { marginTop: 24 },
  nextBtn: { flexDirection: "row", borderRadius: 14, paddingVertical: 16, alignItems: "center", justifyContent: "center", gap: 8 },
  nextBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_700Bold" },
});
