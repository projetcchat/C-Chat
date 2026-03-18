import React, { useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Animated,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { AvatarCircle } from "./AvatarCircle";

interface ConversationItemProps {
  id: number;
  name: string;
  avatarColor: string;
  lastMessage?: string | null;
  lastMessageAt?: string | null;
  unreadCount: number;
  isEphemeral: boolean;
  isGroup: boolean;
  presenceStatus?: string | null;
  onPress: () => void;
  onLongPress?: () => void;
}

function formatTime(dateStr?: string | null): string {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffHours = diffMs / (1000 * 60 * 60);
  const diffDays = diffMs / (1000 * 60 * 60 * 24);

  if (diffHours < 1) {
    const mins = Math.floor(diffMs / (1000 * 60));
    return mins < 1 ? "now" : `${mins}m`;
  }
  if (diffHours < 24) {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  if (diffDays < 7) {
    return date.toLocaleDateString([], { weekday: "short" });
  }
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
}

export function ConversationItem({
  name,
  avatarColor,
  lastMessage,
  lastMessageAt,
  unreadCount,
  isEphemeral,
  isGroup,
  presenceStatus,
  onPress,
  onLongPress,
}: ConversationItemProps) {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scale, {
      toValue: 0.97,
      useNativeDriver: true,
      tension: 300,
      friction: 20,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      tension: 300,
      friction: 20,
    }).start();
  };

  const handleLongPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onLongPress?.();
  };

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        onPress={onPress}
        onLongPress={handleLongPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={({ pressed }) => [
          styles.container,
          pressed && { backgroundColor: Colors.surfaceHigh },
        ]}
      >
        <AvatarCircle
          name={name}
          avatarColor={avatarColor}
          size={52}
          presenceStatus={presenceStatus}
          showPresence
        />

        <View style={styles.content}>
          <View style={styles.topRow}>
            <View style={styles.nameRow}>
              <Text style={styles.name} numberOfLines={1}>
                {name}
              </Text>
              {isGroup && (
                <View style={styles.groupBadge}>
                  <Ionicons name="people" size={10} color={Colors.accentBright} />
                </View>
              )}
              {isEphemeral && (
                <View style={styles.ephemeralBadge}>
                  <Ionicons name="timer-outline" size={10} color={Colors.cyan} />
                </View>
              )}
            </View>
            <Text style={styles.time}>{formatTime(lastMessageAt)}</Text>
          </View>

          <View style={styles.bottomRow}>
            <Text style={[styles.lastMsg, unreadCount > 0 && styles.lastMsgUnread]} numberOfLines={1}>
              {lastMessage || "Start a conversation..."}
            </Text>
            {unreadCount > 0 && (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadText}>
                  {unreadCount > 99 ? "99+" : unreadCount}
                </Text>
              </View>
            )}
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  content: {
    flex: 1,
    gap: 4,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flex: 1,
  },
  name: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: Colors.textPrimary,
    flex: 1,
  },
  time: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: Colors.textTertiary,
    marginLeft: 8,
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  lastMsg: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: Colors.textSecondary,
    flex: 1,
  },
  lastMsgUnread: {
    fontFamily: "Inter_500Medium",
    color: Colors.textPrimary,
  },
  groupBadge: {
    backgroundColor: Colors.accentGlow,
    borderRadius: 4,
    padding: 3,
  },
  ephemeralBadge: {
    backgroundColor: Colors.cyanGlow,
    borderRadius: 4,
    padding: 3,
  },
  unreadBadge: {
    backgroundColor: Colors.accent,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 5,
    marginLeft: 8,
  },
  unreadText: {
    fontFamily: "Inter_700Bold",
    fontSize: 11,
    color: "#FFFFFF",
  },
});
