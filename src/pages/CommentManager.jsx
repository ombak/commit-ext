import { useState, useEffect } from "react";
import { decodeHtml } from "../utils/decodeHtml";
import {
  getChannelVideos,
  getVideoComments,
  replyToComment,
  deleteComment,
  getVideoDetails,
} from "../services/youtubeService";
import {
  categorizeAllComments,
  detectToxicComments,
  generateSmartReplies,
} from "../services/aiService";
import {
  getCategories,
  assignCategory,
  unassignCategory,
  getAllCommentCategories,
} from "../services/categoryService";
import { getKeywords } from "../services/keywordService";
import {
  Trash2,
  Reply,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  Sparkles,
  Tag,
  Search,
  MessageSquareText,
  CalendarDays,
  ThumbsUp,
  Shield,
  X,
  EllipsisVertical,
  ShieldOff,
  SquareCheck,
  Filter,
} from "lucide-react";

const COMMENT_CACHE_TTL = 30 * 60 * 1000;

const getCachedComments = (videoId) =>
  new Promise((resolve) => {
    chrome.storage.local.get(["commentCache"], (result) => {
      const entry = (result.commentCache || {})[videoId];
      if (entry && Date.now() - entry.timestamp < COMMENT_CACHE_TTL) {
        resolve(entry);
      } else {
        resolve(null);
      }
    });
  });

const setCachedComments = (videoId, items, nextPageToken) =>
  new Promise((resolve) => {
    chrome.storage.local.get(["commentCache"], (result) => {
      const cache = result.commentCache || {};
      cache[videoId] = { items, nextPageToken, timestamp: Date.now() };
      chrome.storage.local.set({ commentCache: cache }, resolve);
    });
  });

const invalidateCommentCache = (videoId) =>
  new Promise((resolve) => {
    chrome.storage.local.get(["commentCache"], (result) => {
      const cache = result.commentCache || {};
      delete cache[videoId];
      chrome.storage.local.set({ commentCache: cache }, resolve);
    });
  });

const AI_DAILY_LIMIT = 5;
const AI_SMART_REPLY_LIMIT = 15;

const getAIUsage = () =>
  new Promise((resolve) => {
    chrome.storage.local.get(["aiUsage"], (result) => {
      const today = new Date().toISOString().slice(0, 10);
      const stored = result.aiUsage;
      if (!stored || stored.date !== today) {
        resolve({ date: today, categorize: 0, detectToxic: 0, smartReply: 0 });
      } else {
        resolve({ smartReply: 0, ...stored });
      }
    });
  });

const incrementAIUsage = (type) =>
  new Promise((resolve) => {
    getAIUsage().then((usage) => {
      usage[type] = (usage[type] || 0) + 1;
      chrome.storage.local.set({ aiUsage: usage }, () => resolve(usage));
    });
  });

const VIDEO_CACHE_TTL = 60 * 60 * 1000;

const getCachedVideoList = () =>
  new Promise((resolve) => {
    chrome.storage.local.get(["videoListCache"], (result) => {
      const entry = result.videoListCache;
      if (entry && Date.now() - entry.timestamp < VIDEO_CACHE_TTL) {
        resolve(entry);
      } else {
        resolve(null);
      }
    });
  });

const setCachedVideoList = (items, nextPageToken, totalCount) =>
  new Promise((resolve) => {
    chrome.storage.local.set(
      {
        videoListCache: {
          items,
          nextPageToken,
          totalCount,
          timestamp: Date.now(),
        },
      },
      resolve,
    );
  });

function CommentManager() {
  const [videos, setVideos] = useState([]);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [comments, setComments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [commentCategories, setCommentCategories] = useState({});
  const [loadingVideos, setLoadingVideos] = useState(true);
  const [loadingComments, setLoadingComments] = useState(false);
  const [loadingAI, setLoadingAI] = useState(false);
  const [replyText, setReplyText] = useState({});
  const [expandedReplies, setExpandedReplies] = useState({});
  const [showCategoryPicker, setShowCategoryPicker] = useState({});
  const [error, setError] = useState(null);
  const [videoSearch, setVideoSearch] = useState("");
  const [nextPageToken, setNextPageToken] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [totalVideoCount, setTotalVideoCount] = useState(0);
  const [showActionMenu, setShowActionMenu] = useState(false);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState("all");
  const [toxicComments, setToxicComments] = useState({});
  const [loadingToxic, setLoadingToxic] = useState(false);
  const [showToxicOnly, setShowToxicOnly] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedComments, setSelectedComments] = useState(new Set());
  const [commentNextPageToken, setCommentNextPageToken] = useState(null);
  const [loadingMoreComments, setLoadingMoreComments] = useState(false);
  const [aiUsage, setAiUsage] = useState({ categorize: 0, detectToxic: 0, smartReply: 0 });
  const [smartReplySuggestions, setSmartReplySuggestions] = useState(null);
  const [loadingSmartReply, setLoadingSmartReply] = useState(null);
  const [keywords, setKeywords] = useState([]);
  const [showKeywordOnly, setShowKeywordOnly] = useState(false);

  // Sync keywords from storage whenever storage changes
  useEffect(() => {
    const onStorageChange = (changes) => {
      if (changes.keywords) setKeywords(changes.keywords.newValue || []);
    };
    chrome.storage.onChanged.addListener(onStorageChange);
    return () => chrome.storage.onChanged.removeListener(onStorageChange);
  }, []);

  // Fetch videos & categories
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [videoCache, categoriesData, commentCategoriesData, initialAiUsage, initialKeywords] =
          await Promise.all([
            getCachedVideoList(),
            getCategories(),
            getAllCommentCategories(),
            getAIUsage(),
            getKeywords(),
          ]);

        if (videoCache) {
          setVideos(videoCache.items);
          setNextPageToken(videoCache.nextPageToken);
          setTotalVideoCount(videoCache.totalCount);
        } else {
          const videosData = await getChannelVideos();
          const videoItems = videosData.items || [];
          const videoIds = videoItems.map((v) => v.id.videoId);
          const videoDetails = await getVideoDetails(videoIds);
          const videosWithStats = videoItems.map((video) => {
            const detail = videoDetails.find((d) => d.id === video.id.videoId);
            return { ...video, statistics: detail?.statistics || {} };
          });
          const total =
            videosData.pageInfo?.totalResults || videoItems.length;
          setVideos(videosWithStats);
          setNextPageToken(videosData.nextPageToken || null);
          setTotalVideoCount(total);
          await setCachedVideoList(
            videosWithStats,
            videosData.nextPageToken || null,
            total,
          );
        }

        setCategories(categoriesData);
        setCommentCategories(commentCategoriesData);
        setAiUsage(initialAiUsage);
        setKeywords(initialKeywords);
      } catch (err) {
        setError("Failed to fetch data.");
        console.error(err);
      } finally {
        setLoadingVideos(false);
      }
    };
    fetchData();
  }, []);

  const loadMoreVideos = async () => {
    if (!nextPageToken || loadingMore) return;
    setLoadingMore(true);
    try {
      const data = await getChannelVideos(nextPageToken);
      const newItems = data.items || [];
      const videoIds = newItems.map((v) => v.id.videoId);
      const videoDetails = await getVideoDetails(videoIds);
      const newVideosWithStats = newItems.map((video) => {
        const detail = videoDetails.find((d) => d.id === video.id.videoId);
        return { ...video, statistics: detail?.statistics || {} };
      });
      setVideos((prev) => [...prev, ...newVideosWithStats]);
      setNextPageToken(data.nextPageToken || null);
    } catch (err) {
      setError("Failed to load more videos.");
      console.error(err);
    } finally {
      setLoadingMore(false);
    }
  };

  // Fetch comments when video selected
  const handleSelectVideo = async (video) => {
    setSelectedVideo(video);
    setLoadingComments(true);
    setComments([]);
    setCommentNextPageToken(null);
    setSelectedCategoryFilter("all");
    setToxicComments({});
    setShowToxicOnly(false);
    setSelectionMode(false);
    setSelectedComments(new Set());
    setSmartReplySuggestions(null);
    setLoadingSmartReply(null);
    setShowKeywordOnly(false);
    try {
      const videoId = video.id.videoId;
      const cached = await getCachedComments(videoId);
      if (cached) {
        setComments(cached.items);
        setCommentNextPageToken(cached.nextPageToken);
      } else {
        const data = await getVideoComments(videoId);
        const items = data.items || [];
        const token = data.nextPageToken || null;
        setComments(items);
        setCommentNextPageToken(token);
        await setCachedComments(videoId, items, token);
      }
    } catch (err) {
      setError("Failed to fetch comments.");
      console.error(err);
    } finally {
      setLoadingComments(false);
    }
  };

  const loadMoreComments = async () => {
    if (!commentNextPageToken || loadingMoreComments) return;
    setLoadingMoreComments(true);
    try {
      const videoId = selectedVideo.id.videoId;
      const data = await getVideoComments(videoId, commentNextPageToken);
      const newItems = data.items || [];
      const token = data.nextPageToken || null;
      const merged = [...comments, ...newItems];
      setComments(merged);
      setCommentNextPageToken(token);
      await setCachedComments(videoId, merged, token);
    } catch (err) {
      setError("Failed to load more comments.");
      console.error(err);
    } finally {
      setLoadingMoreComments(false);
    }
  };

  // Handle reply
  const handleReply = async (commentId) => {
    const text = replyText[commentId];
    if (!text?.trim()) return;
    try {
      await replyToComment(commentId, text);
      setReplyText((prev) => ({ ...prev, [commentId]: "" }));
      await invalidateCommentCache(selectedVideo.id.videoId);
      await handleSelectVideo(selectedVideo);
    } catch (err) {
      setError("Failed to post reply.");
      console.error(err);
    }
  };

  // Handle delete
  const handleDelete = async (commentId) => {
    if (!confirm("Are you sure you want to delete this comment?")) return;
    try {
      await deleteComment(commentId);
      const newComments = comments.filter((c) => c.id !== commentId);
      setComments(newComments);
      await setCachedComments(selectedVideo.id.videoId, newComments, commentNextPageToken);
    } catch (err) {
      setError("Failed to delete comment.");
      console.error(err);
    }
  };

  // Toggle replies
  const toggleReplies = (commentId) => {
    setExpandedReplies((prev) => ({ ...prev, [commentId]: !prev[commentId] }));
  };

  // Manual category assign
  const handleAssignCategory = async (commentId, categoryId) => {
    try {
      await assignCategory(commentId, categoryId);
      setCommentCategories((prev) => ({ ...prev, [commentId]: categoryId }));
      setShowCategoryPicker((prev) => ({ ...prev, [commentId]: false }));
    } catch (err) {
      setError("Failed to assign category.");
      console.error(err);
    }
  };

  const handleUnassignCategory = async (commentId) => {
    try {
      await unassignCategory(commentId);
      setCommentCategories((prev) => {
        const updated = { ...prev };
        delete updated[commentId];
        return updated;
      });
      setShowCategoryPicker((prev) => ({ ...prev, [commentId]: false }));
    } catch (err) {
      setError("Failed to remove category.");
      console.error(err);
    }
  };

  // AI categorize all comments
  const handleAICategorize = async () => {
    if (categories.length === 0) {
      setError("Please add a category first on the Categories page.");
      return;
    }
    if (aiUsage.categorize >= AI_DAILY_LIMIT) {
      setError(`AI Categorize limit reached (${AI_DAILY_LIMIT}/day). Resets tomorrow.`);
      return;
    }
    setLoadingAI(true);
    setError(null);
    try {
      const updatedUsage = await incrementAIUsage("categorize");
      setAiUsage(updatedUsage);
      const results = await categorizeAllComments(comments, categories);
      // Match AI result to category id
      const newCommentCategories = { ...commentCategories };
      for (const [commentId, categoryName] of Object.entries(results)) {
        const matched = categories.find(
          (c) => c.name.toLowerCase() === categoryName.toLowerCase(),
        );
        if (matched) {
          await assignCategory(commentId, matched.id);
          newCommentCategories[commentId] = matched.id;
        }
      }
      setCommentCategories(newCommentCategories);
    } catch (err) {
      setError("AI categorization failed.");
      console.error(err);
    } finally {
      setLoadingAI(false);
    }
  };

  const handleDetectToxic = async () => {
    if (comments.length === 0) return;
    if (aiUsage.detectToxic >= AI_DAILY_LIMIT) {
      setError(`Detect Toxic limit reached (${AI_DAILY_LIMIT}/day). Resets tomorrow.`);
      return;
    }
    setLoadingToxic(true);
    setError(null);
    try {
      const updatedUsage = await incrementAIUsage("detectToxic");
      setAiUsage(updatedUsage);
      const result = await detectToxicComments(comments);
      setToxicComments(result);
      const count = Object.keys(result).length;
      if (count === 0) setError("No toxic comments detected.");
      else setShowToxicOnly(true);
    } catch (err) {
      setError("Failed to detect toxic comments.");
      console.error(err);
    } finally {
      setLoadingToxic(false);
    }
  };

  const handleDeleteToxic = async () => {
    const toxicIds = Object.keys(toxicComments);
    if (toxicIds.length === 0) return;
    if (!confirm(`Delete ${toxicIds.length} toxic comment(s)?`)) return;
    for (const id of toxicIds) {
      try {
        await deleteComment(id);
      } catch (err) {
        console.error(`Failed to delete comment ${id}:`, err);
      }
    }
    const newComments = comments.filter((c) => !toxicIds.includes(c.id));
    setComments(newComments);
    await setCachedComments(selectedVideo.id.videoId, newComments, commentNextPageToken);
    setToxicComments({});
    setShowToxicOnly(false);
  };

  const toggleSelectionMode = () => {
    if (selectionMode) {
      setSelectionMode(false);
      setSelectedComments(new Set());
    } else {
      setSelectionMode(true);
      if (showToxicOnly) {
        const preSelected = comments
          .filter((c) => toxicComments[c.id])
          .map((c) => c.id);
        setSelectedComments(new Set(preSelected));
      }
    }
  };

  const toggleSelectComment = (commentId) => {
    setSelectedComments((prev) => {
      const next = new Set(prev);
      if (next.has(commentId)) next.delete(commentId);
      else next.add(commentId);
      return next;
    });
  };

  const handleDeleteSelected = async () => {
    if (selectedComments.size === 0) return;
    if (!confirm(`Delete ${selectedComments.size} selected comment(s)?`)) return;
    const ids = [...selectedComments];
    for (const id of ids) {
      try {
        await deleteComment(id);
      } catch (err) {
        console.error(`Failed to delete comment ${id}:`, err);
      }
    }
    const newComments = comments.filter((c) => !ids.includes(c.id));
    setComments(newComments);
    await setCachedComments(selectedVideo.id.videoId, newComments, commentNextPageToken);
    setToxicComments((prev) => {
      const next = { ...prev };
      ids.forEach((id) => delete next[id]);
      return next;
    });
    setSelectedComments(new Set());
    setSelectionMode(false);
  };

  const handleSmartReply = async (comment) => {
    const commentId = comment.id;
    console.log("[SmartReply] Dipanggil untuk comment:", commentId);

    if (aiUsage.smartReply >= AI_SMART_REPLY_LIMIT) {
      console.warn("[SmartReply] Limit harian tercapai:", aiUsage.smartReply, "/", AI_SMART_REPLY_LIMIT);
      setError(`Smart Reply limit reached (${AI_SMART_REPLY_LIMIT}/day). Resets tomorrow.`);
      return;
    }
    if (smartReplySuggestions?.commentId === commentId) {
      setSmartReplySuggestions(null);
      return;
    }
    setLoadingSmartReply(commentId);
    setSmartReplySuggestions(null);
    setError(null);
    try {
      const updatedUsage = await incrementAIUsage("smartReply");
      setAiUsage(updatedUsage);
      const commentText = decodeHtml(comment.snippet.topLevelComment.snippet.textDisplay);
      console.log("[SmartReply] Memanggil AI untuk teks:", commentText.slice(0, 80));
      const suggestions = await generateSmartReplies(commentText);
      console.log("[SmartReply] Suggestions diterima:", suggestions);
      if (!suggestions || suggestions.length === 0) {
        console.warn("[SmartReply] Suggestions kosong, kemungkinan credit habis.");
        return;
      }
      setSmartReplySuggestions({ commentId, suggestions });
    } catch (err) {
      console.error("[SmartReply] Error:", err.message);
      setError("Failed to generate reply suggestions.");
    } finally {
      setLoadingSmartReply(null);
    }
  };

  const matchesKeyword = (text) => {
    if (keywords.length === 0) return null;
    const lower = text.toLowerCase();
    return keywords.find((kw) => lower.includes(kw)) || null;
  };

  const keywordMatchCount = keywords.length > 0
    ? comments.filter((c) =>
        matchesKeyword(decodeHtml(c.snippet.topLevelComment.snippet.textDisplay))
      ).length
    : 0;

  const handleDeleteKeywordMatches = async () => {
    const matching = comments.filter((c) =>
      matchesKeyword(decodeHtml(c.snippet.topLevelComment.snippet.textDisplay))
    );
    if (matching.length === 0) return;
    if (!confirm(`Delete ${matching.length} keyword-matching comment(s)?`)) return;
    const ids = matching.map((c) => c.id);
    for (const id of ids) {
      try {
        await deleteComment(id);
      } catch (err) {
        console.error(`Failed to delete comment ${id}:`, err);
      }
    }
    const newComments = comments.filter((c) => !ids.includes(c.id));
    setComments(newComments);
    await setCachedComments(selectedVideo.id.videoId, newComments, commentNextPageToken);
    setShowKeywordOnly(false);
  };

  const selectAllVisible = () => {
    const visible = comments.filter((comment) => {
      const text = decodeHtml(comment.snippet.topLevelComment.snippet.textDisplay);
      const categoryMatch =
        selectedCategoryFilter === "all"
          ? true
          : commentCategories[comment.id] === selectedCategoryFilter;
      const toxicMatch = showToxicOnly ? !!toxicComments[comment.id] : true;
      const keywordMatch = showKeywordOnly ? !!matchesKeyword(text) : true;
      return categoryMatch && toxicMatch && keywordMatch;
    });
    setSelectedComments(new Set(visible.map((c) => c.id)));
  };

  const getToxicColor = (type) => {
    switch (type) {
      case "spam":
        return { bg: "#fef3c7", text: "#92400e", label: "Spam" };
      case "judol":
        return { bg: "#fee2e2", text: "#991b1b", label: "Judol" };
      case "sara":
        return { bg: "#ede9fe", text: "#5b21b6", label: "SARA" };
      case "hate_speech":
        return { bg: "#fce7f3", text: "#9d174d", label: "Hate Speech" };
      default:
        return { bg: "#f1f5f9", text: "#475569", label: type };
    }
  };

  // Get category by id
  const getCategoryById = (categoryId) => {
    return categories.find((c) => c.id === categoryId) || null;
  };

  if (loadingVideos) {
    return (
      <div className="flex items-center justify-center h-full p-4">
        <p className="text-gray-500">Loading videos...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {error && (
        <div className="bg-red-50 text-red-500 text-sm p-3 mx-4 mt-4 rounded-lg">
          {error}
        </div>
      )}

      {/* Video List */}
      {!selectedVideo ? (
        <div className="p-4">
          <h2 className="text-lg font-bold text-gray-800 mb-3">
            Videos{" "}
            <span className="text-sm font-normal text-gray-400">
              ({totalVideoCount})
            </span>
          </h2>
          <div className="relative mb-4">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              value={videoSearch}
              onChange={(e) => setVideoSearch(e.target.value)}
              placeholder="Search videos..."
              className="w-full text-sm border border-gray-200 rounded-lg pl-8 pr-3 py-2 focus:outline-none focus:border-red-400"
            />
          </div>
          <div className="flex flex-col gap-3">
            {videos
              .filter((video) =>
                video.snippet.title
                  .toLowerCase()
                  .includes(videoSearch.toLowerCase()),
              )
              .map((video) => (
                <button
                  key={video.id.videoId}
                  onClick={() => handleSelectVideo(video)}
                  className="flex items-center gap-4 bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition text-left"
                >
                  <img
                    src={video.snippet.thumbnails.default.url}
                    alt={video.snippet.title}
                    className="w-20 h-14 rounded-lg object-cover flex-shrink-0"
                  />

                  <div className="flex-1 min-w-0">
                    <p className="text-base font-medium text-gray-800 truncate">
                      {video.snippet.title}
                    </p>
                    <div className="flex items-center gap-3 mt-1">
                      <p className="text-xs text-gray-500 flex items-center gap-1">
                        <CalendarDays size={12} />
                        {new Date(video.snippet.publishedAt).toLocaleDateString(
                          "en-GB",
                          { day: "2-digit", month: "short", year: "numeric" },
                        )}
                      </p>
                      <p className="text-xs text-gray-500 flex items-center gap-1">
                        <MessageSquareText size={12} />{" "}
                        {parseInt(
                          video.statistics?.commentCount || 0,
                        ).toLocaleString()}{" "}
                        comments
                      </p>
                      <p className="text-xs text-gray-500 flex items-center gap-1">
                        <ThumbsUp size={12} />{" "}
                        {parseInt(
                          video.statistics?.likeCount || 0,
                        ).toLocaleString()}{" "}
                        likes
                      </p>
                    </div>
                  </div>
                </button>
              ))}
          </div>
          {nextPageToken && (
            <button
              onClick={loadMoreVideos}
              disabled={loadingMore}
              className="w-full mt-4 py-2 text-sm text-gray-500 border border-gray-200 rounded-xl hover:bg-gray-50 transition disabled:opacity-50"
            >
              {loadingMore ? "Loading..." : "Load more"}
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center gap-3 p-4 bg-white border-b border-gray-200">
            <button
              onClick={() => setSelectedVideo(null)}
              className="flex items-center justify-center w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 transition text-gray-600"
            >
              <ChevronLeft size={18} />
            </button>
            <p className="text-sm font-medium text-gray-800 truncate flex-1">
              {selectedVideo.snippet.title}
            </p>
            {/* Select Toggle */}
            <button
              onClick={toggleSelectionMode}
              className={`flex items-center justify-center w-8 h-8 rounded-full transition ${
                selectionMode
                  ? "bg-red-100 text-red-500"
                  : "bg-gray-100 hover:bg-gray-200 text-gray-600"
              }`}
            >
              <SquareCheck size={17} />
            </button>
            {/* Action Menu */}
            <div className="relative">
              <button
                onClick={() => setShowActionMenu((prev) => !prev)}
                className="flex items-center justify-center w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 transition text-gray-600"
              >
                <EllipsisVertical size={18} />
              </button>
              {showActionMenu && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowActionMenu(false)}
                  />
                  <div className="absolute right-0 top-10 z-20 bg-white border border-gray-200 rounded-xl shadow-lg p-1.5 min-w-48 flex flex-col gap-0.5">
                    <button
                      onClick={() => {
                        setShowActionMenu(false);
                        handleAICategorize();
                      }}
                      disabled={loadingAI || loadingToxic || aiUsage.categorize >= AI_DAILY_LIMIT}
                      className="flex items-start gap-2.5 w-full px-3 py-2 text-sm text-gray-700 hover:bg-purple-50 hover:text-purple-600 rounded-lg transition disabled:opacity-50"
                    >
                      <Sparkles size={15} className="mt-0.5 flex-shrink-0" />
                      <div className="text-left">
                        <p>{loadingAI ? "Categorizing..." : "AI Categorize"}</p>
                        <p className={`text-xs mt-0.5 ${aiUsage.categorize >= AI_DAILY_LIMIT ? "text-red-400 font-medium" : "text-gray-400"}`}>
                          {aiUsage.categorize}/{AI_DAILY_LIMIT} used today
                        </p>
                      </div>
                    </button>
                    <button
                      onClick={() => {
                        setShowActionMenu(false);
                        handleDetectToxic();
                      }}
                      disabled={loadingToxic || loadingAI || aiUsage.detectToxic >= AI_DAILY_LIMIT}
                      className="flex items-start gap-2.5 w-full px-3 py-2 text-sm text-gray-700 hover:bg-orange-50 hover:text-orange-600 rounded-lg transition disabled:opacity-50"
                    >
                      <ShieldOff size={15} className="mt-0.5 flex-shrink-0" />
                      <div className="text-left">
                        <p>{loadingToxic ? "Detecting..." : "Detect Toxic"}</p>
                        <p className={`text-xs mt-0.5 ${aiUsage.detectToxic >= AI_DAILY_LIMIT ? "text-red-400 font-medium" : "text-gray-400"}`}>
                          {aiUsage.detectToxic}/{AI_DAILY_LIMIT} used today
                        </p>
                      </div>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Category Filter */}
          {categories.length > 0 && (
            <div className="flex gap-2 px-4 pt-3 overflow-x-auto pb-1">
              <button
                onClick={() => setSelectedCategoryFilter("all")}
                className={`flex-shrink-0 text-xs px-3 py-1.5 rounded-full border transition ${
                  selectedCategoryFilter === "all"
                    ? "bg-gray-800 text-white border-gray-800"
                    : "bg-white text-gray-500 border-gray-200 hover:border-gray-400"
                }`}
              >
                All
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategoryFilter(cat.id)}
                  className={`flex-shrink-0 flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border transition ${
                    selectedCategoryFilter === cat.id
                      ? "bg-gray-800 text-white border-gray-800"
                      : "bg-white text-gray-500 border-gray-200 hover:border-gray-400"
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ background: cat.hex || "#6b7280" }}
                  />
                  {cat.name}
                </button>
              ))}
            </div>
          )}

          {/* Toxic Filter Toggle */}
          {Object.keys(toxicComments).length > 0 && (
            <div className="flex items-center gap-2 px-4 pt-2 pb-0">
              <button
                onClick={() => setShowToxicOnly((prev) => !prev)}
                className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border transition ${
                  showToxicOnly
                    ? "bg-orange-500 text-white border-orange-500"
                    : "bg-white text-orange-500 border-orange-300 hover:border-orange-500"
                }`}
              >
                <Shield size={12} />
                {Object.keys(toxicComments).length} Toxic
              </button>
              <button
                onClick={handleDeleteToxic}
                className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border border-red-300 bg-white text-red-500 hover:bg-red-50 hover:border-red-500 transition"
              >
                <Trash2 size={12} />
                Delete All
              </button>
            </div>
          )}

          {/* Keyword Filter Toggle */}
          {keywordMatchCount > 0 && (
            <div className="flex items-center gap-2 px-4 pt-2 pb-0">
              <button
                onClick={() => setShowKeywordOnly((prev) => !prev)}
                className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border transition ${
                  showKeywordOnly
                    ? "bg-amber-500 text-white border-amber-500"
                    : "bg-white text-amber-600 border-amber-300 hover:border-amber-500"
                }`}
              >
                <Filter size={12} />
                {keywordMatchCount} Keyword Match
              </button>
              <button
                onClick={handleDeleteKeywordMatches}
                className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border border-red-300 bg-white text-red-500 hover:bg-red-50 hover:border-red-500 transition"
              >
                <Trash2 size={12} />
                Delete All
              </button>
            </div>
          )}

          {/* Comments */}
          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
            {loadingComments ? (
              <p className="text-gray-500 text-center">Loading comments...</p>
            ) : loadingAI ? (
              <p className="text-purple-500 text-center">
                AI is categorizing comments...
              </p>
            ) : loadingToxic ? (
              <p className="text-orange-500 text-center">
                Detecting toxic comments...
              </p>
            ) : comments.length === 0 ? (
              <p className="text-gray-500 text-center">No comments yet.</p>
            ) : (
              <>
              {comments
                .filter((comment) => {
                  const text = decodeHtml(comment.snippet.topLevelComment.snippet.textDisplay);
                  const categoryMatch =
                    selectedCategoryFilter === "all"
                      ? true
                      : commentCategories[comment.id] ===
                        selectedCategoryFilter;
                  const toxicMatch = showToxicOnly
                    ? !!toxicComments[comment.id]
                    : true;
                  const keywordMatch = showKeywordOnly
                    ? !!matchesKeyword(text)
                    : true;
                  return categoryMatch && toxicMatch && keywordMatch;
                })
                .map((comment) => {
                  const top = comment.snippet.topLevelComment.snippet;
                  const replies = comment.replies?.comments || [];
                  const assignedCategoryId = commentCategories[comment.id];
                  const assignedCategory = assignedCategoryId
                    ? getCategoryById(assignedCategoryId)
                    : null;

                  return (
                    <div
                      key={comment.id}
                      onClick={
                        selectionMode
                          ? () => toggleSelectComment(comment.id)
                          : undefined
                      }
                      className={`rounded-xl p-4 shadow-sm transition ${
                        selectionMode
                          ? selectedComments.has(comment.id)
                            ? "bg-red-50 cursor-pointer"
                            : "bg-white cursor-pointer hover:bg-gray-50"
                          : "bg-white"
                      }`}
                    >
                      {/* Top Level Comment */}
                      <div className="flex items-start gap-3">
                        {/* Checkbox */}
                        {selectionMode && (
                          <div
                            className={`flex-shrink-0 mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center transition ${
                              selectedComments.has(comment.id)
                                ? "bg-red-500 border-red-500"
                                : "border-gray-300 bg-white"
                            }`}
                          >
                            {selectedComments.has(comment.id) && (
                              <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                                <path d="M2 5l2.5 2.5L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            )}
                          </div>
                        )}
                        <img
                          src={top.authorProfileImageUrl}
                          alt={top.authorDisplayName}
                          className="w-8 h-8 rounded-full"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-xs font-medium text-gray-800">
                              {top.authorDisplayName}
                            </p>
                            {/* Category Badge */}
                            {assignedCategory && (
                              <span
                                className={`text-xs text-white px-2 py-0.5 rounded-full ${assignedCategory.color}`}
                              >
                                {assignedCategory.name}
                              </span>
                            )}
                            {/* Toxic Badge */}
                            {toxicComments[comment.id] &&
                              (() => {
                                const toxic = getToxicColor(
                                  toxicComments[comment.id],
                                );
                                return (
                                  <span
                                    className="text-xs font-medium px-2 py-0.5 rounded-full"
                                    style={{
                                      background: toxic.bg,
                                      color: toxic.text,
                                    }}
                                  >
                                    {toxic.label}
                                  </span>
                                );
                              })()}
                            {/* Keyword Badge */}
                            {matchesKeyword(decodeHtml(top.textDisplay)) && (
                              <span
                                className="text-xs font-medium px-2 py-0.5 rounded-full"
                                style={{ background: "#fef3c7", color: "#92400e" }}
                              >
                                Keyword
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-gray-600 mt-1">
                            {decodeHtml(top.textDisplay)}
                          </p>
                          <p className="text-xs text-gray-400 mt-1">
                            {new Date(top.publishedAt).toLocaleDateString(
                              "id-ID",
                            )}
                          </p>
                        </div>

                        {/* Actions */}
                        {!selectionMode && <div className="flex gap-2">
                          {/* Manual Category */}
                          <div className="relative">
                            <button
                              onClick={() =>
                                setShowCategoryPicker((prev) => ({
                                  ...prev,
                                  [comment.id]: !prev[comment.id],
                                }))
                              }
                              className="flex items-center justify-center w-7 h-7 rounded-full bg-blue-50 hover:bg-blue-100 text-blue-400 hover:text-blue-600 transition"
                            >
                              <Tag size={14} />
                            </button>
                            {showCategoryPicker[comment.id] && (
                              <div className="absolute right-0 top-6 bg-white border border-gray-200 rounded-xl shadow-lg z-10 p-2 min-w-32">
                                {assignedCategoryId && (
                                  <>
                                    <button
                                      onClick={() =>
                                        handleUnassignCategory(comment.id)
                                      }
                                      className="flex items-center gap-2 w-full text-left px-2 py-1.5 hover:bg-red-50 rounded-lg text-red-500"
                                    >
                                      <X size={12} />
                                      <span className="text-xs">Delete</span>
                                    </button>
                                    <div className="border-t border-gray-100 my-1" />
                                  </>
                                )}
                                {categories.length === 0 ? (
                                  <p className="text-xs text-gray-500 p-1">
                                    No categories yet
                                  </p>
                                ) : (
                                  categories.map((cat) => (
                                    <button
                                      key={cat.id}
                                      onClick={() =>
                                        handleAssignCategory(comment.id, cat.id)
                                      }
                                      className="flex items-center gap-2 w-full text-left px-2 py-1.5 hover:bg-gray-50 rounded-lg"
                                    >
                                      <div
                                        className={`w-3 h-3 rounded-full ${cat.color}`}
                                      />
                                      <span className="text-xs text-gray-700">
                                        {cat.name}
                                      </span>
                                    </button>
                                  ))
                                )}
                              </div>
                            )}
                          </div>
                          <button
                            onClick={() => handleSmartReply(comment)}
                            disabled={loadingSmartReply === comment.id}
                            className={`flex items-center justify-center w-7 h-7 rounded-full transition disabled:opacity-50 ${
                              smartReplySuggestions?.commentId === comment.id
                                ? "bg-purple-200 text-purple-600"
                                : "bg-purple-50 hover:bg-purple-100 text-purple-400 hover:text-purple-600"
                            }`}
                          >
                            {loadingSmartReply === comment.id ? (
                              <span className="w-3 h-3 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
                            ) : (
                              <Sparkles size={13} />
                            )}
                          </button>
                          <button
                            onClick={() => handleDelete(comment.id)}
                            className="flex items-center justify-center w-7 h-7 rounded-full bg-red-50 hover:bg-red-100 text-red-400 hover:text-red-600 transition"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>}
                      </div>

                      {/* Replies Toggle */}
                      {!selectionMode && replies.length > 0 && (
                        <button
                          onClick={() => toggleReplies(comment.id)}
                          className="flex items-center gap-1 text-xs text-blue-500 mt-2 ml-11"
                        >
                          {expandedReplies[comment.id] ? (
                            <>
                              <ChevronUp size={14} /> Hide replies
                            </>
                          ) : (
                            <>
                              <ChevronDown size={14} /> {replies.length} replies
                            </>
                          )}
                        </button>
                      )}

                      {/* Replies */}
                      {!selectionMode && expandedReplies[comment.id] && (
                        <div className="ml-11 mt-2 flex flex-col gap-2">
                          {replies.map((reply) => (
                            <div
                              key={reply.id}
                              className="flex items-start gap-2"
                            >
                              <img
                                src={reply.snippet.authorProfileImageUrl}
                                alt={reply.snippet.authorDisplayName}
                                className="w-6 h-6 rounded-full"
                              />
                              <div>
                                <p className="text-xs font-medium text-gray-800">
                                  {reply.snippet.authorDisplayName}
                                </p>
                                <p className="text-xs text-gray-600">
                                  {decodeHtml(reply.snippet.textDisplay)}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Smart Reply Suggestions */}
                      {!selectionMode && smartReplySuggestions?.commentId === comment.id && (
                        <div className="mt-3 ml-11">
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-xs font-medium text-purple-600 flex items-center gap-1">
                              <Sparkles size={11} />
                              AI Suggestions
                            </p>
                            <button
                              onClick={() => setSmartReplySuggestions(null)}
                              className="text-gray-400 hover:text-gray-600 transition"
                            >
                              <X size={13} />
                            </button>
                          </div>
                          <div className="flex flex-col gap-1.5">
                            {smartReplySuggestions.suggestions.map((suggestion, i) => (
                              <button
                                key={i}
                                onClick={() => {
                                  setReplyText((prev) => ({ ...prev, [comment.id]: suggestion }));
                                  setSmartReplySuggestions(null);
                                }}
                                className="text-left text-xs p-2.5 bg-purple-50 hover:bg-purple-100 rounded-lg text-gray-700 border border-purple-100 transition leading-relaxed"
                              >
                                {suggestion}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Reply Input */}
                      {!selectionMode && <div className="flex items-center gap-2 mt-3 ml-11">
                        <input
                          type="text"
                          value={replyText[comment.id] || ""}
                          onChange={(e) =>
                            setReplyText((prev) => ({
                              ...prev,
                              [comment.id]: e.target.value,
                            }))
                          }
                          placeholder="Write a reply..."
                          className="flex-1 text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:border-red-400"
                        />
                        <button
                          onClick={() => handleReply(comment.id)}
                          className="text-red-500 hover:text-red-600"
                        >
                          <Reply size={16} />
                        </button>
                      </div>}
                    </div>
                  );
                })}
              {commentNextPageToken && !selectionMode && (
                <button
                  onClick={loadMoreComments}
                  disabled={loadingMoreComments}
                  className="w-full py-2 text-sm text-gray-500 border border-gray-200 rounded-xl hover:bg-gray-50 transition disabled:opacity-50"
                >
                  {loadingMoreComments ? "Loading..." : "Load more comments"}
                </button>
              )}
              </>
            )}
          </div>

          {/* Selection Action Bar */}
          {selectionMode && (
            <div className="border-t border-gray-200 bg-white px-4 py-3 flex items-center justify-between gap-2">
              <button
                onClick={selectAllVisible}
                className="text-xs text-blue-500 hover:text-blue-700 transition"
              >
                Select All
              </button>
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-400">
                  {selectedComments.size} selected
                </span>
                <button
                  onClick={handleDeleteSelected}
                  disabled={selectedComments.size === 0}
                  className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-red-500 text-white rounded-full disabled:opacity-40 transition"
                >
                  <Trash2 size={12} />
                  Delete
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default CommentManager;
