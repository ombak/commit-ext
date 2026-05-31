import { useState, useEffect } from "react";
import { logout } from "../services/authService";
import { getKeywords, addKeywords, removeKeyword } from "../services/keywordService";
import { getActiveProject } from "../services/quotaService";
import { getAISettings, saveAISettings, AI_PROVIDERS } from "../services/aiSettingsService";
import { LogOut, Shield, Info, Filter, X, RefreshCw, Bot, Eye, EyeOff, ExternalLink, Check } from "lucide-react";

function Settings({ setIsLoggedIn }) {
  const [loading, setLoading] = useState(false);
  const [keywords, setKeywords] = useState([]);
  const [keywordInput, setKeywordInput] = useState("");
  const [activeProject, setActiveProject] = useState(1);

  const [aiProvider, setAiProvider] = useState("anthropic");
  const [aiModel, setAiModel] = useState("");
  const [aiApiKey, setAiApiKey] = useState("");
  const [showApiKey, setShowApiKey] = useState(false);
  const [aiSaved, setAiSaved] = useState(false);

  const selectedProvider = AI_PROVIDERS.find((p) => p.id === aiProvider);

  useEffect(() => {
    getActiveProject().then(setActiveProject);
    getAISettings().then(({ provider, model, apiKey }) => {
      setAiProvider(provider);
      setAiModel(model);
      setAiApiKey(apiKey);
    });
  }, []);

  useEffect(() => {
    getKeywords().then(setKeywords);
  }, []);

  const handleProviderChange = (newProvider) => {
    setAiProvider(newProvider);
    const provider = AI_PROVIDERS.find((p) => p.id === newProvider);
    setAiModel(provider?.models[0]?.id || "");
    setAiSaved(false);
  };

  const handleSaveAI = async () => {
    await saveAISettings({ provider: aiProvider, model: aiModel, apiKey: aiApiKey });
    setAiSaved(true);
    setTimeout(() => setAiSaved(false), 2000);
  };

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

      {/* AI Configuration */}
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
          <Bot size={16} color="var(--ai)" strokeWidth={1.8} />
          <div>
            <p style={{ fontSize: "13px", color: "var(--text-primary)", fontWeight: "500" }}>
              AI Configuration
            </p>
            <p style={{ fontSize: "11px", color: "var(--text-muted)" }}>
              Choose your AI provider and enter your API key
            </p>
          </div>
        </div>

        <div style={{ padding: "14px 16px", display: "flex", flexDirection: "column", gap: "12px" }}>
          {/* Provider */}
          <div>
            <p style={{ fontSize: "11px", color: "var(--text-muted)", marginBottom: "6px", fontWeight: "500" }}>
              Provider
            </p>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              {AI_PROVIDERS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => handleProviderChange(p.id)}
                  style={{
                    padding: "6px 12px",
                    borderRadius: "8px",
                    fontSize: "12px",
                    fontWeight: "500",
                    cursor: "pointer",
                    fontFamily: "DM Sans, sans-serif",
                    border: aiProvider === p.id ? "1.5px solid var(--ai)" : "1.5px solid var(--border)",
                    background: aiProvider === p.id ? "var(--ai-soft)" : "var(--bg)",
                    color: aiProvider === p.id ? "var(--ai)" : "var(--text-secondary)",
                    transition: "all 0.15s ease",
                  }}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          {/* Model */}
          <div>
            <p style={{ fontSize: "11px", color: "var(--text-muted)", marginBottom: "6px", fontWeight: "500" }}>
              Model
            </p>
            <select
              value={aiModel}
              onChange={(e) => { setAiModel(e.target.value); setAiSaved(false); }}
              style={{
                width: "100%",
                padding: "8px 10px",
                borderRadius: "8px",
                border: "1px solid var(--border)",
                background: "var(--bg)",
                color: "var(--text-primary)",
                fontSize: "12px",
                fontFamily: "DM Sans, sans-serif",
                outline: "none",
              }}
            >
              {selectedProvider?.models.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>

          {/* API Key */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
              <p style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "500" }}>
                {selectedProvider?.keyLabel || "API Key"}
              </p>
              {selectedProvider?.keyUrl && (
                <a
                  href={selectedProvider.keyUrl}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "3px",
                    fontSize: "11px",
                    color: "var(--ai)",
                    textDecoration: "none",
                  }}
                >
                  Get API Key <ExternalLink size={10} />
                </a>
              )}
            </div>
            <div style={{ position: "relative" }}>
              <input
                type={showApiKey ? "text" : "password"}
                value={aiApiKey}
                onChange={(e) => { setAiApiKey(e.target.value); setAiSaved(false); }}
                placeholder="Paste your API key here"
                style={{
                  width: "100%",
                  padding: "8px 36px 8px 10px",
                  borderRadius: "8px",
                  border: "1px solid var(--border)",
                  background: "var(--bg)",
                  color: "var(--text-primary)",
                  fontSize: "12px",
                  fontFamily: "DM Mono, monospace",
                  outline: "none",
                  boxSizing: "border-box",
                }}
              />
              <button
                onClick={() => setShowApiKey((v) => !v)}
                style={{
                  position: "absolute",
                  right: "8px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: "var(--text-muted)",
                  display: "flex",
                  alignItems: "center",
                  padding: 0,
                }}
              >
                {showApiKey ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </div>

          {/* Save button */}
          <button
            onClick={handleSaveAI}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              width: "100%",
              padding: "9px",
              background: aiSaved ? "var(--success-soft)" : "var(--ai-soft)",
              color: aiSaved ? "var(--success)" : "var(--ai)",
              border: `1px solid ${aiSaved ? "var(--success)" : "var(--ai)"}`,
              borderRadius: "10px",
              fontSize: "13px",
              fontWeight: "500",
              cursor: "pointer",
              fontFamily: "DM Sans, sans-serif",
              transition: "all 0.2s ease",
            }}
          >
            {aiSaved ? <><Check size={14} /> Saved</> : "Save AI Settings"}
          </button>
        </div>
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
            <p style={{ fontSize: "13px", color: "var(--text-primary)", fontWeight: "500" }}>
              Keyword Filter
            </p>
            <p style={{ fontSize: "11px", color: "var(--text-muted)" }}>
              Comments with these keywords will be flagged
            </p>
          </div>
        </div>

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

        {keywords.length > 0 && (
          <div style={{ padding: "10px 16px 14px", display: "flex", flexWrap: "wrap", gap: "6px" }}>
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
