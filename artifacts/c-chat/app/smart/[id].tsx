import React, { useState, useRef, useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  TextInput,
  ActivityIndicator,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { fetch as expoFetch } from "expo/fetch";

const BASE = process.env.EXPO_PUBLIC_DOMAIN
  ? `https://${process.env.EXPO_PUBLIC_DOMAIN}`
  : "";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export default function SmartChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const inputRef = useRef<TextInput>(null);
  const flatListRef = useRef<FlatList>(null);

  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [title, setTitle] = useState("AI Chat");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${BASE}/api/openai/conversations/${id}`);
        const data = await res.json();
        setTitle(data.title || "AI Chat");
        const msgs: Message[] = (data.messages || []).map((m: any) => ({
          id: String(m.id),
          role: m.role,
          content: m.content,
          createdAt: m.createdAt,
        }));
        setMessages(msgs);
      } catch {}
      setIsLoading(false);
    };
    load();
  }, [id]);

  const handleSend = useCallback(async () => {
    if (!text.trim() || isStreaming) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const userMsg: Message = {
      id: Date.now().toString() + "-user",
      role: "user",
      content: text.trim(),
      createdAt: new Date().toISOString(),
    };

    setMessages(prev => [...prev, userMsg]);
    setText("");
    setIsStreaming(true);
    setStreamingContent("");

    try {
      const response = await expoFetch(`${BASE}/api/openai/conversations/${id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: userMsg.content }),
      });

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No reader");

      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n");

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const data = JSON.parse(line.slice(6));
            if (data.content) {
              accumulated += data.content;
              setStreamingContent(accumulated);
            }
            if (data.done) {
              const aiMsg: Message = {
                id: Date.now().toString() + "-ai",
                role: "assistant",
                content: accumulated,
                createdAt: new Date().toISOString(),
              };
              setMessages(prev => [...prev, aiMsg]);
              setStreamingContent("");
              setIsStreaming(false);
              inputRef.current?.focus();
            }
          } catch {}
        }
      }
    } catch (err) {
      setIsStreaming(false);
      setStreamingContent("");
      const errMsg: Message = {
        id: Date.now().toString() + "-err",
        role: "assistant",
        content: "Sorry, something went wrong. Please try again.",
        createdAt: new Date().toISOString(),
      };
      setMessages(prev => [...prev, errMsg]);
    }
  }, [text, isStreaming, id]);

  const displayMessages = [...messages];
  if (isStreaming && streamingContent) {
    displayMessages.push({
      id: "streaming",
      role: "assistant",
      content: streamingContent,
      createdAt: new Date().toISOString(),
    });
  }

  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;
  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPadding + 8 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={Colors.textPrimary} />
        </Pressable>
        <View style={styles.headerCenter}>
          <View style={styles.aiAvatar}>
            <MaterialCommunityIcons name="robot-excited" size={22} color={Colors.accentBright} />
          </View>
          <View>
            <Text style={styles.headerName} numberOfLines={1}>{title}</Text>
            <Text style={styles.headerStatus}>
              {isStreaming ? "Thinking..." : "C-AI Assistant"}
            </Text>
          </View>
        </View>
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior="padding" keyboardVerticalOffset={0}>
        {isLoading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={Colors.accentBright} size="large" />
          </View>
        ) : displayMessages.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <MaterialCommunityIcons name="robot-excited-outline" size={40} color={Colors.accentBright} />
            </View>
            <Text style={styles.emptyTitle}>C-AI is ready</Text>
            <Text style={styles.emptyText}>Ask me anything — I can summarize chats, suggest replies, translate messages, or just chat.</Text>
            <View style={styles.promptsContainer}>
              {["Summarize my last conversation", "Suggest a reply for a declined meeting", "Translate 'Merci beaucoup' to English"].map((prompt, i) => (
                <Pressable key={i} style={styles.promptChip} onPress={() => setText(prompt)}>
                  <Text style={styles.promptText}>{prompt}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={[...displayMessages].reverse()}
            keyExtractor={item => item.id}
            inverted
            contentContainerStyle={[styles.list, { paddingBottom: 20 }]}
            showsVerticalScrollIndicator={false}
            keyboardDismissMode="interactive"
            keyboardShouldPersistTaps="handled"
            renderItem={({ item, index }) => (
              <View style={[styles.msgWrapper, item.role === "user" ? styles.msgWrapperMe : styles.msgWrapperAI]}>
                {item.role === "assistant" && (
                  <View style={styles.aiMsgIcon}>
                    <MaterialCommunityIcons name="robot-excited" size={14} color={Colors.accentBright} />
                  </View>
                )}
                <View style={[
                  styles.bubble,
                  item.role === "user" ? styles.bubbleMe : styles.bubbleAI,
                  item.id === "streaming" && styles.bubbleStreaming,
                ]}>
                  <Text style={[styles.bubbleText, item.role === "user" ? styles.bubbleTextMe : styles.bubbleTextAI]}>
                    {item.content}
                    {item.id === "streaming" && (
                      <Text style={styles.cursor}>|</Text>
                    )}
                  </Text>
                </View>
              </View>
            )}
          />
        )}

        {/* Input */}
        <View style={[styles.inputRow, { paddingBottom: bottomInset + 8 }]}>
          <View style={styles.inputContainer}>
            <TextInput
              ref={inputRef}
              style={styles.input}
              value={text}
              onChangeText={setText}
              placeholder="Ask C-AI anything..."
              placeholderTextColor={Colors.textTertiary}
              multiline
              maxLength={2000}
            />
          </View>
          <Pressable
            style={[styles.sendBtn, (!text.trim() || isStreaming) && styles.sendBtnDisabled]}
            onPress={handleSend}
            disabled={!text.trim() || isStreaming}
          >
            {isStreaming ? (
              <ActivityIndicator size="small" color={Colors.accentBright} />
            ) : (
              <Ionicons name="arrow-up" size={20} color="#FFFFFF" />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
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
  backBtn: { padding: 6 },
  headerCenter: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  aiAvatar: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.accentGlow,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.borderBright,
  },
  headerName: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: Colors.textPrimary,
  },
  headerStatus: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: Colors.textTertiary,
  },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    gap: 12,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: Colors.accentGlow,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.borderBright,
    marginBottom: 8,
  },
  emptyTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 22,
    color: Colors.textPrimary,
  },
  emptyText: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
  promptsContainer: {
    gap: 8,
    width: "100%",
    marginTop: 8,
  },
  promptChip: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 0.5,
    borderColor: Colors.borderBright,
  },
  promptText: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: Colors.accentBright,
  },
  list: {
    paddingHorizontal: 14,
    paddingTop: 12,
    gap: 12,
  },
  msgWrapper: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    marginBottom: 4,
  },
  msgWrapperMe: {
    justifyContent: "flex-end",
  },
  msgWrapperAI: {
    justifyContent: "flex-start",
  },
  aiMsgIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: Colors.accentGlow,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 0.5,
    borderColor: Colors.borderBright,
    flexShrink: 0,
  },
  bubble: {
    maxWidth: "80%",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  bubbleMe: {
    backgroundColor: Colors.accent,
    borderBottomRightRadius: 5,
  },
  bubbleAI: {
    backgroundColor: Colors.surface,
    borderBottomLeftRadius: 5,
    borderWidth: 0.5,
    borderColor: Colors.border,
  },
  bubbleStreaming: {
    borderColor: Colors.borderBright,
  },
  bubbleText: {
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    lineHeight: 22,
  },
  bubbleTextMe: { color: "#FFFFFF" },
  bubbleTextAI: { color: Colors.textPrimary },
  cursor: {
    color: Colors.accentBright,
    fontWeight: "bold",
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 12,
    paddingTop: 8,
    borderTopWidth: 0.5,
    borderTopColor: Colors.border,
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
  },
  sendBtnDisabled: {
    backgroundColor: Colors.surface,
    shadowOpacity: 0,
  },
});
