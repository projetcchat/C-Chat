import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  TextInput,
  Alert,
  RefreshControl,
  Modal,
  Switch,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

import Colors from "@/constants/colors";
import { ConversationItem } from "@/components/ConversationItem";
import { CChatLogo } from "@/components/CChatLogo";

interface Conversation {
  id: number;
  name: string;
  avatarColor: string;
  lastMessage?: string | null;
  lastMessageAt?: string | null;
  unreadCount: number;
  isEphemeral: boolean;
  isGroup: boolean;
  presenceStatus?: string | null;
  createdAt: string;
}

const BASE = process.env.EXPO_PUBLIC_DOMAIN
  ? `https://${process.env.EXPO_PUBLIC_DOMAIN}`
  : "";

async function fetchConversations(): Promise<Conversation[]> {
  const res = await fetch(`${BASE}/api/chat/conversations`);
  if (!res.ok) throw new Error("Failed to fetch");
  return res.json();
}

async function createConversation(data: {
  name: string;
  isEphemeral: boolean;
  isGroup: boolean;
}): Promise<Conversation> {
  const res = await fetch(`${BASE}/api/chat/conversations`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to create");
  return res.json();
}

async function deleteConversation(id: number): Promise<void> {
  await fetch(`${BASE}/api/chat/conversations/${id}`, { method: "DELETE" });
}

export default function ChatsScreen() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEphemeral, setNewEphemeral] = useState(false);
  const [newGroup, setNewGroup] = useState(false);

  const { data: conversations = [], isLoading, refetch } = useQuery({
    queryKey: ["conversations"],
    queryFn: fetchConversations,
    refetchInterval: 5000,
  });

  const createMut = useMutation({
    mutationFn: createConversation,
    onSuccess: (conv) => {
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
      setShowNew(false);
      setNewName("");
      setNewEphemeral(false);
      setNewGroup(false);
      router.push({ pathname: "/chat/[id]", params: { id: conv.id } });
    },
  });

  const deleteMut = useMutation({
    mutationFn: deleteConversation,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["conversations"] }),
  });

  const filtered = conversations.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = useCallback((id: number, name: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    Alert.alert(
      "Delete Conversation",
      `Delete your conversation with ${name}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => deleteMut.mutate(id),
        },
      ]
    );
  }, [deleteMut]);

  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={[styles.container, { paddingTop: topPadding }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <CChatLogo size={32} />
          <Text style={styles.headerTitle}>C-Chat</Text>
        </View>
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setShowNew(true);
          }}
          style={styles.newBtn}
        >
          <Ionicons name="create-outline" size={24} color={Colors.accentBright} />
        </Pressable>
      </View>

      {/* Search */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={16} color={Colors.textTertiary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search conversations..."
          placeholderTextColor={Colors.textTertiary}
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <Pressable onPress={() => setSearch("")}>
            <Ionicons name="close-circle" size={16} color={Colors.textTertiary} />
          </Pressable>
        )}
      </View>

      {/* Conversation List */}
      {isLoading ? (
        <View style={styles.emptyState}>
          <View style={styles.loadingDots}>
            {[0, 1, 2].map(i => (
              <View key={i} style={styles.loadingDot} />
            ))}
          </View>
          <Text style={styles.emptyText}>Loading conversations...</Text>
        </View>
      ) : filtered.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="chatbubbles-outline" size={56} color={Colors.textMuted} />
          <Text style={styles.emptyTitle}>
            {search ? "No results found" : "No conversations yet"}
          </Text>
          <Text style={styles.emptyText}>
            {search ? "Try a different search term" : "Start a new conversation"}
          </Text>
          {!search && (
            <Pressable
              style={styles.emptyBtn}
              onPress={() => setShowNew(true)}
            >
              <Text style={styles.emptyBtnText}>New Chat</Text>
            </Pressable>
          )}
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => String(item.id)}
          renderItem={({ item }) => (
            <ConversationItem
              {...item}
              onPress={() => router.push({ pathname: "/chat/[id]", params: { id: item.id } })}
              onLongPress={() => handleDelete(item.id, item.name)}
            />
          )}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          refreshControl={
            <RefreshControl
              refreshing={false}
              onRefresh={refetch}
              tintColor={Colors.accentBright}
            />
          }
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* New Conversation Modal */}
      <Modal visible={showNew} animationType="slide" transparent presentationStyle="overFullScreen">
        <Pressable style={styles.modalOverlay} onPress={() => setShowNew(false)} />
        <View style={styles.modalSheet}>
          <View style={styles.modalHandle} />
          <Text style={styles.modalTitle}>New Conversation</Text>

          <View style={styles.inputGroup}>
            <Ionicons name="person-add-outline" size={18} color={Colors.textTertiary} />
            <TextInput
              style={styles.modalInput}
              placeholder="Contact name..."
              placeholderTextColor={Colors.textTertiary}
              value={newName}
              onChangeText={setNewName}
              autoFocus
            />
          </View>

          <View style={styles.toggleRow}>
            <View style={styles.toggleInfo}>
              <Ionicons name="timer-outline" size={18} color={Colors.cyan} />
              <View>
                <Text style={styles.toggleLabel}>Ephemeral Messages</Text>
                <Text style={styles.toggleDesc}>Messages auto-delete after 24h</Text>
              </View>
            </View>
            <Switch
              value={newEphemeral}
              onValueChange={setNewEphemeral}
              trackColor={{ false: Colors.surfaceHigh, true: Colors.cyanGlow }}
              thumbColor={newEphemeral ? Colors.cyan : Colors.textTertiary}
            />
          </View>

          <View style={styles.toggleRow}>
            <View style={styles.toggleInfo}>
              <Ionicons name="people-outline" size={18} color={Colors.accentBright} />
              <View>
                <Text style={styles.toggleLabel}>Group Chat</Text>
                <Text style={styles.toggleDesc}>Multiple participants</Text>
              </View>
            </View>
            <Switch
              value={newGroup}
              onValueChange={setNewGroup}
              trackColor={{ false: Colors.surfaceHigh, true: Colors.accentGlow }}
              thumbColor={newGroup ? Colors.accentBright : Colors.textTertiary}
            />
          </View>

          <Pressable
            style={[styles.createBtn, !newName.trim() && styles.createBtnDisabled]}
            onPress={() => {
              if (!newName.trim()) return;
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              createMut.mutate({ name: newName.trim(), isEphemeral: newEphemeral, isGroup: newGroup });
            }}
            disabled={!newName.trim() || createMut.isPending}
          >
            <Text style={styles.createBtnText}>
              {createMut.isPending ? "Creating..." : "Start Chat"}
            </Text>
          </Pressable>
        </View>
      </Modal>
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
    paddingVertical: 12,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  headerTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 24,
    color: Colors.textPrimary,
    letterSpacing: -0.5,
  },
  newBtn: {
    padding: 8,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: Colors.border,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginHorizontal: 16,
    marginBottom: 8,
    gap: 8,
    borderWidth: 0.5,
    borderColor: Colors.border,
  },
  searchInput: {
    flex: 1,
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    color: Colors.textPrimary,
  },
  list: {
    paddingBottom: 100,
  },
  separator: {
    height: 0.5,
    backgroundColor: Colors.border,
    marginLeft: 80,
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 18,
    color: Colors.textSecondary,
  },
  emptyText: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: Colors.textTertiary,
    textAlign: "center",
  },
  emptyBtn: {
    backgroundColor: Colors.accent,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 28,
    marginTop: 8,
  },
  emptyBtnText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: "#FFFFFF",
  },
  loadingDots: {
    flexDirection: "row",
    gap: 6,
  },
  loadingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.accentBright,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
  },
  modalSheet: {
    backgroundColor: Colors.bgSecondary,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
    gap: 16,
    borderTopWidth: 0.5,
    borderColor: Colors.border,
  },
  modalHandle: {
    width: 36,
    height: 4,
    backgroundColor: Colors.textMuted,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 8,
  },
  modalTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 20,
    color: Colors.textPrimary,
  },
  inputGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 0.5,
    borderColor: Colors.border,
  },
  modalInput: {
    flex: 1,
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    color: Colors.textPrimary,
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 0.5,
    borderColor: Colors.border,
  },
  toggleInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  toggleLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    color: Colors.textPrimary,
  },
  toggleDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: Colors.textTertiary,
    marginTop: 1,
  },
  createBtn: {
    backgroundColor: Colors.accent,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: "center",
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 6,
  },
  createBtnDisabled: {
    opacity: 0.5,
    shadowOpacity: 0,
  },
  createBtnText: {
    fontFamily: "Inter_700Bold",
    fontSize: 16,
    color: "#FFFFFF",
  },
});
