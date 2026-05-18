import { state, teamWindow, sectionById, resetState } from "../state.js";
import { workValueQuestions } from "../data/workValueQuestions.js";
import { escapeHtml, formatTime } from "../utils.js";
import { downloadSessionJsonl } from "../export.js";
import { clearStorage } from "../storage.js";
import { render } from "../router.js";

/**
 * Result 屏的核心：
 *   - 把候选人留给团队的内容预览出来（透明可见）
 *   - 让候选人勾选要不要继续往下（want / pass）
 *   - 提供导出 + 重来
 *   - 不再有任何评分 / rubric / decision-level
 */
export function renderResult(app) {
  const decision = state.continueDecision;
  const decisionLabel = {
    want: "你勾了：想继续聊",
    pass: "你勾了：到此为止",
    "": "还没勾选",
  }[decision];

  app.innerHTML = `
    <main class="app screen">
      <div class="nav-back-row">
        <button class="text-button" data-goback type="button">← 上一步</button>
      </div>
      <section class="result-shell">
        <header class="result-head">
          <div>
            <div class="eyebrow">已提交</div>
            <h1>这是你和团队的互看结果</h1>
            <p>下面这些内容会送到团队那边。团队也会勾选要不要和你继续聊——两边都勾选，才发起联系。</p>
          </div>
          <div class="result-actions">
            <button class="secondary-button" id="exportJsonl">导出 JSONL</button>
            <button class="text-button" id="restart">重新开始</button>
          </div>
        </header>

        <section class="result-grid">
          <article class="panel decision-card">
            <h2>你的决定</h2>
            <p class="muted">${escapeHtml(decisionLabel)}</p>
            <div class="decision-row">
              <button
                class="decision-button ${decision === "want" ? "selected want" : ""}"
                data-decision="want"
              >
                <strong>想和这个团队继续聊</strong>
                <span>团队若也勾选，会通过你的邮箱联系你。</span>
              </button>
              <button
                class="decision-button ${decision === "pass" ? "selected pass" : ""}"
                data-decision="pass"
              >
                <strong>到此为止</strong>
                <span>无需写"不合适"邮件，静默结束。你留下的内容不会被进一步追用。</span>
              </button>
            </div>
          </article>

          <article class="panel preview-card">
            <h2>团队会看到的内容预览</h2>

            <section class="preview-section">
              <h3>你的批注（${state.highlights.length}）</h3>
              ${
                state.highlights.length === 0
                  ? '<p class="muted">没有划线批注。</p>'
                  : `<ul class="preview-list">${state.highlights
                      .map(
                        (h) => `
                          <li>
                            <span class="pill subtle">${escapeHtml(sectionById(h.sectionId)?.label || "")}</span>
                            <blockquote>「${escapeHtml(h.text)}」</blockquote>
                            <p>${escapeHtml(h.comment) || '<span class="muted">未写批注</span>'}</p>
                          </li>
                        `
                      )
                      .join("")}</ul>`
              }
            </section>

            <section class="preview-section">
              <h3>自由 note（${state.notes.length}）</h3>
              ${
                state.notes.length === 0
                  ? '<p class="muted">没有自由 note。</p>'
                  : `<ul class="preview-list plain">${state.notes
                      .map(
                        (n) => `
                          <li>
                            <span class="pill subtle">${escapeHtml(sectionById(n.sectionId)?.label || "自由")}</span>
                            <span class="muted">${formatTime(n.createdAt)}</span>
                            <p>${escapeHtml(n.content)}</p>
                          </li>
                        `
                      )
                      .join("")}</ul>`
              }
            </section>

            <section class="preview-section">
              <h3>工作观</h3>
              <ul class="preview-list plain">
                ${workValueQuestions
                  .map((q) => {
                    const aid = state.workValueAnswers[q.id];
                    const opt = q.options.find((o) => o.id === aid);
                    return `
                      <li>
                        <strong>${escapeHtml(q.question)}</strong>
                        <p>${
                          opt
                            ? escapeHtml(opt.label)
                            : '<span class="muted">未回答</span>'
                        }</p>
                      </li>
                    `;
                  })
                  .join("")}
              </ul>
            </section>

            <section class="preview-section">
              <h3>两段自我表达</h3>
              <div class="preview-block">
                <strong>关于自己的工作方式</strong>
                <p>${escapeHtml(state.freeExpression.selfNote) || '<span class="muted">未填写</span>'}</p>
              </div>
              <div class="preview-block">
                <strong>看完团队介绍后的反应</strong>
                <p>${escapeHtml(state.freeExpression.reactionNote) || '<span class="muted">未填写</span>'}</p>
              </div>
            </section>
          </article>

          <article class="panel team-side-card">
            <h2>团队那边会做什么</h2>
            <ol>
              <li>读完你的批注、note 和自我表达。</li>
              <li>勾选「想继续聊」或「到此为止」。</li>
              <li>如果两边都勾「继续」，他们会用你留下的邮箱联系你；否则静默结束，没有"不合适"邮件。</li>
            </ol>
            <p class="muted">这只是 v1 demo——目前团队那一侧的查看页还没做，但你的 session 数据已经完整记录，可以导出 JSONL 拿去给团队看。</p>
          </article>
        </section>
      </section>
    </main>
  `;

  bindResultEvents();
}

function bindResultEvents() {
  document.querySelectorAll("[data-decision]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.dataset.decision;
      state.continueDecision = state.continueDecision === next ? "" : next;
      render();
    });
  });

  document.querySelector("#exportJsonl").addEventListener("click", downloadSessionJsonl);

  document.querySelector("#restart").addEventListener("click", () => {
    if (!confirm("重新开始会清掉这一轮的所有内容，确定吗？")) return;
    clearStorage();
    resetState();
    render();
  });
}
