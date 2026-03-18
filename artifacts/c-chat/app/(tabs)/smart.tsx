import React, { useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  FlatList,
  ActivityIndicator,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { CChatLogo } from "@/components/CChatLogo";

const BASE = process.env.EXPO_PUBLIC_DOMAIN
  ? `https://${process.env.EXPO_PUBLIC_DOMAIN}`
  : "";

interface AIConversation {
  id: number;
  title: string;
  createdAt: string;
}

async function fetchAIConversations(): Promise<AIConversation[]> {
  const res = await fetch(`${BASE}/api/openai/conversations`);
  if (!res.ok) return [];
  return res.json();
}

async function createAIConversation(title: string): Promise<AIConversation> {
  const res = await fetch(`${BASE}/api/openai/conversations`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title }),
  });
  return res.json();
}

const SMART_FEATURES = [
  {
    id: "summarize",
    icon: "document-text-outline" as const,
    label: "Summarize",
    desc: "Get a smart summary of any conversation",
    color: Colors.accentBright,
    bgColor: Colors.accentGlow,
  },
  {
    id: "suggest",
    icon: "chatbubbles-outline" as const,
    label: "Reply Suggestions",
    desc: "AI-powered response ideas",
    color: Colors.cyan,
    bgColor: Colors.cyanGlow,
  },
  {
    id: "translate",
    icon: "language-outline" as const,
    label: "Translate",
    desc: "Translate messages instantly",
    color: Colors.green,
    bgColor: "rgba(16, 185, 129, 0.12)",
  },
  {
    id: "analyze",
    icon: "analytics-outline" as const,
    label: "Analyze",
    desc: "Understand conversation sentiment",
    color: Colors.orange,
    bgColor: "rgba(245, 158, 11, 0.12)",
  },
];

export default function SmartScreen() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [newTitle, setNewTitle] = useState("");
  const [showNew, setShowNew] = useState(false);
  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  const { data: conversations = [], isLoading } = useQuery({
    queryKey: ["ai-conversations"],
    queryFn: fetchAIConversations,
  });

  const createMut = useMutation({
    mutationFn: createAIConversation,
    onSuccess: (conv) => {
      queryClient.invalidateQueries({ queryKey: ["ai-conversations"] });
      setShowNew(false);
      setNewTitle("");
      router.push({ pathname: "/smart/[id]", params: { id: conv.id } });
    },
  });

  return (
    <View style={[styles.container, { paddingTop: topPadding }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <MaterialCommunityIcons name="robot-excited-outline" size={28} color={Colors.accentBright} />
            <Text style={styles.headerTitle}>Smart AI</Text>
          </View>
          <Pressable
            style={styles.newChatBtn}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowNew(s => !s);
            }}
          >
            <Ionicons name="add" size={22} color={Colors.accentBright} />
          </Pressable>
        </View>

        {/* C-AI Hero Card */}
        <View style={styles.heroCard}>
          <View style={styles.heroGlow} />
          <CChatLogo size={48} />
          <View style={styles.heroText}>
            <Text style={styles.heroTitle}>C-AI Assistant</Text>
            <Text style={styles.heroDesc}>
              Powered by GPT-5. Ask anything, summarize conversations, translate messages, or get smart reply suggestions.
            </Text>
          </View>
          <Pressable
            style={styles.heroBtn}
            onPress={() => {
              const title = "New Conversation " + new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              createMut.mutate(title);
            }}
          >
            {createMut.isPending ? (
              <ActivityIndicator color="#FFF" size="small" />
            ) : (
              <>
                <Ionicons name="sparkles" size={18} color="#FFF" />
                <Text style={styles.heroBtnText}>Start AI Chat</Text>
              </>
            )}
          </Pressable>
        </View>

        {/* New title input */}
        {showNew && (
          <View style={styles.newChatInput}>
            <TextInput
              style={styles.input}
              placeholder="Chat title..."
              placeholderTextColor={Colors.textTertiary}
              value={newTitle}
              onChangeText={setNewTitle}
              autoFocus
            />
            <Pressable
              style={[styles.sendBtn, !newTitle.trim() && styles.sendBtnDisabled]}
              onPress={() => {
                if (newTitle.trim()) createMut.mutate(newTitle.trim());
              }}
            >
              <Ionicons name="arrow-forward" size={18} color="#FFF" />
            </Pressable>
          </View>
        )}

        {/* Smart Features */}
        <Text style={styles.sectionLabel}>Smart Features</Text>
        <View style={styles.featuresGrid}>
          {SMART_FEATURES.map(feat => (
            <Pressable
              key={feat.id}
              style={[styles.featureCard, { borderColor: feat.color + "33" }]}
            >
              <View style={[styles.featureIcon, { backgroundColor: feat.bgColor }]}>
                <Ionicons name={feat.icon} size={22} color={feat.color} />
              </View>
              <Text style={styles.featureLabel}>{feat.label}</Text>
              <Text style={styles.featureDesc}>{feat.desc}</Text>
            </Pressable>
          ))}
        </View>

        {/* Recent AI Conversations */}
        {conversations.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>Recent Chats</Text>
            {conversations.slice(0, 5).map(conv => (
              <Pressable
                key={conv.id}
                style={styles.convItem}
                onPress={() => router.push({ pathname: "/smart/[id]", params: { id: conv.id } })}
              >
                <View style={styles.convIcon}>
                  <Ionicons name="sparkles" size={18} color={Colors.accentBright} />
                </View>
                <View style={styles.convContent}>
                  <Text style={styles.convTitle} numberOfLines={1}>{conv.title}</Text>
                  <Text style={styles.convTime}>
                    {new Date(conv.createdAt).toLocaleDateString([], { month: "short", day: "numeric" })}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={Colors.textTertiary} />
              </Pressable>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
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
  newChatBtn: {
    backgroundColor: Colors.surface,
    padding: 8,
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: Colors.border,
  },
  heroCard: {
    margin: 16,
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 20,
    gap: 14,
    borderWidth: 0.5,
    borderColor: Colors.borderBright,
    overflow: "hidden",
  },
  heroGlow: {
    position: "absolute",
    top: -40,
    right: -40,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: Colors.accentGlow,
  },
  heroText: {
    gap: 6,
  },
  heroTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 20,
    color: Colors.textPrimary,
  },
  heroDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  heroBtn: {
    backgroundColor: Colors.accent,
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 6,
  },
  heroBtnText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 16,
    color: "#FFFFFF",
  },
  newChatInput: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  input: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    color: Colors.textPrimary,
    borderWidth: 0.5,
    borderColor: Colors.border,
  },
  sendBtn: {
    backgroundColor: Colors.accent,
    borderRadius: 12,
    padding: 12,
  },
  sendBtnDisabled: {
    opacity: 0.4,
  },
  sectionLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    color: Colors.textTertiary,
    textTransform: "uppercase",
    letterSpacing: 1,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  featuresGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 12,
    gap: 8,
    marginBottom: 8,
  },
  featureCard: {
    flex: 1,
    minWidth: "45%",
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 14,
    gap: 8,
    borderWidth: 0.5,
    margin: 4,
  },
  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  featureLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: Colors.textPrimary,
  },
  featureDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: Colors.textTertiary,
    lineHeight: 16,
  },
  convItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: Colors.border,
  },
  convIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: Colors.accentGlow,
    alignItems: "center",
    justifyContent: "center",
  },
  convContent: {
    flex: 1,
  },
  convTitle: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    color: Colors.textPrimary,
  },
  convTime: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: Colors.textTertiary,
  },
});
