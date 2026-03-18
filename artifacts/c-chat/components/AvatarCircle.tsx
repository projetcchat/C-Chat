import React from "react";
import { View, Text, StyleSheet } from "react-native";
import Colors from "@/constants/colors";

interface AvatarCircleProps {
  name: string;
  avatarColor?: string;
  size?: number;
  presenceStatus?: string | null;
  showPresence?: boolean;
}

function getInitials(name: string): string {
  const parts = name.trim().split(" ");
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getPresenceColor(status?: string | null): string {
  switch (status) {
    case "online": return Colors.online;
    case "typing": return Colors.typing;
    case "focus": return Colors.focus;
    case "silent": return Colors.silent;
    default: return Colors.offline;
  }
}

export function AvatarCircle({
  name,
  avatarColor = Colors.accent,
  size = 48,
  presenceStatus,
  showPresence = false,
}: AvatarCircleProps) {
  const fontSize = size * 0.36;
  const dotSize = size * 0.28;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <View
        style={[
          styles.avatar,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: avatarColor,
          },
        ]}
      >
        <Text style={[styles.initials, { fontSize, fontFamily: "Inter_700Bold" }]}>
          {getInitials(name)}
        </Text>
      </View>
      {showPresence && (
        <View
          style={[
            styles.presenceDot,
            {
              width: dotSize,
              height: dotSize,
              borderRadius: dotSize / 2,
              backgroundColor: getPresenceColor(presenceStatus),
              bottom: 0,
              right: 0,
            },
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "relative",
  },
  avatar: {
    alignItems: "center",
    justifyContent: "center",
  },
  initials: {
    color: "#FFFFFF",
    letterSpacing: 0.5,
  },
  presenceDot: {
    position: "absolute",
    borderWidth: 2,
    borderColor: Colors.bg,
  },
});
