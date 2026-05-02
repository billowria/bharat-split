import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";

interface AvatarProps {
  name?: string;
  uri?: string;
  size?: number;
  color?: string;
}

function getInitials(name: string): string {
  return name.split(" ").map(p => p[0]).slice(0, 2).join("").toUpperCase();
}

function stringToColor(str: string): string {
  const colors = ["#6366F1", "#8B5CF6", "#EC4899", "#F43F5E", "#F59E0B", "#10B981", "#06B6D4"];
  let hash = 0;
  for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
  return colors[Math.abs(hash) % colors.length];
}

export function Avatar({ name = "?", uri, size = 40, color }: AvatarProps) {
  const colors = useColors();
  const bgColor = color || stringToColor(name);
  const fontSize = size * 0.36;

  return (
    <View style={[styles.container, { width: size, height: size, borderRadius: size / 2, backgroundColor: bgColor }]}>
      {uri ? (
        <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2 }} />
      ) : (
        <Text style={[styles.initials, { fontSize }]}>{getInitials(name)}</Text>
      )}
    </View>
  );
}

export function AvatarStack({ names, uris, size = 32, max = 4 }: { names: string[]; uris?: string[]; size?: number; max?: number }) {
  const colors = useColors();
  const shown = names.slice(0, max);
  const overflow = names.length - max;
  const overlap = size * 0.3;

  return (
    <View style={{ flexDirection: "row", alignItems: "center" }}>
      {shown.map((name, i) => (
        <View key={i} style={{ marginLeft: i === 0 ? 0 : -overlap, zIndex: shown.length - i }}>
          <Avatar name={name} uri={uris?.[i]} size={size} />
        </View>
      ))}
      {overflow > 0 && (
        <View style={[styles.overflow, { width: size, height: size, borderRadius: size / 2, marginLeft: -overlap, backgroundColor: colors.elevated }]}>
          <Text style={[styles.overflowText, { fontSize: size * 0.28, color: colors.mutedForeground }]}>+{overflow}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", justifyContent: "center" },
  initials: { color: "#fff", fontFamily: "Inter_600SemiBold" },
  overflow: { alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: "rgba(255,255,255,0.1)" },
  overflowText: { fontFamily: "Inter_600SemiBold" },
});
