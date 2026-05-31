import { getAuthToken } from "./authService";
import {
  getActiveProject,
  getProject2Token,
  markQuotaExceeded,
  isQuotaError,
} from "./quotaService";

const BASE_URL = "https://www.googleapis.com/youtube/v3";

const getToken = async () => {
  const project = await getActiveProject();
  return project === 1 ? getAuthToken() : getProject2Token();
};

const requestWithAuth = async (url, options = {}, isRetry = false) => {
  const token = await getToken();
  const response = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  if (response.status === 403 && !isRetry) {
    const body = await response.json().catch(() => ({}));
    if (isQuotaError(403, body)) {
      await markQuotaExceeded();
      return requestWithAuth(url, options, true);
    }
    throw new Error("YouTube API error: 403");
  }

  if (response.status === 204) return true;

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    console.error("YouTube API error body:", JSON.stringify(body, null, 2));
    throw new Error(`YouTube API error: ${response.status}`);
  }

  return response.json();
};

const fetchWithAuth = async (endpoint, params = {}) => {
  const url = new URL(`${BASE_URL}${endpoint}`);
  Object.entries(params).forEach(([k, v]) => url.searchParams.append(k, v));
  return requestWithAuth(url.toString());
};

// Get the authenticated user's channel
export const getMyChannel = async () => {
  const data = await fetchWithAuth("/channels", {
    part: "snippet,statistics",
    mine: true,
  });
  return data.items?.[0] || null;
};

const getUploadsPlaylistId = async () => {
  const stored = await new Promise((resolve) =>
    chrome.storage.local.get(["uploadsPlaylistId"], (r) =>
      resolve(r.uploadsPlaylistId || null),
    ),
  );
  if (stored) return stored;

  const data = await fetchWithAuth("/channels", {
    part: "contentDetails",
    mine: true,
  });
  const id = data.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
  if (id) chrome.storage.local.set({ uploadsPlaylistId: id });
  return id;
};

// Get videos from the channel (uses playlistItems — 1 unit vs 100 units for /search)
export const getChannelVideos = async (pageToken = "") => {
  const playlistId = await getUploadsPlaylistId();
  const data = await fetchWithAuth("/playlistItems", {
    part: "snippet",
    playlistId,
    maxResults: 10,
    ...(pageToken && { pageToken }),
  });

  // Normalize to match the /search response shape expected by CommentManager
  const normalizedItems = (data.items || [])
    .filter((item) => item.snippet?.resourceId?.videoId)
    .map((item) => ({
      id: { videoId: item.snippet.resourceId.videoId },
      snippet: item.snippet,
    }));

  return { ...data, items: normalizedItems };
};

// Get comments for a video
export const getVideoComments = async (videoId, pageToken = "") => {
  return fetchWithAuth("/commentThreads", {
    part: "snippet,replies",
    videoId,
    maxResults: 50,
    order: "time",
    ...(pageToken && { pageToken }),
  });
};

// Reply to a comment
export const replyToComment = async (parentId, text) => {
  return requestWithAuth(`${BASE_URL}/comments?part=snippet`, {
    method: "POST",
    body: JSON.stringify({ snippet: { parentId, textOriginal: text } }),
  });
};

// Delete a comment
export const deleteComment = async (commentId) => {
  return requestWithAuth(`${BASE_URL}/comments?id=${commentId}`, {
    method: "DELETE",
  });
};

// Get video details with statistics (including comment count)
export const getVideoDetails = async (videoIds) => {
  const data = await fetchWithAuth("/videos", {
    part: "statistics",
    id: videoIds.join(","),
  });
  return data.items || [];
};
