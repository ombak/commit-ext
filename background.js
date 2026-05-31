// Proxy AI API calls to bypass CORS (popup cannot call AI APIs directly)
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type !== "AI_API") return false;

  const { provider, model, apiKey, prompt, maxTokens } = message;

  let url, headers, body;

  if (provider === "anthropic") {
    url = "https://api.anthropic.com/v1/messages";
    headers = {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    };
    body = { model, max_tokens: maxTokens, messages: [{ role: "user", content: prompt }] };

  } else if (provider === "gemini") {
    url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    headers = { "Content-Type": "application/json" };
    body = {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: maxTokens },
    };

  } else if (provider === "openai") {
    url = "https://api.openai.com/v1/chat/completions";
    headers = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    };
    body = { model, max_tokens: maxTokens, messages: [{ role: "user", content: prompt }] };

  } else {
    sendResponse({ ok: false, error: `Provider tidak dikenal: ${provider}` });
    return false;
  }

  fetch(url, { method: "POST", headers, body: JSON.stringify(body) })
    .then(async (res) => {
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error?.message || data.error?.errors?.[0]?.message || `HTTP ${res.status}`;
        sendResponse({ ok: false, error: msg });
        return;
      }

      let text;
      if (provider === "anthropic") text = data.content[0].text;
      else if (provider === "gemini") text = data.candidates[0].content.parts[0].text;
      else if (provider === "openai") text = data.choices[0].message.content;

      sendResponse({ ok: true, text });
    })
    .catch((err) => sendResponse({ ok: false, error: err.message }));

  return true;
});
