const AI_SETTINGS_KEY = "aiSettings";

export const AI_PROVIDERS = [
  {
    id: "anthropic",
    name: "Anthropic (Claude)",
    keyLabel: "API Key",
    keyUrl: "https://console.anthropic.com/settings/keys",
    models: [
      { id: "claude-sonnet-4-6", name: "Claude Sonnet 4.6 (Recommended)" },
      { id: "claude-opus-4-8", name: "Claude Opus 4.8 (Most Capable)" },
      { id: "claude-haiku-4-5-20251001", name: "Claude Haiku 4.5 (Fastest)" },
    ],
  },
  {
    id: "gemini",
    name: "Google Gemini",
    keyLabel: "API Key",
    keyUrl: "https://aistudio.google.com/app/apikey",
    models: [
      { id: "gemini-2.0-flash", name: "Gemini 2.0 Flash (Recommended)" },
      { id: "gemini-1.5-flash", name: "Gemini 1.5 Flash" },
      { id: "gemini-1.5-pro", name: "Gemini 1.5 Pro" },
    ],
  },
  {
    id: "openai",
    name: "OpenAI (GPT)",
    keyLabel: "API Key",
    keyUrl: "https://platform.openai.com/api-keys",
    models: [
      { id: "gpt-4o-mini", name: "GPT-4o Mini (Recommended)" },
      { id: "gpt-4o", name: "GPT-4o" },
    ],
  },
];

export const DEFAULT_AI_SETTINGS = {
  provider: "anthropic",
  model: "claude-sonnet-4-6",
  apiKey: "",
};

export const getAISettings = () =>
  new Promise((resolve) =>
    chrome.storage.local.get([AI_SETTINGS_KEY], (result) =>
      resolve(result[AI_SETTINGS_KEY] || DEFAULT_AI_SETTINGS)
    )
  );

export const saveAISettings = (settings) =>
  new Promise((resolve) =>
    chrome.storage.local.set({ [AI_SETTINGS_KEY]: settings }, resolve)
  );
