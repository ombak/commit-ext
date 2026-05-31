// Open side panel when extension icon is clicked
chrome.action.onClicked.addListener((tab) => {
  chrome.sidePanel.open({ tabId: tab.id });
});

// Set side panel behavior
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });

// Proxy Claude API calls to bypass CORS (side panel cannot call external APIs directly)
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type !== "CLAUDE_API") return false;

  fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": message.apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    },
    body: JSON.stringify(message.payload),
  })
    .then(async (res) => {
      const data = await res.json();
      if (!res.ok) {
        sendResponse({ ok: false, error: data.error?.message || `HTTP ${res.status}` });
      } else {
        sendResponse({ ok: true, data });
      }
    })
    .catch((err) => sendResponse({ ok: false, error: err.message }));

  return true; // keep message channel open for async response
});
