import {
  state,
  workValueAnsweredCount,
  canSubmit,
  missingForSubmit,
  recordTrace,
} from "../state.js";
import { workValueQuestions, freeExpressionPrompts } from "../data/workValueQuestions.js";
import { escapeHtml } from "../utils.js";
import { persistState } from "../storage.js";
import { render, navigate, goBack } from "../router.js";

export function renderSelfIntro(app) {
  const answered = workValueAnsweredCount();
  const total = workValueQuestions.length;
  const missing = missingForSubmit();
  const submittable = missing.length === 0;

  app.innerHTML = `
    <main class="app screen">
      <div class="nav-back-row">
        <button class="text-button" data-goback type="button">← 上一步</button>
      </div>
      <section class="self-intro-shell">
        <header class="self-intro-head">
          <div>
            <div class="eyebrow">第二步</div>
            <h1>留下你自己的样子</h1>
            <p>团队会和你的批注、note 一起看到这部分。两边都看完后，再决定要不要继续往下。</p>
          </div>
          <div class="self-intro-meta">
            <span class="pill">工作观 ${answered}/${total}</span>
            <span class="pill">${state.highlights.length} 条批注</span>
            <span class="pill">${state.notes.length} 条 note</span>
          </div>
        </header>

        <section class="panel work-value-card">
          <div class="card-head">
            <h2>关于你的工作方式</h2>
            <p>每题二选一。这里没有对错——只是让团队提前看到你和他们 fit 不 fit。可以跳过你不想答的题。</p>
          </div>
          <div class="work-value-list">
            ${workValueQuestions.map(renderWorkValueQuestion).join("")}
          </div>
        </section>

        <section class="panel free-expression-card">
          <div class="card-head">
            <h2>两段话</h2>
            <p>简短、真实即可，不需要面试腔。</p>
          </div>
          <div class="field">
            <label for="selfNote">${escapeHtml(freeExpressionPrompts.selfNote)}</label>
            <textarea
              id="selfNote"
              class="textarea"
              rows="4"
              data-free-field="selfNote"
              placeholder="例如：我习惯一边做一边想，喜欢主动找事做但不喜欢被排满日历..."
            >${escapeHtml(state.freeExpression.selfNote)}</textarea>
          </div>
          <div class="field">
            <label for="reactionNote">${escapeHtml(freeExpressionPrompts.reactionNote)}</label>
            <textarea
              id="reactionNote"
              class="textarea"
              rows="4"
              data-free-field="reactionNote"
              placeholder="可以挑几个点说。我看完上面材料的一个反应是..."
            >${escapeHtml(state.freeExpression.reactionNote)}</textarea>
          </div>
        </section>

        <footer class="self-intro-footer">
          <button class="text-button" id="backToWorkspace">← 回去再看一眼材料</button>
          <div class="submit-area">
            ${
              submittable
                ? ""
                : `<div class="missing-hint">还差：${missing
                    .map((m) => `<span>${escapeHtml(m.label)}</span>`)
                    .join("")}</div>`
            }
            <button class="primary-button" id="goToResult" ${submittable ? "" : "disabled"}>${
              submittable ? "提交并查看互看结果" : "继续"
            }</button>
          </div>
        </footer>
      </section>
    </main>
  `;

  bindSelfIntroEvents();
}

function renderWorkValueQuestion(question) {
  const answer = state.workValueAnswers[question.id];
  return `
    <fieldset class="work-value-question" data-question-id="${question.id}">
      <legend>${escapeHtml(question.question)}</legend>
      <div class="option-row">
        ${question.options
          .map(
            (opt) => `
              <label class="option-card ${answer === opt.id ? "selected" : ""}">
                <input
                  type="radio"
                  name="${escapeHtml(question.id)}"
                  value="${escapeHtml(opt.id)}"
                  ${answer === opt.id ? "checked" : ""}
                />
                <span>${escapeHtml(opt.label)}</span>
              </label>
            `
          )
          .join("")}
      </div>
    </fieldset>
  `;
}

function bindSelfIntroEvents() {
  document.querySelectorAll(".work-value-question input[type=radio]").forEach((input) => {
    input.addEventListener("change", (event) => {
      const fieldset = event.target.closest(".work-value-question");
      const qid = fieldset.dataset.questionId;
      const previous = state.workValueAnswers[qid];
      state.workValueAnswers[qid] = event.target.value;
      if (previous !== event.target.value) {
        recordTrace("answer", {
          sectionId: null,
          content: `工作观 ${qid} → ${event.target.value}`,
        });
      }
      render();
    });
  });

  document.querySelectorAll("[data-free-field]").forEach((field) => {
    field.addEventListener("input", (event) => {
      const key = event.target.dataset.freeField;
      state.freeExpression[key] = event.target.value;
      updateFooterState();
      // 不全量 re-render，避免输入失焦；persist 在这里手动触发
      persistState();
    });
  });

  document.querySelector("#backToWorkspace").addEventListener("click", () => {
    state.viewedStartedAt = Date.now();
    goBack();
  });

  const goBtn = document.querySelector("#goToResult");
  if (goBtn && !goBtn.disabled) {
    goBtn.addEventListener("click", () => {
      state.candidate.submittedAt = new Date().toISOString();
      navigate("result");
    });
  }
}

function updateFooterState() {
  const btn = document.querySelector("#goToResult");
  if (!btn) return;
  const missing = missingForSubmit();
  const ok = missing.length === 0;
  btn.disabled = !ok;
  btn.textContent = ok ? "提交并查看互看结果" : "继续";

  // 更新或移除 missing-hint
  const submitArea = btn.parentElement;
  let hint = submitArea.querySelector(".missing-hint");
  if (ok) {
    if (hint) hint.remove();
  } else {
    const hintHtml = missing
      .map((m) => `<span>${escapeHtml(m.label)}</span>`)
      .join("");
    if (!hint) {
      hint = document.createElement("div");
      hint.className = "missing-hint";
      submitArea.insertBefore(hint, btn);
    }
    hint.innerHTML = `还差：${hintHtml}`;
  }
}
