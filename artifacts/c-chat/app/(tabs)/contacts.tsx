import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  TextInput,
  Modal,
  RefreshControl,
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

interface Contact {
  id: number;
  name: string;
  username: string;
  avatarColor: string;
  status: string;
  presenceStatus: string;
  bio?: string | null;
}

const PRESENCE_LABELS: Record<string, string> = {
  online: "Online",
  typing: "Typing...",
  focus: "Focus Mode",
  silent: "Silent",
  offline: "Offline",
};

function getPresenceColor(status: string): string {
  switch (status) {
    case "online": return Colors.online;
    case "typing": return Colors.cyan;
    case "focus": return Colors.orange;
    case "silent": return Colors.silent;
    default: return Colors.offline;
  }
}

async function fetchContacts(): Promise<Contact[]> {
  const res = await fetch(`${BASE}/api/chat/contacts`);
  if (!res.ok) return [];
  return res.json();
}

async function createContact(data: { name: string; username: string; bio?: string }): Promise<Contact> {
  const res = await fetch(`${BASE}/api/chat/contacts`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return res.json();
}

export default function ContactsScreen() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newUsername, setNewUsername] = useState("");
  const [newBio, setNewBio] = useState("");
  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  const { data: contacts = [], isLoading, refetch } = useQuery({
    queryKey: ["contacts"],
    queryFn: fetchContacts,
  });

  const createMut = useMutation({
    mutationFn: createContact,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
      setShowAdd(false);
      setNewName("");
      setNewUsername("");
      setNewBio("");
    },
  });

  const filtered = contacts.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.username.toLowerCase().includes(search.toLowerCase())
  );

  const grouped = filtered.reduce((acc: Record<string, Contact[]>, contact) => {
    const letter = contact.name[0].toUpperCase();
    if (!acc[letter]) acc[letter] = [];
    acc[letter].push(contact);
    return acc;
  }, {});

  const sections = Object.entries(grouped).sort(([a], [b]) => a.localeCompare(b));

  return (
    <View style={[styles.container, { paddingTop: topPadding }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Contacts</Text>
        <Pressable
          style={styles.addBtn}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setShowAdd(true);
          }}
        >
          <Ionicons name="person-add-outline" size={22} color={Colors.accentBright} />
        </Pressable>
      </View>

      {/* Search */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={16} color={Colors.textTertiary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search contacts..."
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

      {contacts.length === 0 && !isLoading ? (
        <View style={styles.emptyState}>
          <Ionicons name="people-outline" size={56} color={Colors.textMuted} />
          <Text style={styles.emptyTitle}>No contacts yet</Text>
          <Text style={styles.emptyText}>Add your first contact to get started</Text>
          <Pressable style={styles.emptyBtn} onPress={() => setShowAdd(true)}>
            <Text style={styles.emptyBtnText}>Add Contact</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={sections}
          keyExtractor={([letter]) => letter}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={Colors.accentBright} />}
          renderItem={({ item: [letter, sectionContacts] }) => (
            <View>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionLetter}>{letter}</Text>
                <View style={styles.sectionLine} />
              </View>
              {sectionContacts.map(contact => (
                <Pressable key={contact.id} style={styles.contactItem}>
                  <AvatarCircle
                    name={contact.name}
                    avatarColor={contact.avatarColor}
                    size={48}
                    presenceStatus={contact.presenceStatus}
                    showPresence
                  />
                  <View style={styles.contactInfo}>
                    <Text style={styles.contactName}>{contact.name}</Text>
                    <Text style={styles.contactUsername}>@{contact.username}</Text>
                    {contact.bio && (
                      <Text style={styles.contactBio} numberOfLines={1}>{contact.bio}</Text>
                    )}
                  </View>
                  <View style={styles.presenceTag}>
                    <View style={[styles.presenceDot, { backgroundColor: getPresenceColor(contact.presenceStatus) }]} />
                    <Text style={[styles.presenceLabel, { color: getPresenceColor(contact.presenceStatus) }]}>
                      {PRESENCE_LABELS[contact.presenceStatus] || "Offline"}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        />
      )}

      {/* Add Contact Modal */}
      <Modal visible={showAdd} animationType="slide" transparent presentationStyle="overFullScreen">
        <Pressable style={styles.modalOverlay} onPress={() => setShowAdd(false)} />
        <View style={styles.modalSheet}>
          <View style={styles.modalHandle} />
          <Text style={styles.modalTitle}>Add Contact</Text>

          {[
            { placeholder: "Full name...", icon: "person-outline" as const, value: newName, setter: setNewName },
            { placeholder: "@username", icon: "at-circle-outline" as const, value: newUsername, setter: setNewUsername },
            { placeholder: "Bio (optional)", icon: "information-circle-outline" as const, value: newBio, setter: setNewBio },
          ].map((field, i) => (
            <View key={i} style={styles.inputGroup}>
              <Ionicons name={field.icon} size={18} color={Colors.textTertiary} />
              <TextInput
                style={styles.modalInput}
                placeholder={field.placeholder}
                placeholderTextColor={Colors.textTertiary}
                value={field.value}
                onChangeText={field.setter}
                autoFocus={i === 0}
              />
            </View>
          ))}

          <Pressable
            style={[styles.saveBtn, (!newName.trim() || !newUsername.trim()) && styles.saveBtnDisabled]}
            onPress={() => {
              if (!newName.trim() || !newUsername.trim()) return;
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              createMut.mutate({ name: newName.trim(), username: newUsername.replace("@", "").trim(), bio: newBio || undefined });
            }}
            disabled={!newName.trim() || !newUsername.trim() || createMut.isPending}
          >
            <Text style={styles.saveBtnText}>
              {createMut.isPending ? "Adding..." : "Add Contact"}
            </Text>
          </Pressable>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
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
  addBtn: {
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
  list: { paddingBottom: 100 },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 10,
  },
  sectionLetter: {
    fontFamily: "Inter_700Bold",
    fontSize: 13,
    color: Colors.accentBright,
  },
  sectionLine: {
    flex: 1,
    height: 0.5,
    backgroundColor: Colors.border,
  },
  contactItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: Colors.border,
  },
  contactInfo: { flex: 1, gap: 2 },
  contactName: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: Colors.textPrimary,
  },
  contactUsername: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: Colors.textSecondary,
  },
  contactBio: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: Colors.textTertiary,
  },
  presenceTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  presenceDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  presenceLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 11,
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
    gap: 14,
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
  saveBtn: {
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
  saveBtnDisabled: { opacity: 0.5, shadowOpacity: 0 },
  saveBtnText: {
    fontFamily: "Inter_700Bold",
    fontSize: 16,
    color: "#FFFFFF",
  },
});
