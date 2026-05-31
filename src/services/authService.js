const SCOPES = ["https://www.googleapis.com/auth/youtube.force-ssl"].join(" ");

export const loginWithGoogle = () => {
  return new Promise((resolve, reject) => {
    chrome.identity.getAuthToken(
      { interactive: true, scopes: SCOPES.split(" ") },
      (token) => {
        if (chrome.runtime.lastError) {
          reject(chrome.runtime.lastError);
          return;
        }
        resolve(token);
      },
    );
  });
};

export const logout = () => {
  return new Promise((resolve) => {
    chrome.identity.getAuthToken({ interactive: false }, (token) => {
      if (chrome.runtime.lastError || !token) {
        resolve();
        return;
      }
      chrome.identity.removeCachedAuthToken({ token }, () => {
        fetch(
          `https://accounts.google.com/o/oauth2/revoke?token=${token}`,
        ).finally(() => resolve());
      });
    });
  });
};

export const getAuthToken = () => {
  return new Promise((resolve, reject) => {
    chrome.identity.getAuthToken({ interactive: false }, (token) => {
      if (chrome.runtime.lastError || !token) {
        reject(chrome.runtime.lastError);
        return;
      }
      resolve(token);
    });
  });
};
