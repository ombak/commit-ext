const callClaude = (payload) => {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(
      {
        type: "CLAUDE_API",
        apiKey: import.meta.env.VITE_CLAUDE_API_KEY,
        payload,
      },
      (response) => {
        if (chrome.runtime.lastError) {
          return reject(new Error(chrome.runtime.lastError.message));
        }
        if (!response.ok) {
          return reject(new Error(`Claude API error: ${response.error}`));
        }
        resolve(response.data);
      },
    );
  });
};

export const categorizeComment = async (commentText, categories) => {
  const categoryNames = categories.map((c) => c.name).join(", ");

  const data = await callClaude({
    model: "claude-sonnet-4-20250514",
    max_tokens: 100,
    messages: [
      {
        role: "user",
        content: `You are an assistant that helps categorize YouTube comments.

Available categories: ${categoryNames}

Comment: "${commentText}"

Determine the most appropriate category for the comment above.
Reply ONLY with the name of one of the available categories, with no additional explanation.
If none of the categories fit, reply "None".`,
      },
    ],
  });

  return data.content[0].text.trim();
};

export const detectJudolComments = async (comments) => {
  if (comments.length === 0) return [];

  const commentList = comments
    .map((c) => {
      const text = c.snippet.topLevelComment.snippet.textDisplay;
      return `ID: ${c.id}\nText: ${text}`;
    })
    .join("\n\n");

  const data = await callClaude({
    model: "claude-sonnet-4-20250514",
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: `You are a content moderation assistant for a YouTube channel. Your task is to identify comments that promote or contain online gambling (judol / judi online) content.

Gambling-related indicators include: slot games, casino, betting, jackpot, scatter, maxwin, gacor, JP, RTP, links to gambling sites, referral codes for gambling platforms, or any promotional text for gambling services. This includes comments in Indonesian, English, or any mixed language.

Below is a list of comments with their IDs:

${commentList}

Return ONLY a valid JSON array of the IDs that contain gambling/judol content. Example: ["id1", "id2"]
If none are found, return an empty array: []
No explanation, no markdown, just the JSON array.`,
      },
    ],
  });

  const raw = data.content[0].text.trim();
  return JSON.parse(raw);
};

export const detectToxicComments = async (comments) => {
  if (comments.length === 0) return {};

  const commentList = comments
    .map((c) => {
      const text = c.snippet.topLevelComment.snippet.textDisplay;
      return `ID: ${c.id}\nText: ${text}`;
    })
    .join("\n\n");

  const data = await callClaude({
    model: "claude-sonnet-4-20250514",
    max_tokens: 2048,
    messages: [
      {
        role: "user",
        content: `You are a content moderation AI for a YouTube channel. Analyze each comment and detect toxic content.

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
      },
    ],
  });

  const raw = data.content[0].text.trim();
  return JSON.parse(raw);
};

export const generateSmartReplies = async (commentText) => {
  const data = await callClaude({
    model: "claude-sonnet-4-20250514",
    max_tokens: 512,
    messages: [
      {
        role: "user",
        content: `You are helping a YouTube content creator reply to comments on their channel.

Comment: "${commentText}"

Generate exactly 3 natural reply options that:
- Match the language used in the comment (Indonesian, English, or mixed — follow the commenter's language)
- Automatically match the appropriate tone based on context (warm for compliments, helpful for questions, playful for casual comments, etc.)
- Are concise (1-2 sentences each)
- Sound authentic and human, not robotic or corporate
- Offer meaningfully different approaches or angles

Return ONLY a valid JSON array of exactly 3 strings. No explanation, no markdown, no code blocks.
Example: ["Reply 1", "Reply 2", "Reply 3"]`,
      },
    ],
  });

  const raw = data.content[0].text.trim();
  return JSON.parse(raw);
};

export const categorizeAllComments = async (comments, categories) => {
  const results = {};

  for (const comment of comments) {
    const commentText = comment.snippet.topLevelComment.snippet.textDisplay;
    const commentId = comment.id;
    try {
      const category = await categorizeComment(commentText, categories);
      results[commentId] = category;
    } catch (err) {
      console.error(`Failed to categorize comment ${commentId}:`, err);
      results[commentId] = "Error";
    }
  }

  return results;
};
