import React, { useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Animated,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/constants/colors";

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

interface MessageBubbleProps {
  message: Message;
  isMe: boolean;
  showSenderName?: boolean;
  onLongPress?: (message: Message) => void;
  onReply?: (message: Message) => void;
}

function formatTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function StatusIcon({ status }: { status: string }) {
  if (status === "seen") return <Ionicons name="checkmark-done" size={13} color={Colors.cyan} />;
  if (status === "received") return <Ionicons name="checkmark-done" size={13} color={Colors.textTertiary} />;
  return <Ionicons name="checkmark" size={13} color={Colors.textTertiary} />;
}

export function MessageBubble({
  message,
  isMe,
  showSenderName = false,
  onLongPress,
  onReply,
}: MessageBubbleProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const [revealed, setRevealed] = useState(!message.isPrivate);

  const handlePressIn = () => {
    Animated.spring(scale, { toValue: 0.97, useNativeDriver: true, tension: 400, friction: 25 }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, tension: 400, friction: 25 }).start();
  };

  const isExpiring = message.expiresAt && new Date(message.expiresAt) < new Date(Date.now() + 60 * 60 * 1000);

  return (
    <Animated.View
      style={[
        styles.wrapper,
        isMe ? styles.wrapperMe : styles.wrapperThem,
        { transform: [{ scale }] },
      ]}
    >
      {showSenderName && !isMe && (
        <Text style={styles.senderName}>{message.senderName}</Text>
      )}

      {message.replyToContent && (
        <View style={[styles.replyPreview, isMe ? styles.replyPreviewMe : styles.replyPreviewThem]}>
          <View style={styles.replyBar} />
          <Text style={styles.replyText} numberOfLines={2}>
            {message.replyToContent}
          </Text>
        </View>
      )}

      <Pressable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={() => message.isPrivate && setRevealed(r => !r)}
        onLongPress={() => onLongPress?.(message)}
        style={[
          styles.bubble,
          isMe ? styles.bubbleMe : styles.bubbleThem,
          message.isImportant && styles.bubbleImportant,
          isExpiring && styles.bubbleExpiring,
        ]}
      >
        {message.isPrivate && !revealed ? (
          <View style={styles.privateContainer}>
            <Ionicons name="eye-off-outline" size={16} color={Colors.textTertiary} />
            <Text style={styles.privateText}>Tap to reveal</Text>
          </View>
        ) : (
          <Text style={[styles.content, isMe ? styles.contentMe : styles.contentThem]}>
            {message.content}
          </Text>
        )}
      </Pressable>

      <View style={[styles.footer, isMe ? styles.footerMe : styles.footerThem]}>
        {message.isImportant && (
          <Ionicons name="star" size={10} color={Colors.orange} style={{ marginRight: 3 }} />
        )}
        {isExpiring && (
          <Ionicons name="timer-outline" size={10} color={Colors.cyan} style={{ marginRight: 3 }} />
        )}
        <Text style={styles.time}>{formatTime(message.createdAt)}</Text>
        {isMe && <StatusIcon status={message.status} />}
        <Pressable onPress={() => onReply?.(message)} style={styles.replyBtn} hitSlop={8}>
          <Ionicons name="arrow-undo-outline" size={12} color={Colors.textTertiary} />
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    maxWidth: "78%",
    marginVertical: 2,
  },
  wrapperMe: {
    alignSelf: "flex-end",
    alignItems: "flex-end",
  },
  wrapperThem: {
    alignSelf: "flex-start",
    alignItems: "flex-start",
  },
  senderName: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 11,
    color: Colors.accentBright,
    marginBottom: 3,
    marginLeft: 12,
  },
  replyPreview: {
    flexDirection: "row",
    borderRadius: 8,
    marginBottom: 3,
    overflow: "hidden",
    maxWidth: "100%",
  },
  replyPreviewMe: {
    backgroundColor: "rgba(124, 58, 237, 0.25)",
  },
  replyPreviewThem: {
    backgroundColor: "rgba(26, 26, 46, 0.8)",
  },
  replyBar: {
    width: 3,
    backgroundColor: Colors.accentBright,
  },
  replyText: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: Colors.textSecondary,
    padding: 8,
    flex: 1,
  },
  bubble: {
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 2,
  },
  bubbleMe: {
    backgroundColor: Colors.myBubble,
    borderBottomRightRadius: 5,
    shadowColor: Colors.accent,
  },
  bubbleThem: {
    backgroundColor: Colors.theirBubble,
    borderBottomLeftRadius: 5,
    borderWidth: 0.5,
    borderColor: Colors.border,
    shadowColor: "#000",
  },
  bubbleImportant: {
    borderWidth: 1.5,
    borderColor: Colors.orange,
  },
  bubbleExpiring: {
    borderWidth: 1,
    borderColor: Colors.cyan,
  },
  content: {
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    lineHeight: 21,
  },
  contentMe: {
    color: Colors.myBubbleText,
  },
  contentThem: {
    color: Colors.theirBubbleText,
  },
  privateContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  privateText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: Colors.textTertiary,
    fontStyle: "italic",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 3,
    paddingHorizontal: 4,
  },
  footerMe: {
    justifyContent: "flex-end",
  },
  footerThem: {
    justifyContent: "flex-start",
  },
  time: {
    fontFamily: "Inter_400Regular",
    fontSize: 10,
    color: Colors.textTertiary,
  },
  replyBtn: {
    padding: 2,
    marginLeft: 2,
  },
});
