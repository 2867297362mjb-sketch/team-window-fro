import { state } from "./state.js";
import { persistState } from "./storage.js";
import { renderInvite } from "./views/invite.js";
import { renderBrief } from "./views/brief.js";
import { renderWorkspace } from "./views/workspace.js";
import { renderSelfIntro } from "./views/selfIntro.js";
import { renderResult } from "./views/result.js";

let appEl = null;

export function bindApp(el) {
  appEl = el;
}

export function getApp() {
  return appEl;
}

/** 单一入口：根据 state.screen 派发到对应 view，并顺手 persist 一下。 */
export function render() {
  if (!appEl) return;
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
  persistState();
}
