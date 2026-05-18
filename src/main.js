import { state } from "./state.js";
import { restoreState } from "./storage.js";
import { bindApp, render } from "./router.js";

function boot() {
  const app = document.querySelector("#app");
  if (!app) {
    console.error("缺少 #app 容器");
    return;
  }
  bindApp(app);

  // 尝试从 localStorage 恢复——但只在 candidate 已经填过基本信息时才恢复，
  // 否则一上来就跳 brief/workspace 会让用户莫名其妙
  const restored = restoreState();
  if (!restored || !state.candidate) {
    state.screen = "invite";
  }

  render();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot);
} else {
  boot();
}
