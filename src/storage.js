import { serializeState, hydrateState } from "./state.js";

const STORAGE_KEY = "team-window-candidate-session-v1";
let saveTimer = null;

/** 防抖写入 localStorage。 */
export function persistState() {
  if (typeof localStorage === "undefined") return;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(serializeState()));
    } catch (error) {
      console.warn("session 自动保存失败", error);
    }
  }, 250);
}

export function restoreState() {
  if (typeof localStorage === "undefined") return false;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    hydrateState(parsed);
    return true;
  } catch (error) {
    console.warn("session 恢复失败", error);
    return false;
  }
}

export function clearStorage() {
  if (typeof localStorage === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
}
