import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { conversations, messages } from "@workspace/db/schema";
import { eq, asc } from "drizzle-orm";
import { openai } from "@workspace/integrations-openai-ai-server";

const router: IRouter = Router();

// --- AI Conversations ---
router.get("/openai/conversations", async (_req, res) => {
  try {
    const result = await db.select({
      id: conversations.id,
      title: conversations.title,
      createdAt: conversations.createdAt,
    }).from(conversations).orderBy(conversations.createdAt);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.post("/openai/conversations", async (req, res) => {
  try {
    const { title } = req.body;
    if (!title) return res.status(400).json({ error: "title required" });

    const [conv] = await db.insert(conversations).values({
      title,
      name: title,
      avatarColor: "#7C3AED",
    }).returning();

    res.status(201).json({ id: conv.id, title: conv.title, createdAt: conv.createdAt });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.get("/openai/conversations/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [conv] = await db.select().from(conversations).where(eq(conversations.id, id));
    if (!conv) return res.status(404).json({ error: "Not found" });

    const msgs = await db.select().from(messages)
      .where(eq(messages.conversationId, id))
      .orderBy(asc(messages.createdAt));

    res.json({
      id: conv.id,
      title: conv.title,
      createdAt: conv.createdAt,
      messages: msgs.map(m => ({
        id: m.id,
        conversationId: m.conversationId,
        role: m.role,
        content: m.content,
        createdAt: m.createdAt,
      })),
    });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.delete("/openai/conversations/:id", async (req, res) => {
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

router.get("/openai/conversations/:id/messages", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const msgs = await db.select().from(messages)
      .where(eq(messages.conversationId, id))
      .orderBy(asc(messages.createdAt));

    res.json(msgs.map(m => ({
      id: m.id,
      conversationId: m.conversationId,
      role: m.role,
      content: m.content,
      createdAt: m.createdAt,
    })));
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.post("/openai/conversations/:id/messages", async (req, res) => {
  try {
    const convId = Number(req.params.id);
    const { content } = req.body;
    if (!content) return res.status(400).json({ error: "content required" });

    // Save user message
    await db.insert(messages).values({
      conversationId: convId,
      role: "user",
      senderId: "me",
      senderName: "You",
      content,
      status: "sent",
    });

    // Get conversation history
    const history = await db.select().from(messages)
      .where(eq(messages.conversationId, convId))
      .orderBy(asc(messages.createdAt));

    const chatMessages = history.map(m => ({
      role: m.role as "user" | "assistant" | "system",
      content: m.content,
    }));

    // Stream response
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    let fullResponse = "";

    const stream = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 8192,
      messages: [
        {
          role: "system",
          content: "You are C-Chat AI, an intelligent assistant inside a futuristic messaging app called C-Chat. Be helpful, concise, and smart. You can help users draft messages, summarize conversations, suggest replies, or answer questions."
        },
        ...chatMessages,
      ],
      stream: true,
    });

    for await (const chunk of stream) {
      const text = chunk.choices[0]?.delta?.content;
      if (text) {
        fullResponse += text;
        res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
      }
    }

    // Save assistant message
    await db.insert(messages).values({
      conversationId: convId,
      role: "assistant",
      senderId: "ai",
      senderName: "C-AI",
      content: fullResponse,
      status: "sent",
    });

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    res.write(`data: ${JSON.stringify({ error: String(err) })}\n\n`);
    res.end();
  }
});

// --- Smart AI Features ---
router.post("/openai/smart/summarize", async (req, res) => {
  try {
    const { messages: msgs } = req.body;
    if (!msgs || !Array.isArray(msgs)) return res.status(400).json({ error: "messages array required" });

    const conversationText = msgs.map((m: { senderName: string; content: string }) =>
      `${m.senderName}: ${m.content}`
    ).join("\n");

    const response = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 500,
      messages: [
        {
          role: "system",
          content: "You are a smart summarizer for C-Chat, a futuristic messaging app. Summarize conversations in 2-3 concise sentences. Be direct and highlight key points."
        },
        {
          role: "user",
          content: `Summarize this conversation:\n\n${conversationText}`
        }
      ],
    });

    const summary = response.choices[0]?.message?.content ?? "Unable to generate summary.";
    res.json({ summary });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.post("/openai/smart/suggest-replies", async (req, res) => {
  try {
    const { lastMessage, conversationContext } = req.body;
    if (!lastMessage) return res.status(400).json({ error: "lastMessage required" });

    const response = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 300,
      messages: [
        {
          role: "system",
          content: "You are a smart reply suggester for C-Chat. Generate exactly 3 short, natural reply suggestions for the given message. Return ONLY a JSON array of 3 strings, no other text."
        },
        {
          role: "user",
          content: `Context: ${conversationContext || "none"}\nLast message: "${lastMessage}"\n\nGenerate 3 smart reply options as a JSON array.`
        }
      ],
    });

    const raw = response.choices[0]?.message?.content ?? '["Sounds good!", "Got it!", "I\'ll check it out"]';
    let suggestions: string[];
    try {
      suggestions = JSON.parse(raw);
      if (!Array.isArray(suggestions)) suggestions = ["Sounds good!", "Got it!", "Tell me more"];
    } catch {
      suggestions = ["Sounds good!", "Got it!", "Tell me more"];
    }

    res.json({ suggestions: suggestions.slice(0, 3) });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.post("/openai/smart/translate", async (req, res) => {
  try {
    const { text, targetLanguage } = req.body;
    if (!text || !targetLanguage) return res.status(400).json({ error: "text and targetLanguage required" });

    const response = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 500,
      messages: [
        {
          role: "system",
          content: "You are a translator in C-Chat. Translate messages accurately and naturally. Respond with JSON: { \"translation\": \"...\", \"detectedLanguage\": \"...\" }"
        },
        {
          role: "user",
          content: `Translate this to ${targetLanguage}: "${text}"`
        }
      ],
    });

    const raw = response.choices[0]?.message?.content ?? '{}';
    let result: { translation?: string; detectedLanguage?: string };
    try {
      result = JSON.parse(raw);
    } catch {
      result = { translation: raw, detectedLanguage: "unknown" };
    }

    res.json({
      translation: result.translation ?? text,
      detectedLanguage: result.detectedLanguage ?? "unknown",
    });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

export default router;
