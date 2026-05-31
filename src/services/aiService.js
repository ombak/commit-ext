import { getAISettings } from "./aiSettingsService";

const isCreditError = (err) => {
  const msg = err?.message?.toLowerCase() || "";
  return (
    msg.includes("credit balance") ||
    msg.includes("insufficient_quota") ||
    msg.includes("exceeded your current quota") ||
    msg.includes("billing_hard_limit_reached") ||
    msg.includes("too low to access")
  );
};

const callAI = async (prompt, maxTokens = 1024) => {
  const { provider, model, apiKey } = await getAISettings();

  console.log("[AI] callAI →", { provider, model, hasKey: !!apiKey, maxTokens });

  if (!apiKey) {
    console.warn("[AI] API key belum dikonfigurasi.");
    throw new Error("API key belum dikonfigurasi. Silakan atur di Settings.");
  }

  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(
      { type: "AI_API", provider, model, apiKey, prompt, maxTokens },
      (response) => {
        if (chrome.runtime.lastError) {
          console.error("[AI] runtime.lastError:", chrome.runtime.lastError.message);
          return reject(new Error(chrome.runtime.lastError.message));
        }
        if (!response) {
          console.error("[AI] Tidak ada response dari background script.");
          return reject(new Error("Tidak ada response dari background script."));
        }
        if (!response.ok) {
          console.error("[AI] API error:", response.error);
          return reject(new Error(`AI error: ${response.error}`));
        }
        console.log("[AI] Response OK, panjang teks:", response.text?.length);
        resolve(response.text);
      }
    );
  });
};

export const categorizeComment = async (commentText, categories) => {
  const categoryNames = categories.map((c) => c.name).join(", ");
  try {
    const text = await callAI(
      `You are an assistant that helps categorize YouTube comments.

Available categories: ${categoryNames}

Comment: "${commentText}"

Determine the most appropriate category for the comment above.
Reply ONLY with the name of one of the available categories, with no additional explanation.
If none of the categories fit, reply "None".`,
      100
    );
    return text.trim();
  } catch (err) {
    if (isCreditError(err)) return "None";
    throw err;
  }
};

export const detectJudolComments = async (comments) => {
  if (comments.length === 0) return [];
  const commentList = comments
    .map((c) => `ID: ${c.id}\nText: ${c.snippet.topLevelComment.snippet.textDisplay}`)
    .join("\n\n");
  try {
    const text = await callAI(
      `You are a content moderation assistant for a YouTube channel. Your task is to identify comments that promote or contain online gambling (judol / judi online) content.

Gambling-related indicators include: slot games, casino, betting, jackpot, scatter, maxwin, gacor, JP, RTP, links to gambling sites, referral codes for gambling platforms, or any promotional text for gambling services. This includes comments in Indonesian, English, or any mixed language.

Below is a list of comments with their IDs:

${commentList}

Return ONLY a valid JSON array of the IDs that contain gambling/judol content. Example: ["id1", "id2"]
If none are found, return an empty array: []
No explanation, no markdown, just the JSON array.`,
      1024
    );
    return JSON.parse(text.trim());
  } catch (err) {
    if (isCreditError(err)) return [];
    throw err;
  }
};

export const detectToxicComments = async (comments) => {
  if (comments.length === 0) return {};
  const commentList = comments
    .map((c) => `ID: ${c.id}\nText: ${c.snippet.topLevelComment.snippet.textDisplay}`)
    .join("\n\n");
  try {
    const text = await callAI(
      `You are a content moderation AI for a YouTube channel. Analyze each comment and detect toxic content.

Toxic types:
- "spam": Promotional spam, repetitive messages, irrelevant links, self-promotion
- "judol": Online gambling (judi online) — slots, casino, betting, jackpot, scatter, maxwin, gacor, RTP, gambling site links
- "sara": Racism, religious intolerance, ethnic/regional discrimination (SARA = Suku, Agama, Ras, Antargolongan)
- "hate_speech": Hate speech, harassment, threats, or highly offensive language targeting individuals or groups

Comments:

${commentList}

Return ONLY a valid JSON object mapping comment IDs to their toxic type. Include only toxic comments.
Example: {"id1": "spam", "id2": "judol", "id3": "hate_speech"}
If none found, return: {}
No explanation, no markdown, just the JSON object.`,
      2048
    );
    return JSON.parse(text.trim());
  } catch (err) {
    if (isCreditError(err)) return {};
    throw err;
  }
};

export const generateSmartReplies = async (commentText) => {
  console.log("[AI] generateSmartReplies → comment:", commentText.slice(0, 80));
  try {
    const text = await callAI(
      `You are helping a YouTube content creator reply to comments on their channel.

Comment: "${commentText}"

Generate exactly 3 natural reply options that:
- Match the language used in the comment (Indonesian, English, or mixed — follow the commenter's language)
- Automatically match the appropriate tone based on context (warm for compliments, helpful for questions, playful for casual comments, etc.)
- Are concise (1-2 sentences each)
- Sound authentic and human, not robotic or corporate
- Offer meaningfully different approaches or angles

Return ONLY a valid JSON array of exactly 3 strings. No explanation, no markdown, no code blocks.
Example: ["Reply 1", "Reply 2", "Reply 3"]`,
      512
    );
    const parsed = JSON.parse(text.trim());
    console.log("[AI] generateSmartReplies → parsed:", parsed);
    return parsed;
  } catch (err) {
    if (isCreditError(err)) {
      console.warn("[AI] Credit habis, smart reply diabaikan.");
      return [];
    }
    console.error("[AI] generateSmartReplies error:", err.message);
    throw err;
  }
};

export const categorizeAllComments = async (comments, categories) => {
  const results = {};
  for (const comment of comments) {
    const commentText = comment.snippet.topLevelComment.snippet.textDisplay;
    try {
      results[comment.id] = await categorizeComment(commentText, categories);
    } catch (err) {
      console.error(`Failed to categorize comment ${comment.id}:`, err);
      results[comment.id] = "Error";
    }
  }
  return results;
};
