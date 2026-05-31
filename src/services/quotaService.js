import { OAUTH_CLIENTS } from "../config";

const KEY = "quotaRotation";
const SCOPE = "https://www.googleapis.com/auth/youtube.force-ssl";

// YouTube quota resets at midnight Pacific Time (UTC-7, ignoring DST)
const getPacificDate = () =>
  new Date(Date.now() - 7 * 60 * 60 * 1000).toISOString().slice(0, 10);

const getState = () =>
  new Promise((resolve) =>
    chrome.storage.local.get([KEY], (r) =>
      resolve(
        r[KEY] || {
          activeProject: 1,
          switchedDate: null,
          p2Token: null,
          p2TokenExpiry: 0,
        },
      ),
    ),
  );

const saveState = (state) =>
  new Promise((resolve) => chrome.storage.local.set({ [KEY]: state }, resolve));

export const getActiveProject = async () => {
  const state = await getState();
  if (state.activeProject === 1) return 1;
  // Auto-reset to project 1 on a new Pacific day
  if (state.switchedDate !== getPacificDate()) {
    await saveState({ ...state, activeProject: 1, switchedDate: null });
    return 1;
  }
  return 2;
};

export const markQuotaExceeded = async () => {
  const state = await getState();
  await saveState({ ...state, activeProject: 2, switchedDate: getPacificDate() });
};

const authWithProject2 = (interactive) =>
  new Promise((resolve, reject) => {
    const redirectUri = chrome.identity.getRedirectURL();
    const url = new URL("https://accounts.google.com/o/oauth2/auth");
    url.searchParams.set("client_id", OAUTH_CLIENTS.project2);
    url.searchParams.set("response_type", "token");
    url.searchParams.set("redirect_uri", redirectUri);
    url.searchParams.set("scope", SCOPE);
    if (!interactive) url.searchParams.set("prompt", "none");

    chrome.identity.launchWebAuthFlow(
      { url: url.toString(), interactive },
      (redirectUrl) => {
        if (chrome.runtime.lastError || !redirectUrl) {
          return reject(
            new Error(chrome.runtime.lastError?.message || "Auth failed"),
          );
        }
        const fragment = new URL(redirectUrl).hash.slice(1);
        const params = new URLSearchParams(fragment);
        const token = params.get("access_token");
        const expiresIn = parseInt(params.get("expires_in") || "3600", 10);
        if (!token) return reject(new Error("No access_token in redirect"));
        resolve({ token, expiry: Date.now() + expiresIn * 1000 - 60_000 });
      },
    );
  });

export const getProject2Token = async () => {
  const state = await getState();
  // Return cached token if still valid
  if (state.p2Token && state.p2TokenExpiry > Date.now()) {
    return state.p2Token;
  }
  // Try silent re-auth first, fall back to interactive
  let result;
  try {
    result = await authWithProject2(false);
  } catch {
    result = await authWithProject2(true);
  }
  await saveState({ ...state, p2Token: result.token, p2TokenExpiry: result.expiry });
  return result.token;
};

export const isQuotaError = (status, body) => {
  if (status !== 403) return false;
  const errors = body?.error?.errors || [];
  return errors.some(
    (e) =>
      ["quotaExceeded", "dailyLimitExceeded", "rateLimitExceeded"].includes(
        e.reason,
      ) ||
      e.domain === "youtube.quota" ||
      e.domain === "usageLimits",
  );
};
