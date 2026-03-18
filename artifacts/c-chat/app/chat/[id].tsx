import React, { useState, useRef, useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
  Modal,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { MessageBubble } from "@/components/MessageBubble";
import { TypingIndicator } from "@/components/TypingIndicator";
import { AvatarCircle } from "@/components/AvatarCircle";

const BASE = process.env.EXPO_PUBLIC_DOMAIN
  ? `https://${process.env.EXPO_PUBLIC_DOMAIN}`
  : "";

interface Message {
  id: number;
  conversationId: number;
  senderId: string;
  senderName: string;
  content: string;
  status: string;
  replyToId?: number | null;
  replyToContent?: string | null;
  isPrivate: boolean;
  isImportant: boolean;
  expiresAt?: string | null;
  createdAt: string;
}

interface ConversationWithMessages {
  id: number;
  name: string;
  avatarColor: string;
  isEphemeral: boolean;
  isGroup: boolean;
  presenceStatus?: string | null;
  messages: Message[];
}

async function fetchConversation(id: string): Promise<ConversationWithMessages> {
  const res = await fetch(`${BASE}/api/chat/conversations/${id}`);
  if (!res.ok) throw new Error("Not found");
  return res.json();
}

async function sendMsg(convId: string, data: {
  content: string;
  senderId: string;
  senderName: string;
  replyToId?: number;
  isPrivate?: boolean;
  isImportant?: boolean;
  expiresInSeconds?: number;
}): Promise<Message> {
  const res = await fetch(`${BASE}/api/chat/conversations/${convId}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return res.json();
}

async function getSmartSuggestions(messages: { senderName: string; content: string }[], lastMsg: string): Promise<string[]> {
  try {
    const res = await fetch(`${BASE}/api/openai/smart/suggest-replies`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lastMessage: lastMsg,
        conversationContext: messages.slice(-5).map(m => `${m.senderName}: ${m.content}`).join("\n"),
      }),
    });
    const data = await res.json();
    return data.suggestions || [];
  } catch {
    return [];
  }
}

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const inputRef = useRef<TextInput>(null);
  const flatListRef = useRef<FlatList>(null);

  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [isEphemeral, setIsEphemeral] = useState(false);
  const [isPrivate, setIsPrivate] = useState(false);
  const [isImportant, setIsImportant] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [showOptions, setShowOptions] = useState(false);

  const { data: conversation, isLoading } = useQuery({
    queryKey: ["conversation", id],
    queryFn: () => fetchConversation(id!),
    refetchInterval: 3000,
    enabled: !!id,
  });

  const sendMut = useMutation({
    mutationFn: (data: Parameters<typeof sendMsg>[1]) => sendMsg(id!, data),
    onSuccess: (msg) => {
      queryClient.invalidateQueries({ queryKey: ["conversation", id] });
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
      setText("");
      setReplyTo(null);
      setIsPrivate(false);
      setIsImportant(false);
    },
  });

  const handleSend = useCallback(() => {
    if (!text.trim()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    sendMut.mutate({
      content: text.trim(),
      senderId: "me",
      senderName: "You",
      replyToId: replyTo?.id,
      isPrivate,
      isImportant,
      expiresInSeconds: isEphemeral ? 86400 : undefined,
    });
    inputRef.current?.focus();
  }, [text, replyTo, isPrivate, isImportant, isEphemeral, sendMut]);

  const handleGetSuggestions = useCallback(async () => {
    if (!conversation?.messages.length) return;
    setLoadingSuggestions(true);
    setShowSuggestions(true);
    const msgs = conversation.messages.map(m => ({ senderName: m.senderName, content: m.content }));
    const lastMsg = conversation.messages[conversation.messages.length - 1]?.content || "";
    const s = await getSmartSuggestions(msgs, lastMsg);
    setSuggestions(s);
    setLoadingSuggestions(false);
  }, [conversation]);

  const messages = conversation?.messages || [];

  if (isLoading || !conversation) {
    return (
      <View style={[styles.container, { justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator color={Colors.accentBright} size="large" />
      </View>
    );
  }

  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: Platform.OS === "web" ? 67 : insets.top + 8 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={Colors.textPrimary} />
        </Pressable>
        <Pressable style={styles.headerCenter}>
          <AvatarCircle
            name={conversation.name}
            avatarColor={conversation.avatarColor}
            size={38}
            presenceStatus={conversation.presenceStatus}
            showPresence
          />
          <View style={styles.headerInfo}>
            <Text style={styles.headerName}>{conversation.name}</Text>
            <Text style={styles.headerStatus}>
              {conversation.presenceStatus === "online"
                ? "Online"
                : conversation.presenceStatus === "typing"
                ? "Typing..."
                : "Last seen recently"}
            </Text>
          </View>
        </Pressable>
        <View style={styles.headerActions}>
          {conversation.isEphemeral && (
            <Ionicons name="timer-outline" size={20} color={Colors.cyan} style={{ marginRight: 8 }} />
          )}
          <Pressable onPress={handleGetSuggestions} style={styles.actionBtn}>
            <Ionicons name="sparkles" size={18} color={Colors.accentBright} />
          </Pressable>
          <Pressable style={styles.actionBtn} onPress={() => setShowOptions(true)}>
            <Ionicons name="ellipsis-horizontal" size={20} color={Colors.textSecondary} />
          </Pressable>
        </View>
      </View>

      {/* Messages */}
      <KeyboardAvoidingView
        style={styles.flex}
        behavior="padding"
        keyboardVerticalOffset={0}
      >
        <FlatList
          ref={flatListRef}
          data={[...messages].reverse()}
          keyExtractor={item => String(item.id)}
          inverted
          contentContainerStyle={[styles.messagesList, { paddingBottom: bottomInset + 20 }]}
          showsVerticalScrollIndicator={false}
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            conversation.presenceStatus === "typing" ? <TypingIndicator /> : null
          }
          renderItem={({ item }) => (
            <MessageBubble
              message={item}
              isMe={item.senderId === "me"}
              showSenderName={conversation.isGroup}
              onLongPress={(msg) => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                Alert.alert("Message Options", "", [
                  { text: "Reply", onPress: () => setReplyTo(msg) },
                  { text: "Cancel", style: "cancel" },
                ]);
              }}
              onReply={(msg) => setReplyTo(msg)}
            />
          )}
        />

        {/* Smart Suggestions */}
        {showSuggestions && (
          <View style={styles.suggestions}>
            <View style={styles.suggestionsHeader}>
              <Ionicons name="sparkles" size={14} color={Colors.accentBright} />
              <Text style={styles.suggestionsTitle}>AI Suggestions</Text>
              <Pressable onPress={() => setShowSuggestions(false)} style={{ marginLeft: "auto" as any }}>
                <Ionicons name="close" size={16} color={Colors.textTertiary} />
              </Pressable>
            </View>
            {loadingSuggestions ? (
              <ActivityIndicator color={Colors.accentBright} size="small" />
            ) : (
              suggestions.map((s, i) => (
                <Pressable
                  key={i}
                  style={styles.suggestionChip}
                  onPress={() => {
                    setText(s);
                    setShowSuggestions(false);
                    inputRef.current?.focus();
                  }}
                >
                  <Text style={styles.suggestionText}>{s}</Text>
                </Pressable>
              ))
            )}
          </View>
        )}

        {/* Reply preview */}
        {replyTo && (
          <View style={styles.replyPreview}>
            <View style={styles.replyBar} />
            <View style={styles.replyContent}>
              <Text style={styles.replyFrom}>{replyTo.senderName}</Text>
              <Text style={styles.replyMsg} numberOfLines={1}>{replyTo.content}</Text>
            </View>
            <Pressable onPress={() => setReplyTo(null)}>
              <Ionicons name="close" size={18} color={Colors.textTertiary} />
            </Pressable>
          </View>
        )}

        {/* Message Options Row */}
        <View style={styles.optionsRow}>
          <Pressable
            style={[styles.optionBtn, isEphemeral && styles.optionBtnActive]}
            onPress={() => setIsEphemeral(e => !e)}
          >
            <Ionicons name="timer-outline" size={16} color={isEphemeral ? Colors.cyan : Colors.textTertiary} />
          </Pressable>
          <Pressable
            style={[styles.optionBtn, isPrivate && styles.optionBtnActive]}
            onPress={() => setIsPrivate(p => !p)}
          >
            <Ionicons name="eye-off-outline" size={16} color={isPrivate ? Colors.violet : Colors.textTertiary} />
          </Pressable>
          <Pressable
            style={[styles.optionBtn, isImportant && styles.optionBtnActive]}
            onPress={() => setIsImportant(i => !i)}
          >
            <Ionicons name="star-outline" size={16} color={isImportant ? Colors.orange : Colors.textTertiary} />
          </Pressable>
        </View>

        {/* Input */}
        <View style={[styles.inputRow, { paddingBottom: bottomInset + 8 }]}>
          <View style={styles.inputContainer}>
            <TextInput
              ref={inputRef}
              style={styles.input}
              value={text}
              onChangeText={setText}
              placeholder={isEphemeral ? "Ephemeral message..." : isPrivate ? "Private message..." : "Message..."}
              placeholderTextColor={Colors.textTertiary}
              multiline
              maxLength={2000}
            />
          </View>
          <Pressable
            style={[styles.sendBtn, !text.trim() && styles.sendBtnDisabled]}
            onPress={handleSend}
            disabled={!text.trim() || sendMut.isPending}
          >
            {sendMut.isPending ? (
              <ActivityIndicator size="small" color="#FFF" />
            ) : (
              <Ionicons name="arrow-up" size={20} color="#FFFFFF" />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      {/* Options Modal */}
      <Modal visible={showOptions} animationType="fade" transparent presentationStyle="overFullScreen">
        <Pressable style={styles.optModalOverlay} onPress={() => setShowOptions(false)} />
        <View style={styles.optModal}>
          {[
            { icon: "document-text-outline", label: "Summarize Chat", color: Colors.accentBright },
            { icon: "language-outline", label: "Translate", color: Colors.green },
            { icon: "people-outline", label: "Add Participant", color: Colors.cyan },
            { icon: "search-outline", label: "Search Messages", color: Colors.violet },
          ].map((opt, i) => (
            <Pressable key={i} style={styles.optModalItem} onPress={() => setShowOptions(false)}>
              <Ionicons name={opt.icon as any} size={20} color={opt.color} />
              <Text style={styles.optModalLabel}>{opt.label}</Text>
            </Pressable>
          ))}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingBottom: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: Colors.border,
    gap: 8,
  },
  backBtn: {
    padding: 6,
    borderRadius: 12,
  },
  headerCenter: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  headerInfo: { gap: 1 },
  headerName: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 16,
    color: Colors.textPrimary,
  },
  headerStatus: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: Colors.textTertiary,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
  },
  actionBtn: {
    padding: 8,
    borderRadius: 10,
  },
  messagesList: {
    paddingHorizontal: 12,
    paddingTop: 12,
    gap: 2,
  },
  suggestions: {
    backgroundColor: Colors.surface,
    borderTopWidth: 0.5,
    borderTopColor: Colors.border,
    padding: 12,
    gap: 8,
  },
  suggestionsHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  suggestionsTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    color: Colors.accentBright,
  },
  suggestionChip: {
    backgroundColor: Colors.accentGlow,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 0.5,
    borderColor: Colors.borderBright,
  },
  suggestionText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: Colors.accentBright,
  },
  replyPreview: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
    borderTopWidth: 0.5,
    borderTopColor: Colors.border,
  },
  replyBar: {
    width: 3,
    height: "100%",
    minHeight: 32,
    backgroundColor: Colors.accentBright,
    borderRadius: 2,
  },
  replyContent: { flex: 1 },
  replyFrom: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    color: Colors.accentBright,
  },
  replyMsg: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: Colors.textSecondary,
  },
  optionsRow: {
    flexDirection: "row",
    paddingHorizontal: 14,
    paddingVertical: 6,
    gap: 6,
  },
  optionBtn: {
    padding: 8,
    borderRadius: 10,
    backgroundColor: Colors.surface,
    borderWidth: 0.5,
    borderColor: Colors.border,
  },
  optionBtnActive: {
    backgroundColor: Colors.accentGlow,
    borderColor: Colors.accentBright,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 12,
    paddingTop: 6,
    gap: 10,
  },
  inputContainer: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 0.5,
    borderColor: Colors.border,
    maxHeight: 120,
  },
  input: {
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    color: Colors.textPrimary,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.accent,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 4,
  },
  sendBtnDisabled: {
    backgroundColor: Colors.surface,
    shadowOpacity: 0,
  },
  optModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  optModal: {
    backgroundColor: Colors.bgSecondary,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    paddingBottom: 36,
    gap: 4,
    borderTopWidth: 0.5,
    borderColor: Colors.border,
  },
  optModalItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderBottomWidth: 0.5,
    borderBottomColor: Colors.border,
  },
  optModalLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 15,
    color: Colors.textPrimary,
  },
});
