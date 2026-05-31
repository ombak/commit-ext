import { useState, useEffect, useRef } from "react";
import { BarChart2, Clock, Tag, SmilePlus, Info, ChevronDown, Search } from "lucide-react";
import {
  analyzeSentiment,
  getHourlyActivity,
  getPeakHour,
  getCategoryDistribution,
} from "../services/analyticsService";
import { getCategories } from "../services/categoryService";

const loadCachedData = () =>
  new Promise((resolve) => {
    chrome.storage.local.get(
      ["videoListCache", "commentCache", "commentCategories"],
      (result) => resolve(result)
    );
  });

function SentimentBar({ label, count, total, color }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
      <span
        style={{
          width: "60px",
          fontSize: "11px",
          color: "var(--text-muted)",
          flexShrink: 0,
        }}
      >
        {label}
      </span>
      <div
        style={{
          flex: 1,
          height: "8px",
          background: "var(--border)",
          borderRadius: "4px",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: "100%",
            background: color,
            borderRadius: "4px",
            transition: "width 0.4s ease",
          }}
        />
      </div>
      <span
        style={{
          width: "52px",
          fontSize: "11px",
          color: "var(--text-muted)",
          textAlign: "right",
          flexShrink: 0,
        }}
      >
        {count} ({pct}%)
      </span>
    </div>
  );
}

function HourlyChart({ hourlyActivity, peakHour }) {
  const max = Math.max(...hourlyActivity, 1);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-end",
        gap: "2px",
        height: "64px",
      }}
    >
      {hourlyActivity.map((count, hour) => {
        const isPeak = peakHour && peakHour.hour === hour;
        const heightPct = Math.round((count / max) * 100);
        return (
          <div
            key={hour}
            title={`${hour}:00 — ${count} comment${count !== 1 ? "s" : ""}`}
            style={{
              flex: 1,
              height: `${Math.max(heightPct, count > 0 ? 4 : 0)}%`,
              background: isPeak ? "var(--accent)" : count > 0 ? "#94a3b8" : "var(--border)",
              borderRadius: "2px 2px 0 0",
              cursor: "default",
              transition: "height 0.3s ease",
            }}
          />
        );
      })}
    </div>
  );
}

function VideoDropdown({ videos, selectedVideoId, onChange }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef(null);
  const searchRef = useRef(null);

  const selected = videos.find((v) => v.id.videoId === selectedVideoId);
  const filtered = videos.filter((v) =>
    v.snippet?.title?.toLowerCase().includes(search.toLowerCase()),
  );

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    if (open) setTimeout(() => searchRef.current?.focus(), 50);
    else setSearch("");
  }, [open]);

  return (
    <div ref={ref} style={{ position: "relative" }}>
      {/* Trigger */}
      <button
        onClick={() => setOpen((v) => !v)}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          gap: "10px",
          padding: "10px 12px",
          background: "var(--surface)",
          border: "1px solid var(--border)",
          borderRadius: "12px",
          cursor: "pointer",
          textAlign: "left",
          fontFamily: "DM Sans, sans-serif",
        }}
      >
        {selected?.snippet?.thumbnails?.default?.url && (
          <img
            src={selected.snippet.thumbnails.default.url}
            alt=""
            style={{
              width: "48px",
              height: "34px",
              borderRadius: "6px",
              objectFit: "cover",
              flexShrink: 0,
            }}
          />
        )}
        <span
          style={{
            flex: 1,
            fontSize: "12px",
            fontWeight: "500",
            color: "var(--text-primary)",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {selected?.snippet?.title || "Select a video"}
        </span>
        <ChevronDown
          size={14}
          color="var(--text-muted)"
          style={{
            flexShrink: 0,
            transform: open ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 0.15s ease",
          }}
        />
      </button>

      {/* Dropdown */}
      {open && (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + 6px)",
            left: 0,
            right: 0,
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: "12px",
            boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
            zIndex: 100,
            overflow: "hidden",
          }}
        >
          {/* Search */}
          <div
            style={{
              padding: "8px",
              borderBottom: "1px solid var(--border)",
            }}
          >
            <div style={{ position: "relative" }}>
              <Search
                size={13}
                color="var(--text-muted)"
                style={{ position: "absolute", left: "9px", top: "50%", transform: "translateY(-50%)" }}
              />
              <input
                ref={searchRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search videos..."
                style={{
                  width: "100%",
                  fontSize: "12px",
                  padding: "7px 10px 7px 28px",
                  border: "1px solid var(--border)",
                  borderRadius: "8px",
                  background: "var(--bg)",
                  color: "var(--text-primary)",
                  fontFamily: "DM Sans, sans-serif",
                  outline: "none",
                  boxSizing: "border-box",
                }}
              />
            </div>
          </div>

          {/* List */}
          <div style={{ maxHeight: "220px", overflowY: "auto" }}>
            {filtered.length === 0 ? (
              <p
                style={{
                  fontSize: "12px",
                  color: "var(--text-muted)",
                  padding: "12px 14px",
                  textAlign: "center",
                }}
              >
                No videos found
              </p>
            ) : (
              filtered.map((v) => {
                const isActive = v.id.videoId === selectedVideoId;
                return (
                  <button
                    key={v.id.videoId}
                    onClick={() => {
                      onChange(v.id.videoId);
                      setOpen(false);
                    }}
                    style={{
                      width: "100%",
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      padding: "8px 12px",
                      background: isActive ? "var(--accent-soft)" : "none",
                      border: "none",
                      cursor: "pointer",
                      textAlign: "left",
                      fontFamily: "DM Sans, sans-serif",
                    }}
                  >
                    {v.snippet?.thumbnails?.default?.url && (
                      <img
                        src={v.snippet.thumbnails.default.url}
                        alt=""
                        style={{
                          width: "44px",
                          height: "30px",
                          borderRadius: "5px",
                          objectFit: "cover",
                          flexShrink: 0,
                        }}
                      />
                    )}
                    <span
                      style={{
                        fontSize: "12px",
                        color: isActive ? "var(--accent)" : "var(--text-primary)",
                        fontWeight: isActive ? "500" : "400",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {v.snippet?.title || v.id.videoId}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Analytics() {
  const [videos, setVideos] = useState([]);
  const [selectedVideoId, setSelectedVideoId] = useState(null);
  const [sentiment, setSentiment] = useState(null);
  const [hourly, setHourly] = useState(null);
  const [peakHour, setPeakHour] = useState(null);
  const [categoryDist, setCategoryDist] = useState([]);
  const [noCache, setNoCache] = useState(false);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    const init = async () => {
      const [cache, cats] = await Promise.all([
        loadCachedData(),
        getCategories(),
      ]);
      setCategories(cats);

      const videoCache = cache.videoListCache;
      if (videoCache?.items?.length > 0) {
        setVideos(videoCache.items);
        setSelectedVideoId(videoCache.items[0].id.videoId);
      }
    };
    init();
  }, []);

  useEffect(() => {
    if (!selectedVideoId) return;

    const compute = async () => {
      const cache = await loadCachedData();
      const comments = cache.commentCache?.[selectedVideoId]?.items;
      const commentCategories = cache.commentCategories || {};

      if (!comments || comments.length === 0) {
        setNoCache(true);
        setSentiment(null);
        setHourly(null);
        setPeakHour(null);
        setCategoryDist([]);
        return;
      }

      setNoCache(false);
      const s = analyzeSentiment(comments);
      const h = getHourlyActivity(comments);
      setSentiment(s);
      setHourly(h);
      setPeakHour(getPeakHour(h));
      setCategoryDist(getCategoryDistribution(comments, categories, commentCategories));
    };

    compute();
  }, [selectedVideoId, categories]);

  const selectedVideo = videos.find((v) => v.id === selectedVideoId);

  return (
    <div
      style={{
        padding: "20px 16px",
        display: "flex",
        flexDirection: "column",
        gap: "16px",
      }}
    >
      {/* Header */}
      <div>
        <h2
          style={{
            fontSize: "18px",
            fontWeight: "600",
            letterSpacing: "-0.02em",
            color: "var(--text-primary)",
          }}
        >
          Analytics
        </h2>
        <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "2px" }}>
          Insights from your video comments
        </p>
      </div>

      {/* Video selector */}
      {videos.length === 0 ? (
        <div
          style={{
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: "16px",
            padding: "24px 16px",
            textAlign: "center",
          }}
        >
          <BarChart2 size={28} color="var(--text-muted)" style={{ margin: "0 auto 8px" }} />
          <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>
            No data yet. Open the Comments tab to load videos.
          </p>
        </div>
      ) : (
        <>
          <VideoDropdown
            videos={videos}
            selectedVideoId={selectedVideoId}
            onChange={setSelectedVideoId}
          />

          {noCache ? (
            <div
              style={{
                display: "flex",
                gap: "10px",
                padding: "12px 14px",
                background: "#fffbeb",
                border: "1px solid #fde68a",
                borderRadius: "12px",
              }}
            >
              <Info size={15} color="#d97706" style={{ flexShrink: 0, marginTop: "1px" }} />
              <p style={{ fontSize: "12px", color: "#92400e", lineHeight: "1.5" }}>
                No comment data for this video. Open it in the Comments tab first to load data.
              </p>
            </div>
          ) : sentiment ? (
            <>
              {/* Sentiment */}
              <div
                style={{
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: "16px",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    padding: "12px 16px",
                    borderBottom: "1px solid var(--border)",
                  }}
                >
                  <SmilePlus size={15} color="var(--text-muted)" strokeWidth={1.8} />
                  <p style={{ fontSize: "13px", fontWeight: "500", color: "var(--text-primary)" }}>
                    Sentiment
                  </p>
                  <span
                    style={{
                      marginLeft: "auto",
                      fontSize: "11px",
                      color: "var(--text-muted)",
                    }}
                  >
                    {sentiment.total} comments
                  </span>
                </div>
                <div
                  style={{
                    padding: "14px 16px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                  }}
                >
                  <SentimentBar
                    label="Positive"
                    count={sentiment.positive}
                    total={sentiment.total}
                    color="#22c55e"
                  />
                  <SentimentBar
                    label="Neutral"
                    count={sentiment.neutral}
                    total={sentiment.total}
                    color="#94a3b8"
                  />
                  <SentimentBar
                    label="Negative"
                    count={sentiment.negative}
                    total={sentiment.total}
                    color="#ef4444"
                  />
                </div>
              </div>

              {/* Hourly Activity */}
              <div
                style={{
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: "16px",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    padding: "12px 16px",
                    borderBottom: "1px solid var(--border)",
                  }}
                >
                  <Clock size={15} color="var(--text-muted)" strokeWidth={1.8} />
                  <p style={{ fontSize: "13px", fontWeight: "500", color: "var(--text-primary)" }}>
                    Hourly Activity
                  </p>
                  {peakHour && (
                    <span
                      style={{
                        marginLeft: "auto",
                        fontSize: "11px",
                        color: "var(--accent)",
                        fontWeight: "500",
                      }}
                    >
                      Peak {peakHour.hour}:00 ({peakHour.count})
                    </span>
                  )}
                </div>
                <div style={{ padding: "14px 16px 10px" }}>
                  {hourly && <HourlyChart hourlyActivity={hourly} peakHour={peakHour} />}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginTop: "4px",
                    }}
                  >
                    <span style={{ fontSize: "9px", color: "var(--text-muted)" }}>0h</span>
                    <span style={{ fontSize: "9px", color: "var(--text-muted)" }}>6h</span>
                    <span style={{ fontSize: "9px", color: "var(--text-muted)" }}>12h</span>
                    <span style={{ fontSize: "9px", color: "var(--text-muted)" }}>18h</span>
                    <span style={{ fontSize: "9px", color: "var(--text-muted)" }}>23h</span>
                  </div>
                </div>
              </div>

              {/* Category Distribution */}
              {categoryDist.length > 0 && (
                <div
                  style={{
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    borderRadius: "16px",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      padding: "12px 16px",
                      borderBottom: "1px solid var(--border)",
                    }}
                  >
                    <Tag size={15} color="var(--text-muted)" strokeWidth={1.8} />
                    <p style={{ fontSize: "13px", fontWeight: "500", color: "var(--text-primary)" }}>
                      Category Distribution
                    </p>
                  </div>
                  <div
                    style={{
                      padding: "14px 16px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                    }}
                  >
                    {categoryDist.map((cat) => {
                      const maxCount = categoryDist[0].count;
                      const pct = Math.round((cat.count / maxCount) * 100);
                      return (
                        <div
                          key={cat.id}
                          style={{ display: "flex", alignItems: "center", gap: "10px" }}
                        >
                          <span
                            style={{
                              width: "72px",
                              fontSize: "11px",
                              color: "var(--text-muted)",
                              flexShrink: 0,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {cat.name}
                          </span>
                          <div
                            style={{
                              flex: 1,
                              height: "8px",
                              background: "var(--border)",
                              borderRadius: "4px",
                              overflow: "hidden",
                            }}
                          >
                            <div
                              style={{
                                width: `${pct}%`,
                                height: "100%",
                                background: cat.hex || "#94a3b8",
                                borderRadius: "4px",
                                transition: "width 0.4s ease",
                              }}
                            />
                          </div>
                          <span
                            style={{
                              width: "28px",
                              fontSize: "11px",
                              color: "var(--text-muted)",
                              textAlign: "right",
                              flexShrink: 0,
                            }}
                          >
                            {cat.count}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          ) : null}
        </>
      )}
    </div>
  );
}

export default Analytics;
