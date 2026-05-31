import { useState, useEffect } from "react";
import { logout } from "../services/authService";
import { getKeywords, addKeywords, removeKeyword } from "../services/keywordService";
import { getActiveProject } from "../services/quotaService";
import { LogOut, Shield, Info, Filter, X, RefreshCw } from "lucide-react";

function Settings({ setIsLoggedIn }) {
  const [loading, setLoading] = useState(false);
  const [keywords, setKeywords] = useState([]);
  const [keywordInput, setKeywordInput] = useState("");
  const [activeProject, setActiveProject] = useState(1);

  useEffect(() => {
    getActiveProject().then(setActiveProject);
  }, []);

  useEffect(() => {
    getKeywords().then(setKeywords);
  }, []);

  const handleLogout = async () => {
    if (!confirm("Are you sure you want to sign out?")) return;
    setLoading(true);
    try {
      await logout();
      setIsLoggedIn(false);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddKeywords = async () => {
    if (!keywordInput.trim()) return;
    const updated = await addKeywords(keywordInput);
    setKeywords(updated);
    setKeywordInput("");
  };

  const handleRemoveKeyword = async (kw) => {
    const updated = await removeKeyword(kw);
    setKeywords(updated);
  };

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
          Settings
        </h2>
        <p
          style={{
            fontSize: "12px",
            color: "var(--text-muted)",
            marginTop: "2px",
          }}
        >
          Manage your account and preferences
        </p>
      </div>

      {/* Keyword Filter */}
      <div
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border)",
          borderRadius: "16px",
          overflow: "hidden",
        }}
      >
        {/* Section header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            padding: "14px 16px",
            borderBottom: "1px solid var(--border)",
          }}
        >
          <Filter size={16} color="var(--text-muted)" strokeWidth={1.8} />
          <div>
            <p
              style={{
                fontSize: "13px",
                color: "var(--text-primary)",
                fontWeight: "500",
              }}
            >
              Keyword Filter
            </p>
            <p style={{ fontSize: "11px", color: "var(--text-muted)" }}>
              Comments with these keywords will be flagged
            </p>
          </div>
        </div>

        {/* Input */}
        <div
          style={{
            padding: "12px 16px",
            borderBottom: keywords.length > 0 ? "1px solid var(--border)" : "none",
          }}
        >
          <div style={{ display: "flex", gap: "8px" }}>
            <input
              type="text"
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAddKeywords()}
              placeholder="e.g. judol, slot, gacor"
              style={{
                flex: 1,
                fontSize: "12px",
                border: "1px solid var(--border)",
                borderRadius: "8px",
                padding: "7px 10px",
                outline: "none",
                background: "var(--bg)",
                color: "var(--text-primary)",
                fontFamily: "DM Sans, sans-serif",
              }}
            />
            <button
              onClick={handleAddKeywords}
              style={{
                padding: "7px 14px",
                background: "#1f2937",
                color: "white",
                border: "none",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: "500",
                cursor: "pointer",
                fontFamily: "DM Sans, sans-serif",
              }}
            >
              Add
            </button>
          </div>
          <p style={{ fontSize: "10px", color: "var(--text-muted)", marginTop: "6px" }}>
            Separate multiple keywords with commas
          </p>
        </div>

        {/* Keywords list */}
        {keywords.length > 0 && (
          <div
            style={{
              padding: "10px 16px 14px",
              display: "flex",
              flexWrap: "wrap",
              gap: "6px",
            }}
          >
            {keywords.map((kw) => (
              <span
                key={kw}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                  fontSize: "11px",
                  padding: "3px 6px 3px 10px",
                  background: "#fef3c7",
                  color: "#92400e",
                  borderRadius: "20px",
                  fontWeight: "500",
                }}
              >
                {kw}
                <button
                  onClick={() => handleRemoveKeyword(kw)}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "#92400e",
                    padding: "2px",
                    borderRadius: "50%",
                  }}
                >
                  <X size={10} />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* App Info */}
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
            gap: "12px",
            padding: "14px 16px",
            borderBottom: "1px solid var(--border)",
          }}
        >
          <img
            src="/icons/icon32.png"
            alt="Comyet"
            style={{ width: "21px", height: "21px", flexShrink: 0 }}
          />
          <div>
            <p
              style={{
                fontSize: "14px",
                fontWeight: "600",
                color: "var(--text-primary)",
              }}
            >
              Comyet
            </p>
            <p style={{ fontSize: "11px", color: "var(--text-muted)" }}>
              Version 1.0.0
            </p>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            padding: "14px 16px",
            borderBottom: "1px solid var(--border)",
          }}
        >
          <Shield size={16} color="var(--text-muted)" strokeWidth={1.8} />
          <div>
            <p
              style={{
                fontSize: "13px",
                color: "var(--text-primary)",
                fontWeight: "500",
              }}
            >
              Privacy
            </p>
            <p style={{ fontSize: "11px", color: "var(--text-muted)" }}>
              Data is stored locally on your device
            </p>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            padding: "14px 16px",
          }}
        >
          <Info size={16} color="var(--text-muted)" strokeWidth={1.8} />
          <div>
            <p
              style={{
                fontSize: "13px",
                color: "var(--text-primary)",
                fontWeight: "500",
              }}
            >
              Permissions
            </p>
            <p style={{ fontSize: "11px", color: "var(--text-muted)" }}>
              YouTube Data API v3 access
            </p>
          </div>
        </div>
      </div>

      {/* Quota Status */}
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
            gap: "12px",
            padding: "14px 16px",
            borderBottom: "1px solid var(--border)",
          }}
        >
          <RefreshCw size={16} color="var(--text-muted)" strokeWidth={1.8} />
          <div style={{ flex: 1 }}>
            <p
              style={{
                fontSize: "13px",
                color: "var(--text-primary)",
                fontWeight: "500",
              }}
            >
              YouTube API Quota
            </p>
            <p style={{ fontSize: "11px", color: "var(--text-muted)" }}>
              {activeProject === 1
                ? "Using Project 1 (primary)"
                : "Using Project 2 (backup — quota rotated)"}
            </p>
          </div>
          <span
            style={{
              fontSize: "10px",
              fontWeight: "600",
              padding: "3px 8px",
              borderRadius: "20px",
              background: activeProject === 1 ? "#dcfce7" : "#fef3c7",
              color: activeProject === 1 ? "#166534" : "#92400e",
            }}
          >
            P{activeProject}
          </span>
        </div>

        {activeProject === 2 && (
          <div style={{ padding: "10px 16px" }}>
            <button
              onClick={() => {
                chrome.storage.local.remove("quotaRotation", () =>
                  setActiveProject(1),
                );
              }}
              style={{
                width: "100%",
                padding: "8px",
                background: "none",
                border: "1px solid var(--border)",
                borderRadius: "8px",
                fontSize: "12px",
                color: "var(--text-muted)",
                cursor: "pointer",
                fontFamily: "DM Sans, sans-serif",
              }}
            >
              Reset to Project 1
            </button>
          </div>
        )}
      </div>

      {/* Logout */}
      <button
        onClick={handleLogout}
        disabled={loading}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "8px",
          width: "100%",
          padding: "13px",
          background: "var(--accent-soft)",
          color: "var(--accent)",
          border: "1px solid #fca5a580",
          borderRadius: "12px",
          fontSize: "13px",
          fontWeight: "500",
          cursor: loading ? "not-allowed" : "pointer",
          opacity: loading ? 0.6 : 1,
          fontFamily: "DM Sans, sans-serif",
          transition: "all 0.15s ease",
        }}
      >
        <LogOut size={15} strokeWidth={2} />
        {loading ? "Signing out..." : "Sign Out"}
      </button>
    </div>
  );
}

export default Settings;
