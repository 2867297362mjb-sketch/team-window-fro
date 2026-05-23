import { state } from "./state.js";
import { persistState } from "./storage.js";
import { renderInvite } from "./views/invite.js";
import { renderBrief } from "./views/brief.js";
import { renderWorkspace } from "./views/workspace.js";
import { renderSelfIntro } from "./views/selfIntro.js";
import { renderResult } from "./views/result.js";

let appEl = null;
let lastRenderedScreen = null;

/** 流程顺序——返回 / 浏览器后退按钮按这个顺序回退。 */
export const SCREEN_ORDER = ["invite", "brief", "workspace", "selfIntro", "result"];

export function bindApp(el) {
  appEl = el;
}

export function getApp() {
  return appEl;
}

/**
 * 前进式导航：写一条历史 + 切 screen + 重渲。
 * 各 view 应优先用这个，而不是直接改 state.screen。
 */
export function navigate(screen) {
  if (state.screen === screen) {
    render();
    return;
  }
  history.pushState({ screen }, "");
  state.screen = screen;
  render();
}

/**
 * 后退一屏（按 SCREEN_ORDER）。优先调用浏览器 history.back()
 * 以保持 url 历史与 UI 一致；若历史栈底就是当前屏（无可后退），
 * 退到 SCREEN_ORDER 上的上一屏。
 */
export function goBack() {
  const idx = SCREEN_ORDER.indexOf(state.screen);
  if (idx <= 0) return; // invite 屏不再后退
  const prev = SCREEN_ORDER[idx - 1];
  // 历史栈里有上一条且就是 prev，直接走浏览器 back，保证 url 同步
  if (history.state?.screen && history.state.screen === state.screen) {
    history.back();
  } else {
    history.pushState({ screen: prev }, "");
    state.screen = prev;
    render();
  }
}

/** 浏览器后退/前进触发：同步 state.screen 后重渲，不再 pushState。 */
export function onPopstate(event) {
  const target = event.state?.screen || "invite";
  state.screen = target;
  render();
}

/**
 * 启动时按当前 screen 重建一条完整的历史栈
 * （invite → ... → 当前 screen）。这样无论从哪个屏刷新进来，
 * 浏览器后退按钮都能按流程顺序退回去。
 */
export function initHistory() {
  const idx = Math.max(0, SCREEN_ORDER.indexOf(state.screen));
  history.replaceState({ screen: SCREEN_ORDER[0] }, "");
  for (let i = 1; i <= idx; i++) {
    history.pushState({ screen: SCREEN_ORDER[i] }, "");
  }
}

/** 单一入口：根据 state.screen 派发到对应 view，并顺手 persist 一下。 */
export function render() {
  if (!appEl) return;
  const screenChanged = lastRenderedScreen !== state.screen;
  switch (state.screen) {
    case "invite":
      renderInvite(appEl);
      break;
    case "brief":
      renderBrief(appEl);
      break;
    case "workspace":
      renderWorkspace(appEl);
      break;
    case "selfIntro":
      renderSelfIntro(appEl);
      break;
    case "result":
      renderResult(appEl);
      break;
    default:
      renderInvite(appEl);
  }
  if (appEl) {
    // 屏间切换：只在 screen 实际切换时触发 .screen-enter 入场动画，
    // 屏内 re-render（如加 highlight）不重放，避免视觉抖动
    if (screenChanged) {
      const inner = appEl.firstElementChild;
      if (inner) {
        inner.classList.remove("screen-enter");
        void inner.offsetWidth; // 强制 reflow 让 CSS animation 从头开始
        inner.classList.add("screen-enter");
      }
    }
    // 任何带 data-goback 属性的按钮统一接 goBack（每屏不用各自 bind）
    appEl.querySelectorAll("[data-goback]").forEach((btn) => {
      btn.addEventListener("click", goBack);
    });
  }
  lastRenderedScreen = state.screen;
  persistState();
}
