export const getKeywords = () =>
  new Promise((resolve) => {
    chrome.storage.local.get(["keywords"], (result) => {
      resolve(result.keywords || []);
    });
  });

export const addKeywords = async (raw) => {
  const keywords = await getKeywords();
  const incoming = raw
    .split(",")
    .map((k) => k.trim().toLowerCase())
    .filter((k) => k.length > 0 && !keywords.includes(k));
  if (incoming.length === 0) return keywords;
  const updated = [...keywords, ...incoming];
  return new Promise((resolve) =>
    chrome.storage.local.set({ keywords: updated }, () => resolve(updated))
  );
};

export const removeKeyword = async (keyword) => {
  const keywords = await getKeywords();
  const updated = keywords.filter((k) => k !== keyword);
  return new Promise((resolve) =>
    chrome.storage.local.set({ keywords: updated }, () => resolve(updated))
  );
};
