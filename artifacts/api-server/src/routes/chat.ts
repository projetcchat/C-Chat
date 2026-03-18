import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { conversations, messages, contacts, profile } from "@workspace/db/schema";
import { eq, desc, asc } from "drizzle-orm";

const router: IRouter = Router();

const AVATAR_COLORS = [
  "#7C3AED", "#06B6D4", "#8B5CF6", "#3B82F6",
  "#6366F1", "#0EA5E9", "#A855F7", "#14B8A6"
];

function randomAvatarColor(): string {
  return AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
}

// --- Conversations ---
router.get("/chat/conversations", async (_req, res) => {
  try {
    const result = await db.select().from(conversations).orderBy(desc(conversations.lastMessageAt));
    res.json(result.map(c => ({
      id: c.id,
      name: c.name || c.title,
      avatarColor: c.avatarColor,
      lastMessage: c.lastMessage,
      lastMessageAt: c.lastMessageAt,
      unreadCount: c.unreadCount,
      isEphemeral: c.isEphemeral,
      isGroup: c.isGroup,
      presenceStatus: c.presenceStatus,
      createdAt: c.createdAt,
    })));
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.post("/chat/conversations", async (req, res) => {
  try {
    const { name, isEphemeral = false, isGroup = false } = req.body;
    if (!name) return res.status(400).json({ error: "name required" });

    const [conv] = await db.insert(conversations).values({
      title: name,
      name,
      avatarColor: randomAvatarColor(),
      isEphemeral,
      isGroup,
      presenceStatus: "online",
    }).returning();

    res.status(201).json({
      id: conv.id,
      name: conv.name || conv.title,
      avatarColor: conv.avatarColor,
      lastMessage: conv.lastMessage,
      lastMessageAt: conv.lastMessageAt,
      unreadCount: conv.unreadCount,
      isEphemeral: conv.isEphemeral,
      isGroup: conv.isGroup,
      presenceStatus: conv.presenceStatus,
      createdAt: conv.createdAt,
    });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.get("/chat/conversations/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [conv] = await db.select().from(conversations).where(eq(conversations.id, id));
    if (!conv) return res.status(404).json({ error: "Conversation not found" });

    const msgs = await db.select().from(messages)
      .where(eq(messages.conversationId, id))
      .orderBy(asc(messages.createdAt));

    const validMessages = msgs
      .filter(m => !m.expiresAt || new Date(m.expiresAt) > new Date())
      .map(m => ({
        id: m.id,
        conversationId: m.conversationId,
        senderId: m.senderId,
        senderName: m.senderName,
        content: m.content,
        status: m.status,
        replyToId: m.replyToId,
        replyToContent: m.replyToContent,
        isPrivate: m.isPrivate,
        isImportant: m.isImportant,
        expiresAt: m.expiresAt,
        createdAt: m.createdAt,
      }));

    res.json({
      id: conv.id,
      name: conv.name || conv.title,
      avatarColor: conv.avatarColor,
      lastMessage: conv.lastMessage,
      lastMessageAt: conv.lastMessageAt,
      unreadCount: conv.unreadCount,
      isEphemeral: conv.isEphemeral,
      isGroup: conv.isGroup,
      presenceStatus: conv.presenceStatus,
      createdAt: conv.createdAt,
      messages: validMessages,
    });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.delete("/chat/conversations/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [conv] = await db.select().from(conversations).where(eq(conversations.id, id));
    if (!conv) return res.status(404).json({ error: "Not found" });

    await db.delete(conversations).where(eq(conversations.id, id));
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// --- Messages ---
router.get("/chat/conversations/:id/messages", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const msgs = await db.select().from(messages)
      .where(eq(messages.conversationId, id))
      .orderBy(asc(messages.createdAt));

    const valid = msgs
      .filter(m => !m.expiresAt || new Date(m.expiresAt) > new Date())
      .map(m => ({
        id: m.id,
        conversationId: m.conversationId,
        senderId: m.senderId,
        senderName: m.senderName,
        content: m.content,
        status: m.status,
        replyToId: m.replyToId,
        replyToContent: m.replyToContent,
        isPrivate: m.isPrivate,
        isImportant: m.isImportant,
        expiresAt: m.expiresAt,
        createdAt: m.createdAt,
      }));

    res.json(valid);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.post("/chat/conversations/:id/messages", async (req, res) => {
  try {
    const conversationId = Number(req.params.id);
    const {
      content,
      senderId = "me",
      senderName = "You",
      replyToId,
      isPrivate = false,
      isImportant = false,
      expiresInSeconds,
    } = req.body;

    if (!content) return res.status(400).json({ error: "content required" });

    let expiresAt: Date | undefined;
    if (expiresInSeconds) {
      expiresAt = new Date(Date.now() + expiresInSeconds * 1000);
    }

    let replyToContent: string | undefined;
    if (replyToId) {
      const [replyMsg] = await db.select().from(messages).where(eq(messages.id, replyToId));
      replyToContent = replyMsg?.content;
    }

    const [msg] = await db.insert(messages).values({
      conversationId,
      senderId,
      senderName,
      content,
      role: senderId === "me" ? "user" : "assistant",
      status: "sent",
      replyToId,
      replyToContent,
      isPrivate,
      isImportant,
      expiresAt,
    }).returning();

    // Update conversation last message
    await db.update(conversations)
      .set({
        lastMessage: content,
        lastMessageAt: new Date(),
        unreadCount: senderId !== "me" ? 1 : 0,
      })
      .where(eq(conversations.id, conversationId));

    res.status(201).json({
      id: msg.id,
      conversationId: msg.conversationId,
      senderId: msg.senderId,
      senderName: msg.senderName,
      content: msg.content,
      status: msg.status,
      replyToId: msg.replyToId,
      replyToContent: msg.replyToContent,
      isPrivate: msg.isPrivate,
      isImportant: msg.isImportant,
      expiresAt: msg.expiresAt,
      createdAt: msg.createdAt,
    });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.delete("/chat/conversations/:id/messages/:msgId", async (req, res) => {
  try {
    const msgId = Number(req.params.msgId);
    await db.delete(messages).where(eq(messages.id, msgId));
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// --- Contacts ---
router.get("/chat/contacts", async (_req, res) => {
  try {
    const result = await db.select().from(contacts).orderBy(asc(contacts.name));
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.post("/chat/contacts", async (req, res) => {
  try {
    const { name, username, bio } = req.body;
    if (!name || !username) return res.status(400).json({ error: "name and username required" });

    const [contact] = await db.insert(contacts).values({
      name,
      username,
      bio,
      avatarColor: randomAvatarColor(),
      presenceStatus: "online",
    }).returning();

    res.status(201).json(contact);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// --- Profile ---
router.get("/chat/profile", async (_req, res) => {
  try {
    const [p] = await db.select().from(profile);
    if (!p) {
      const [newProfile] = await db.insert(profile).values({
        name: "C-Chat User",
        username: "cchat_user",
        avatarColor: "#7C3AED",
        status: "Available",
        presenceMode: "online",
        notificationsEnabled: true,
        ephemeralDefault: false,
      }).returning();
      return res.json(newProfile);
    }
    res.json(p);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.put("/chat/profile", async (req, res) => {
  try {
    const { name, username, bio, status, presenceMode, notificationsEnabled, ephemeralDefault } = req.body;
    const [existing] = await db.select().from(profile);

    if (!existing) {
      const [newProfile] = await db.insert(profile).values({
        name: name || "C-Chat User",
        username: username || "cchat_user",
        bio,
        status: status || "Available",
        presenceMode: presenceMode || "online",
        notificationsEnabled: notificationsEnabled ?? true,
        ephemeralDefault: ephemeralDefault ?? false,
      }).returning();
      return res.json(newProfile);
    }

    const [updated] = await db.update(profile)
      .set({
        ...(name !== undefined && { name }),
        ...(username !== undefined && { username }),
        ...(bio !== undefined && { bio }),
        ...(status !== undefined && { status }),
        ...(presenceMode !== undefined && { presenceMode }),
        ...(notificationsEnabled !== undefined && { notificationsEnabled }),
        ...(ephemeralDefault !== undefined && { ephemeralDefault }),
      })
      .where(eq(profile.id, existing.id))
      .returning();

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

export default router;
