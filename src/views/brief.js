import { state, teamWindow, recordTrace } from "../state.js";
import { escapeHtml } from "../utils.js";
import { navigate } from "../router.js";

export function renderBrief(app) {
  app.innerHTML = `
    <main class="app screen center-shell">
      <section class="brief-layout">
        <div class="hero-copy">
          <div class="nav-back-row">
            <button class="text-button" data-goback type="button">← 上一步</button>
          </div>
          <div>
            <div class="eyebrow">这个团队是谁</div>
            <h1>${escapeHtml(teamWindow.teamName)}</h1>
            <p>${escapeHtml(teamWindow.brief)}</p>
          </div>
          <div class="stats-row">
            <div class="stat"><strong>${escapeHtml(teamWindow.position)}</strong><span>这个位置</span></div>
            <div class="stat"><strong>4 块材料</strong><span>Day-1、纠结、协作、文化</span></div>
            <div class="stat"><strong>对等</strong><span>你看团队，团队看你的反应。</span></div>
          </div>
        </div>
        <div class="panel brief-card">
          <div class="card-head">
            <div class="eyebrow">怎么用</div>
            <h2>读 + 留反应</h2>
          </div>
          <div class="brief-body">
            <div class="brief-item">
              <span>1</span>
              <strong>读每一块材料。可以用鼠标选中任意一段文字，写下你的 inline 评论；也可以随时在右栏写自由 note。</strong>
            </div>
            <div class="brief-item">
              <span>2</span>
              <strong>读完之后，回答几道关于你工作方式的二选一题，并留下一段你想让团队看到的自我表达。</strong>
            </div>
            <div class="brief-item">
              <span>3</span>
              <strong>你勾选要不要和这个团队继续往下；他们也会勾选。两边都勾才发起联系。</strong>
            </div>
          </div>
          <button class="primary-button" id="startWorkspace">进入材料</button>
        </div>
      </section>
    </main>
  `;

  app.querySelector("#startWorkspace").addEventListener("click", () => {
    state.viewedStartedAt = Date.now();
    recordTrace("view", {
      sectionId: state.currentSectionId,
      content: "进入材料，默认打开第一块",
      durationSeconds: 0,
    });
    navigate("workspace");
  });
}
