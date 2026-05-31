import { OAUTH_CLIENTS } from "../config";

const SCOPE = "https://www.googleapis.com/auth/youtube.force-ssl";
const TOKEN_KEY = "p1Auth";

export const loginWithGoogle = () => {
  return new Promise((resolve, reject) => {
    const redirectUri = chrome.identity.getRedirectURL();
    const url = new URL("https://accounts.google.com/o/oauth2/auth");
    url.searchParams.set("client_id", OAUTH_CLIENTS.project1);
    url.searchParams.set("response_type", "token");
    url.searchParams.set("redirect_uri", redirectUri);
    url.searchParams.set("scope", SCOPE);
    url.searchParams.set("prompt", "select_account");

    chrome.identity.launchWebAuthFlow(
      { url: url.toString(), interactive: true },
      (redirectUrl) => {
        if (chrome.runtime.lastError || !redirectUrl) {
          return reject(new Error(chrome.runtime.lastError?.message || "Login dibatalkan"));
        }
        const params = new URLSearchParams(new URL(redirectUrl).hash.slice(1));
        const token = params.get("access_token");
        const expiresIn = parseInt(params.get("expires_in") || "3600", 10);
        if (!token) return reject(new Error("Token tidak ditemukan"));

        chrome.storage.local.set(
          { [TOKEN_KEY]: { token, expiry: Date.now() + expiresIn * 1000 - 60_000 } },
          () => resolve(token)
        );
      }
    );
  });
};

export const getAuthToken = () => {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get([TOKEN_KEY], (result) => {
      const auth = result[TOKEN_KEY];
      if (auth?.token && auth.expiry > Date.now()) {
        resolve(auth.token);
      } else {
        reject(new Error("Token tidak valid atau sudah expired"));
      }
    });
  });
};

export const logout = () => {
  return new Promise((resolve) => {
    chrome.storage.local.get([TOKEN_KEY], (result) => {
      const token = result[TOKEN_KEY]?.token;
      chrome.storage.local.remove([TOKEN_KEY], async () => {
        if (token) {
          try {
            await fetch(`https://oauth2.googleapis.com/revoke?token=${token}`, {
              method: "POST",
            });
          } catch {}
        }
        resolve();
      });
    });
  });
};
