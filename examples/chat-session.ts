import { prepareFutureSelfChat, createChatSession } from "../src/index.js";

/**
 * Demonstrates how a multi-turn chat feeds the LLM:
 * - System prompt is sent in full on every request (cached by some providers)
 * - User/assistant history accumulates as normal conversation turns
 */
const prompt = prepareFutureSelfChat(
  {
    birthDate: "1990-05-15",
    birthTime: "14:30",
    timezone: "Asia/Taipei",
    longitude: 121.565,
    gender: "male",
    name: "Alex",
  },
  "aligned",
);

const session = createChatSession(prompt);

// Turn 1 — first message to the LLM
session.appendUserMessage("Who did you become on this path?");

const turn1 = session.toLLMRequest();
console.log("=== Turn 1: LLM Request ===");
console.log(`System length: ${turn1.system.length} chars (full, untruncated)`);
console.log(`Messages: ${turn1.messages.length}`);
console.log("\nOpenAI payload (first message — system is complete):");
console.log(JSON.stringify(session.toOpenAIPayload("gpt-4o"), null, 2));

// Simulate assistant reply, then turn 2
session.appendAssistantMessage(
  "I became someone who stopped fighting my own nature. At 76, I carry a quiet steadiness — not because life was easy, but because I finally learned to move with my chart instead of against it. What do you most want to know about the path ahead?",
);

session.appendUserMessage("What would you have done differently at 36?");

const turn2 = session.toLLMRequest();
console.log("\n=== Turn 2: LLM Request ===");
console.log(`System length: ${turn2.system.length} chars (unchanged — still full)`);
console.log(`Messages: ${turn2.messages.length} (conversation history)`);
console.log(JSON.stringify(session.getMetadata(), null, 2));
