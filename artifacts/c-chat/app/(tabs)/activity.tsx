import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { Platform } from "react-native";
import Colors from "@/constants/colors";

const ACTIVITY_DATA = [
  {
    id: 1,
    type: "mention",
    from: "Alex",
    message: "mentioned you in Dev Team",
    preview: "@you check this PR",
    time: "2m",
    avatarColor: "#7C3AED",
    unread: true,
  },
  {
    id: 2,
    type: "reply",
    from: "Sarah",
    message: "replied to your message",
    preview: "Absolutely! Let's sync tomorrow",
    time: "15m",
    avatarColor: "#06B6D4",
    unread: true,
  },
  {
    id: 3,
    type: "reaction",
    from: "Marcus",
    message: "reacted to your message",
    preview: "Love this idea!",
    time: "1h",
    avatarColor: "#8B5CF6",
    unread: false,
  },
  {
    id: 4,
    type: "message",
    from: "Jordan",
    message: "sent you a message",
    preview: "Hey, are you free for a call?",
    time: "2h",
    avatarColor: "#14B8A6",
    unread: false,
  },
  {
    id: 5,
    type: "important",
    from: "System",
    message: "marked as important",
    preview: "Project deadline reminder",
    time: "3h",
    avatarColor: "#F59E0B",
    unread: false,
  },
];

function getIcon(type: string) {
  switch (type) {
    case "mention": return { icon: "at", color: Colors.accentBright, lib: "ionicons" };
    case "reply": return { icon: "arrow-undo", color: Colors.cyan, lib: "ionicons" };
    case "reaction": return { icon: "heart", color: Colors.pink, lib: "ionicons" };
    case "important": return { icon: "star", color: Colors.orange, lib: "ionicons" };
    default: return { icon: "chatbubble", color: Colors.violet, lib: "ionicons" };
  }
}

function getInitials(name: string) {
  return name.substring(0, 2).toUpperCase();
}

export default function ActivityScreen() {
  const insets = useSafeAreaInsets();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.container, { paddingTop: topPadding }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Activity</Text>
        <Pressable style={styles.clearBtn}>
          <Text style={styles.clearText}>Clear all</Text>
        </Pressable>
      </View>

      {/* Filters */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filters} contentContainerStyle={styles.filtersContent}>
        {["All", "Mentions", "Replies", "Reactions", "Important"].map((f, i) => (
          <Pressable key={f} style={[styles.filterChip, i === 0 && styles.filterChipActive]}>
            <Text style={[styles.filterText, i === 0 && styles.filterTextActive]}>{f}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {ACTIVITY_DATA.map(item => {
          const iconInfo = getIcon(item.type);
          return (
            <Pressable
              key={item.id}
              style={[styles.activityItem, item.unread && styles.activityItemUnread]}
            >
              <View style={[styles.avatar, { backgroundColor: item.avatarColor }]}>
                <Text style={styles.avatarText}>{getInitials(item.from)}</Text>
              </View>
              <View style={styles.activityContent}>
                <View style={styles.activityTop}>
                  <Text style={styles.activityFrom}>{item.from}</Text>
                  <View style={[styles.typeIcon, { backgroundColor: iconInfo.color + "22" }]}>
                    <Ionicons name={iconInfo.icon as any} size={11} color={iconInfo.color} />
                  </View>
                  <Text style={styles.activityTime}>{item.time}</Text>
                </View>
                <Text style={styles.activityMsg}>{item.message}</Text>
                <Text style={styles.activityPreview} numberOfLines={1}>{item.preview}</Text>
              </View>
              {item.unread && <View style={styles.unreadDot} />}
            </Pressable>
          );
        })}

        <View style={styles.noMoreSection}>
          <View style={styles.noMoreLine} />
          <Text style={styles.noMoreText}>All caught up</Text>
          <View style={styles.noMoreLine} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  headerTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 24,
    color: Colors.textPrimary,
    letterSpacing: -0.5,
  },
  clearBtn: {
    padding: 6,
  },
  clearText: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    color: Colors.accentBright,
  },
  filters: {
    maxHeight: 44,
    marginBottom: 8,
  },
  filtersContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    borderWidth: 0.5,
    borderColor: Colors.border,
  },
  filterChipActive: {
    backgroundColor: Colors.accentGlow,
    borderColor: Colors.accentBright,
  },
  filterText: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    color: Colors.textSecondary,
  },
  filterTextActive: {
    color: Colors.accentBright,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  activityItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: Colors.border,
  },
  activityItemUnread: {
    backgroundColor: "rgba(124, 58, 237, 0.05)",
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontFamily: "Inter_700Bold",
    fontSize: 15,
    color: "#FFFFFF",
  },
  activityContent: {
    flex: 1,
    gap: 3,
  },
  activityTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  activityFrom: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: Colors.textPrimary,
  },
  typeIcon: {
    padding: 4,
    borderRadius: 6,
  },
  activityTime: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: Colors.textTertiary,
    marginLeft: "auto" as any,
  },
  activityMsg: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: Colors.textSecondary,
  },
  activityPreview: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: Colors.textTertiary,
    fontStyle: "italic",
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.accentBright,
  },
  noMoreSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 24,
    paddingVertical: 24,
  },
  noMoreLine: {
    flex: 1,
    height: 0.5,
    backgroundColor: Colors.border,
  },
  noMoreText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: Colors.textMuted,
  },
});
