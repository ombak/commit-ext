import { useState } from "react";
import { loginWithGoogle } from "../services/authService";
import {
  ArrowRight,
  MessageSquareText,
  ShieldOff,
  NotebookText,
  WandSparkles,
} from "lucide-react";

function Login({ setIsLoggedIn }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await loginWithGoogle();
      if (token) setIsLoggedIn(true);
    } catch (err) {
      setError("Login failed. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const features = [
    { icon: MessageSquareText, text: "Reply to your viewers instantly" },
    { icon: ShieldOff, text: "Remove spam, gambling, and toxic comments" },
    { icon: NotebookText, text: "Organize comments with custom categories" },
    {
      icon: WandSparkles,
      text: "AI-powered comment filtering & categorization",
    },
  ];

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--bg)",
        display: "flex",
        flexDirection: "column",
        padding: "40px 24px 32px",
      }}
    >
      {/* Logo */}
      <div style={{ marginBottom: "40px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            marginBottom: "8px",
          }}
        >
          <img
            src="/logo.png"
            alt="Comyet"
            style={{ width: "36px", height: "36px", borderRadius: "10px" }}
          />
          <span
            style={{
              fontSize: "18px",
              fontWeight: "600",
              color: "var(--text-primary)",
              letterSpacing: "-0.02em",
            }}
          >
            ComYet
          </span>
        </div>
        <p
          style={{
            fontSize: "13px",
            color: "var(--text-muted)",
            lineHeight: "1.5",
          }}
        >
          Your channel, your rules.
          <br />
          Automatically detect and remove spam, gambling links, hate speech, and
          toxic comments — powered by AI.
        </p>
      </div>

      {/* Features */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          marginBottom: "40px",
          flex: 1,
        }}
      >
        {features.map(({ icon: Icon, text }) => (
          <div
            key={text}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              padding: "14px 16px",
              background: "var(--surface)",
              borderRadius: "12px",
              border: "1px solid var(--border)",
            }}
          >
            <div
              style={{
                width: "32px",
                height: "32px",
                background: "var(--accent-soft)",
                borderRadius: "8px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <Icon size={16} color="var(--accent)" strokeWidth={2} />
            </div>
            <span
              style={{
                fontSize: "13px",
                color: "var(--text-secondary)",
                fontWeight: "400",
              }}
            >
              {text}
            </span>
          </div>
        ))}
      </div>

      {/* Error */}
      {error && (
        <div
          style={{
            background: "var(--accent-soft)",
            border: "1px solid #fca5a5",
            borderRadius: "10px",
            padding: "12px 16px",
            marginBottom: "16px",
            fontSize: "13px",
            color: "var(--accent)",
          }}
        >
          {error}
        </div>
      )}

      {/* Login Button */}
      <button
        onClick={handleLogin}
        disabled={loading}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "10px",
          width: "100%",
          padding: "14px",
          background: loading ? "var(--surface-2)" : "var(--text-primary)",
          color: "var(--bg)",
          border: "none",
          borderRadius: "12px",
          fontSize: "14px",
          fontWeight: "500",
          cursor: loading ? "not-allowed" : "pointer",
          transition: "all 0.15s ease",
          fontFamily: "DM Sans, sans-serif",
        }}
      >
        {loading ? (
          <span style={{ color: "var(--text-muted)" }}>Connecting...</span>
        ) : (
          <>
            <img
              src="https://www.google.com/favicon.ico"
              alt="Google"
              style={{ width: "16px", height: "16px" }}
            />
            <span>Continue with Google</span>
            <ArrowRight size={16} strokeWidth={2} />
          </>
        )}
      </button>
    </div>
  );
}

export default Login;
