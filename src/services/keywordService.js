export const getKeywords = () =>
  new Promise((resolve) => {
    chrome.storage.local.get(["keywords"], (result) => {
      resolve(result.keywords || []);
    });
  });

export const addKeywords = (raw) =>
  new Promise((resolve) => {
    const keywords = getKeywords();
    const incoming = raw
      .split(",")
      .map((k) => k.trim().toLowerCase())
      .filter((k) => k.length > 0 && !keywords.includes(k));
    if (incoming.length === 0) return resolve(keywords);
    const updated = [...keywords, ...incoming];
    chrome.storage.local.set({ keywords: updated }, () => resolve(updated));
  });

export const removeKeyword = (keyword) =>
  new Promise((resolve) => {
    const keywords = getKeywords();
    const updated = keywords.filter((k) => k !== keyword);
    chrome.storage.local.set({ keywords: updated }, () => resolve(updated));
  });
