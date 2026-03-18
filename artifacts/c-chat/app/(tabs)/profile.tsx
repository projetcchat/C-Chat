import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Switch,
  ActivityIndicator,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { AvatarCircle } from "@/components/AvatarCircle";

const BASE = process.env.EXPO_PUBLIC_DOMAIN
  ? `https://${process.env.EXPO_PUBLIC_DOMAIN}`
  : "";

interface UserProfile {
  id: number;
  name: string;
  username: string;
  avatarColor: string;
  bio?: string | null;
  status: string;
  presenceMode: string;
  notificationsEnabled: boolean;
  ephemeralDefault: boolean;
}

async function fetchProfile(): Promise<UserProfile> {
  const res = await fetch(`${BASE}/api/chat/profile`);
  if (!res.ok) throw new Error("Failed");
  return res.json();
}

async function updateProfile(data: Partial<UserProfile>): Promise<UserProfile> {
  const res = await fetch(`${BASE}/api/chat/profile`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return res.json();
}

const PRESENCE_MODES = [
  { id: "online", label: "Online", icon: "radio-button-on", color: Colors.online },
  { id: "focus", label: "Focus", icon: "moon", color: Colors.orange },
  { id: "silent", label: "Silent", icon: "volume-mute", color: Colors.silent },
  { id: "offline", label: "Invisible", icon: "eye-off", color: Colors.offline },
];

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Partial<UserProfile>>({});
  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  const { data: profile, isLoading } = useQuery({
    queryKey: ["profile"],
    queryFn: fetchProfile,
  });

  useEffect(() => {
    if (profile) setForm(profile);
  }, [profile]);

  const updateMut = useMutation({
    mutationFn: updateProfile,
    onSuccess: (data) => {
      queryClient.setQueryData(["profile"], data);
      setEditing(false);
    },
  });

  if (isLoading || !profile) {
    return (
      <View style={[styles.container, { paddingTop: topPadding, alignItems: "center", justifyContent: "center" }]}>
        <ActivityIndicator color={Colors.accentBright} size="large" />
      </View>
    );
  }

  const currentMode = form.presenceMode || profile.presenceMode;

  return (
    <ScrollView
      style={[styles.container, { paddingTop: topPadding }]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profile</Text>
        <Pressable
          style={[styles.editBtn, editing && styles.editBtnActive]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            if (editing) {
              updateMut.mutate(form);
            } else {
              setEditing(true);
            }
          }}
        >
          {updateMut.isPending ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <Text style={[styles.editBtnText, editing && styles.editBtnTextActive]}>
              {editing ? "Save" : "Edit"}
            </Text>
          )}
        </Pressable>
      </View>

      {/* Avatar Section */}
      <View style={styles.avatarSection}>
        <AvatarCircle
          name={form.name || profile.name}
          avatarColor={profile.avatarColor}
          size={88}
          presenceStatus={currentMode === "focus" ? "focus" : currentMode === "silent" ? "silent" : currentMode === "online" ? "online" : "offline"}
          showPresence
        />
        {editing ? (
          <TextInput
            style={styles.nameInput}
            value={form.name || ""}
            onChangeText={(v) => setForm(f => ({ ...f, name: v }))}
            placeholder="Your name"
            placeholderTextColor={Colors.textTertiary}
          />
        ) : (
          <Text style={styles.profileName}>{profile.name}</Text>
        )}
        {editing ? (
          <TextInput
            style={styles.usernameInput}
            value={form.username || ""}
            onChangeText={(v) => setForm(f => ({ ...f, username: v }))}
            placeholder="@username"
            placeholderTextColor={Colors.textTertiary}
          />
        ) : (
          <Text style={styles.profileUsername}>@{profile.username}</Text>
        )}
      </View>

      {/* Bio */}
      <View style={styles.card}>
        <Text style={styles.cardLabel}>Bio</Text>
        {editing ? (
          <TextInput
            style={styles.bioInput}
            value={form.bio || ""}
            onChangeText={(v) => setForm(f => ({ ...f, bio: v }))}
            placeholder="Tell us about yourself..."
            placeholderTextColor={Colors.textTertiary}
            multiline
            numberOfLines={3}
          />
        ) : (
          <Text style={styles.bioText}>{profile.bio || "No bio yet. Tap Edit to add one."}</Text>
        )}
      </View>

      {/* Presence Mode */}
      <View style={styles.card}>
        <Text style={styles.cardLabel}>Presence Mode</Text>
        <View style={styles.presenceGrid}>
          {PRESENCE_MODES.map(mode => (
            <Pressable
              key={mode.id}
              style={[
                styles.presenceCard,
                currentMode === mode.id && { borderColor: mode.color, backgroundColor: mode.color + "15" },
              ]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setForm(f => ({ ...f, presenceMode: mode.id }));
                if (!editing) updateMut.mutate({ presenceMode: mode.id });
              }}
            >
              <Ionicons name={mode.icon as any} size={22} color={mode.color} />
              <Text style={[styles.presenceLabel, { color: currentMode === mode.id ? mode.color : Colors.textSecondary }]}>
                {mode.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Settings */}
      <View style={styles.card}>
        <Text style={styles.cardLabel}>Settings</Text>

        <View style={styles.settingRow}>
          <View style={styles.settingLeft}>
            <View style={[styles.settingIcon, { backgroundColor: Colors.cyanGlow }]}>
              <Ionicons name="notifications-outline" size={18} color={Colors.cyan} />
            </View>
            <View>
              <Text style={styles.settingTitle}>Notifications</Text>
              <Text style={styles.settingDesc}>Smart alerts for important messages</Text>
            </View>
          </View>
          <Switch
            value={form.notificationsEnabled ?? profile.notificationsEnabled}
            onValueChange={(v) => {
              setForm(f => ({ ...f, notificationsEnabled: v }));
              if (!editing) updateMut.mutate({ notificationsEnabled: v });
            }}
            trackColor={{ false: Colors.surfaceHigh, true: Colors.cyanGlow }}
            thumbColor={form.notificationsEnabled ? Colors.cyan : Colors.textTertiary}
          />
        </View>

        <View style={[styles.settingRow, { borderBottomWidth: 0 }]}>
          <View style={styles.settingLeft}>
            <View style={[styles.settingIcon, { backgroundColor: "rgba(245, 158, 11, 0.12)" }]}>
              <Ionicons name="timer-outline" size={18} color={Colors.orange} />
            </View>
            <View>
              <Text style={styles.settingTitle}>Ephemeral by Default</Text>
              <Text style={styles.settingDesc}>Messages auto-delete in all chats</Text>
            </View>
          </View>
          <Switch
            value={form.ephemeralDefault ?? profile.ephemeralDefault}
            onValueChange={(v) => {
              setForm(f => ({ ...f, ephemeralDefault: v }));
              if (!editing) updateMut.mutate({ ephemeralDefault: v });
            }}
            trackColor={{ false: Colors.surfaceHigh, true: "rgba(245, 158, 11, 0.3)" }}
            thumbColor={form.ephemeralDefault ? Colors.orange : Colors.textTertiary}
          />
        </View>
      </View>

      {/* Stats */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>127</Text>
          <Text style={styles.statLabel}>Messages</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>23</Text>
          <Text style={styles.statLabel}>Contacts</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>8</Text>
          <Text style={styles.statLabel}>AI Chats</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  scrollContent: { paddingBottom: 120 },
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
  editBtn: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: Colors.border,
  },
  editBtnActive: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  editBtnText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: Colors.textSecondary,
  },
  editBtnTextActive: { color: "#FFFFFF" },
  avatarSection: {
    alignItems: "center",
    paddingVertical: 24,
    gap: 8,
  },
  profileName: {
    fontFamily: "Inter_700Bold",
    fontSize: 24,
    color: Colors.textPrimary,
    letterSpacing: -0.3,
  },
  profileUsername: {
    fontFamily: "Inter_500Medium",
    fontSize: 15,
    color: Colors.textSecondary,
  },
  nameInput: {
    fontFamily: "Inter_700Bold",
    fontSize: 22,
    color: Colors.textPrimary,
    textAlign: "center",
    borderBottomWidth: 1,
    borderBottomColor: Colors.accentBright,
    paddingHorizontal: 12,
    paddingVertical: 4,
    minWidth: 200,
  },
  usernameInput: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: "center",
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingHorizontal: 12,
    paddingVertical: 4,
    minWidth: 150,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 16,
    gap: 12,
    borderWidth: 0.5,
    borderColor: Colors.border,
  },
  cardLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    color: Colors.textTertiary,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  bioText: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  bioInput: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: Colors.textPrimary,
    borderWidth: 0.5,
    borderColor: Colors.borderBright,
    borderRadius: 12,
    padding: 12,
    minHeight: 80,
    textAlignVertical: "top",
  },
  presenceGrid: {
    flexDirection: "row",
    gap: 8,
  },
  presenceCard: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: Colors.bgTertiary,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 6,
  },
  presenceLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 11,
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 6,
    borderBottomWidth: 0.5,
    borderBottomColor: Colors.border,
  },
  settingLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  settingTitle: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    color: Colors.textPrimary,
  },
  settingDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: Colors.textTertiary,
  },
  statsRow: {
    flexDirection: "row",
    paddingHorizontal: 16,
    gap: 10,
    marginBottom: 8,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    gap: 4,
    borderWidth: 0.5,
    borderColor: Colors.border,
  },
  statValue: {
    fontFamily: "Inter_700Bold",
    fontSize: 22,
    color: Colors.accentBright,
  },
  statLabel: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: Colors.textTertiary,
  },
});
