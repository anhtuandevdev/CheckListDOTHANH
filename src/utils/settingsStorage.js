const SETTINGS_KEY_PREFIX = "dothanh_user_settings_v1";

export const DEFAULT_USER_SETTINGS = {
  theme: "light",
  defaultHideCompleted: false,
  defaultCollapseLogs: false,
  autoBrowserNotify: true,
  defaultProvince: "TP.HCM",
  defaultModel: "DOTHANH IZ50S",
  defaultBank: "Nam Á Bank (80%)",
};

function getSettingsKey(userId) {
  return userId ? `${SETTINGS_KEY_PREFIX}_${userId}` : SETTINGS_KEY_PREFIX;
}

export function loadUserSettings(userId = null) {
  try {
    const raw = window.localStorage.getItem(getSettingsKey(userId));
    if (!raw) {
      return { ...DEFAULT_USER_SETTINGS };
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      return { ...DEFAULT_USER_SETTINGS };
    }
    return {
      ...DEFAULT_USER_SETTINGS,
      ...parsed,
    };
  } catch {
    return { ...DEFAULT_USER_SETTINGS };
  }
}

export function saveUserSettings(settings, userId = null) {
  try {
    window.localStorage.setItem(
      getSettingsKey(userId),
      JSON.stringify({
        ...DEFAULT_USER_SETTINGS,
        ...settings,
      })
    );
    return true;
  } catch {
    return false;
  }
}
