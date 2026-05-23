import {
  state,
  teamWindow,
  currentSection,
  sectionById,
  flushViewTrace,
  recordTrace,
} from "../state.js";
import { escapeHtml, shortId, formatTime } from "../utils.js";
import { render, navigate } from "../router.js";

/* 动效用：标记"这次 render 是因为刚加了 X / 刚解锁了 X"。
   纯 UI 临时态，不入 state，不进 localStorage；用一次就清。 */
let pendingNewHighlightId = null;
let pendingNewNoteId = null;
let pendingCtaUnlock = false;
let lastViewedCount = null;

const sectionIcons = {
  day1: "1",
  realProblem: "?",
  collaboration: "协",
  culture: "化",
};

/** 拿这个 paragraph 的所有 highlight，按 start 排序。 */
function highlightsFor(sectionId, paragraphIndex) {
  return state.highlights
    .filter((h) => h.sectionId === sectionId && h.paragraphIndex === paragraphIndex)
    .sort((a, b) => a.start - b.start);
}

/** 把一段纯文本 + 高亮信息渲染成带 <mark> 的 HTML。 */
function renderParagraphHtml(text, sectionId, paragraphIndex) {
  const highlights = highlightsFor(sectionId, paragraphIndex);
  if (highlights.length === 0) return escapeHtml(text);
  let html = "";
  let cursor = 0;
  for (const h of highlights) {
    if (h.start < cursor) continue; // 覆盖重叠：保留先创建的，跳过重叠的部分
    html += escapeHtml(text.slice(cursor, h.start));
    const commentAttr = h.comment ? ` title="${escapeHtml(h.comment)}"` : "";
    const flashClass = h.id === pendingNewHighlightId ? " flash-new" : "";
    html += `<mark class="hl${flashClass}" data-highlight-id="${h.id}"${commentAttr}>${escapeHtml(
      text.slice(h.start, h.end)
    )}</mark>`;
    cursor = h.end;
  }
  html += escapeHtml(text.slice(cursor));
  return html;
}

export function renderWorkspace(app) {
  const section = currentSection();
  const total = teamWindow.sections.length;

  // 动效：从"还差 X 块" → "全看完"那一帧，给 CTA 加一次性解锁动画
  const currentCount = state.viewedSections.size;
  if (lastViewedCount === null) {
    lastViewedCount = currentCount; // 首次进 workspace 不触发（包括从 localStorage 恢复）
  } else if (lastViewedCount < total && currentCount >= total) {
    pendingCtaUnlock = true;
  }
  lastViewedCount = currentCount;

  app.innerHTML = `
    <main class="app workspace">
      <header class="topbar">
        <div>
          <button class="nav-back-inline" data-goback type="button">← 上一步</button>
          <div class="eyebrow">互看</div>
          <h2>${escapeHtml(teamWindow.teamName)}</h2>
        </div>
        <div class="topbar-meta">
          <span class="pill">${escapeHtml(state.candidate?.name || "")}</span>
          <span class="pill">${escapeHtml(teamWindow.position)}</span>
          <span class="pill">已看 ${state.viewedSections.size}/${total}</span>
        </div>
        <button class="secondary-button${pendingCtaUnlock ? " cta-unlock-play" : ""}" id="goToSelfIntro" ${
          state.viewedSections.size < total ? "disabled" : ""
        }>${state.viewedSections.size < total ? `还有 ${total - state.viewedSections.size} 块未读` : "继续到自我表达"}</button>
      </header>
      <section class="workspace-grid">
        <aside class="sidebar">
          <div class="sidebar-head">
            <h3>材料</h3>
            <p>按任意顺序读。每读完一块这里会打勾。</p>
          </div>
          <div class="section-list">
            ${teamWindow.sections.map(renderSectionTab).join("")}
          </div>
          <div class="trace-box">
            <h4>阅读轨迹</h4>
            <div class="trace-list">
              ${
                state.traces.slice(-10).reverse().map((t) =>
                  `<div class="trace-item">${escapeHtml(traceLabel(t))}</div>`
                ).join("") || '<div class="trace-item">开始阅读后会自动记录。</div>'
              }
            </div>
          </div>
        </aside>
        <section class="artifact-view">
          <div class="artifact-head">
            <span class="pill">${escapeHtml(section.label)}</span>
            <h3>${escapeHtml(section.title)}</h3>
            <p class="artifact-hint">用鼠标选中任意一段文字 → 写下批注 → 团队会看到。批注是给团队看的，不影响评分（这里没有评分）。</p>
          </div>
          <div class="artifact-content" id="sectionContent" data-section-id="${section.id}">
            ${section.content.map(
              (paragraph, index) => `
                <p class="paragraph" data-section-id="${section.id}" data-paragraph-index="${index}">${renderParagraphHtml(
                  paragraph,
                  section.id,
                  index
                )}</p>
              `
            ).join("")}
          </div>
        </section>
        <aside class="reaction-panel">
          <div class="reaction-head">
            <h3>你给团队留下的</h3>
            <p>批注 ${state.highlights.length} 条 · note ${state.notes.length} 条</p>
          </div>
          <div class="reaction-scroll">
            <div class="highlights-list">
              ${
                state.highlights.length === 0
                  ? '<div class="empty-hint">选中材料里的文字加批注，会显示在这里。</div>'
                  : state.highlights.map(renderHighlightCard).join("")
              }
            </div>
            <div class="notes-section">
              <form class="notes-form" id="notesForm">
                <textarea
                  id="noteInput"
                  class="textarea"
                  rows="2"
                  placeholder="自由 note：看完任何材料后的反应、判断、追问、想反问的问题..."
                ></textarea>
                <button class="secondary-button" type="submit">加入</button>
              </form>
              <div class="notes-list">
                ${
                  state.notes.length === 0
                    ? ""
                    : state.notes.slice().reverse().map(renderNoteCard).join("")
                }
              </div>
            </div>
          </div>
        </aside>
      </section>

      <div class="highlight-popover hidden" id="highlightPopover">
        <div class="popover-quote" id="popoverQuote"></div>
        <textarea
          id="popoverComment"
          class="textarea"
          rows="3"
          placeholder="为这段文字写一个批注：你的反应、共鸣、保留意见，团队会看到。"
        ></textarea>
        <div class="popover-actions">
          <button type="button" class="text-button" id="popoverCancel">取消</button>
          <button type="button" class="primary-button" id="popoverSave">加批注</button>
        </div>
      </div>
    </main>
  `;

  bindWorkspaceEvents();

  // 动画类是"贴一次性纸条"——模板渲染完就撕掉，否则下次 re-render 还会再放一遍
  pendingNewHighlightId = null;
  pendingNewNoteId = null;
  pendingCtaUnlock = false;
}

function renderSectionTab(section) {
  const active = section.id === state.currentSectionId ? "active" : "";
  const viewed = state.viewedSections.has(section.id) ? "viewed" : "";
  return `
    <button class="section-tab ${active} ${viewed}" data-section-id="${section.id}">
      <span class="section-icon">${escapeHtml(sectionIcons[section.id] || "·")}</span>
      <span>
        <strong>${escapeHtml(section.label)}</strong>
        <span>${escapeHtml(section.summary)}</span>
      </span>
    </button>
  `;
}

function renderHighlightCard(highlight) {
  const isNew = highlight.id === pendingNewHighlightId;
  return `
    <article class="highlight-card${isNew ? " card-in" : ""}" data-highlight-card-id="${highlight.id}">
      <header>
        <span class="pill subtle">${escapeHtml(sectionById(highlight.sectionId)?.label || "")}</span>
        <button class="text-button danger" data-delete-highlight="${highlight.id}">删除</button>
      </header>
      <blockquote>「${escapeHtml(highlight.text)}」</blockquote>
      <p>${escapeHtml(highlight.comment) || '<span class="muted">未写批注</span>'}</p>
    </article>
  `;
}

function renderNoteCard(note) {
  const isNew = note.id === pendingNewNoteId;
  return `
    <article class="note-card${isNew ? " card-in" : ""}" data-note-card-id="${note.id}">
      <header>
        <span class="pill subtle">${escapeHtml(sectionById(note.sectionId)?.label || "自由")}</span>
        <span class="muted">${formatTime(note.createdAt)}</span>
        <button class="text-button danger" data-delete-note="${note.id}">删除</button>
      </header>
      <p>${escapeHtml(note.content)}</p>
    </article>
  `;
}

function traceLabel(trace) {
  const time = formatTime(trace.timestamp);
  const sec = sectionById(trace.sectionId);
  const label = sec?.label || "材料";
  if (trace.eventType === "view") return `${time} 读 ${label} ${trace.durationSeconds}s`;
  if (trace.eventType === "highlight") return `${time} 批注 ${label}：${trace.content.slice(0, 18)}`;
  if (trace.eventType === "note") return `${time} note：${trace.content.slice(0, 18)}`;
  return `${time} ${trace.eventType}`;
}

/* ---------- 事件绑定 ---------- */

function bindWorkspaceEvents() {
  // section 切换
  document.querySelectorAll("[data-section-id]").forEach((el) => {
    if (el.tagName !== "BUTTON") return;
    el.addEventListener("click", () => {
      const nextId = el.dataset.sectionId;
      if (nextId !== state.currentSectionId) {
        flushViewTrace(nextId);
        render();
      }
    });
  });

  // free note
  const notesForm = document.querySelector("#notesForm");
  if (notesForm) {
    notesForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const input = document.querySelector("#noteInput");
      const content = input.value.trim();
      if (!content) return;
      const note = {
        id: shortId("note"),
        sectionId: state.currentSectionId,
        content,
        createdAt: new Date().toISOString(),
      };
      state.notes.push(note);
      pendingNewNoteId = note.id;
      recordTrace("note", { content });
      render();
    });
  }

  // 删除 highlight
  document.querySelectorAll("[data-delete-highlight]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.deleteHighlight;
      const card = btn.closest(".highlight-card");
      if (card) {
        card.classList.add("card-leave");
        setTimeout(() => {
          state.highlights = state.highlights.filter((h) => h.id !== id);
          render();
        }, 240);
      } else {
        state.highlights = state.highlights.filter((h) => h.id !== id);
        render();
      }
    });
  });

  // 删除 note
  document.querySelectorAll("[data-delete-note]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.deleteNote;
      const card = btn.closest(".note-card");
      if (card) {
        card.classList.add("card-leave");
        setTimeout(() => {
          state.notes = state.notes.filter((n) => n.id !== id);
          render();
        }, 240);
      } else {
        state.notes = state.notes.filter((n) => n.id !== id);
        render();
      }
    });
  });

  // 跳转 self-intro
  const goSelfIntroBtn = document.querySelector("#goToSelfIntro");
  if (goSelfIntroBtn && !goSelfIntroBtn.disabled) {
    goSelfIntroBtn.addEventListener("click", () => {
      flushViewTrace(state.currentSectionId);
      navigate("selfIntro");
    });
  }

  // 划选 → popover
  bindSelectionFlow();
}

/* ---------- 划线 + 批注 ---------- */

let pendingSelection = null;
let outsideClickBound = false;

function bindSelectionFlow() {
  const content = document.querySelector("#sectionContent");
  const popover = document.querySelector("#highlightPopover");
  if (!content || !popover) return;

  content.addEventListener("mouseup", () => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) return;
    const range = sel.getRangeAt(0);
    const startP = closestParagraph(range.startContainer);
    const endP = closestParagraph(range.endContainer);
    if (!startP || startP !== endP) {
      // 只允许同一段落内的高亮，跨段落直接忽略
      hidePopover();
      return;
    }
    const start = getTextOffset(startP, range.startContainer, range.startOffset);
    const end = getTextOffset(startP, range.endContainer, range.endOffset);
    if (end <= start) return;
    const text = startP.textContent.slice(start, end).trim();
    if (text.length < 2) return;

    // 检查是否和现有 highlight 重叠（重叠就忽略）
    const sectionId = startP.dataset.sectionId;
    const paragraphIndex = Number(startP.dataset.paragraphIndex);
    const existing = highlightsFor(sectionId, paragraphIndex);
    const overlaps = existing.some(
      (h) => !(end <= h.start || start >= h.end)
    );
    if (overlaps) {
      hidePopover();
      return;
    }

    pendingSelection = {
      sectionId,
      paragraphIndex,
      start,
      end,
      text: startP.textContent.slice(start, end),
    };

    showPopover(range);
  });

  document.querySelector("#popoverCancel").addEventListener("click", hidePopover);
  document.querySelector("#popoverSave").addEventListener("click", saveHighlight);

  // 点击外部关闭 popover —— 这是个全局监听器，只绑一次
  if (!outsideClickBound) {
    document.addEventListener("mousedown", (event) => {
      const currentPopover = document.querySelector("#highlightPopover");
      const currentContent = document.querySelector("#sectionContent");
      if (!currentPopover || currentPopover.classList.contains("hidden")) return;
      if (currentPopover.contains(event.target)) return;
      if (currentContent && currentContent.contains(event.target)) return;
      hidePopover();
    });
    outsideClickBound = true;
  }

  // 点击 mark 显示批注（用 alert 不优雅，但 v1 用 title 已经覆盖；这里改成点击聚焦右栏卡片）
  content.querySelectorAll("mark.hl").forEach((mark) => {
    mark.addEventListener("click", () => {
      const id = mark.dataset.highlightId;
      const card = document.querySelector(`[data-highlight-card-id="${id}"]`);
      if (card) {
        card.scrollIntoView({ behavior: "smooth", block: "center" });
        card.classList.add("flash");
        setTimeout(() => card.classList.remove("flash"), 1200);
      }
    });
  });
}

function showPopover(range) {
  const popover = document.querySelector("#highlightPopover");
  const quoteEl = document.querySelector("#popoverQuote");
  const commentEl = document.querySelector("#popoverComment");
  quoteEl.textContent = `「${pendingSelection.text}」`;
  commentEl.value = "";

  const rect = range.getBoundingClientRect();
  popover.classList.remove("hidden");
  // 先 unhide 才能拿到尺寸
  const popoverRect = popover.getBoundingClientRect();
  const left = Math.max(
    16,
    Math.min(
      window.innerWidth - popoverRect.width - 16,
      rect.left + rect.width / 2 - popoverRect.width / 2
    )
  );
  const top = rect.bottom + window.scrollY + 8;
  popover.style.left = `${left}px`;
  popover.style.top = `${top}px`;

  setTimeout(() => commentEl.focus(), 30);
}

function hidePopover() {
  pendingSelection = null;
  const popover = document.querySelector("#highlightPopover");
  if (popover) popover.classList.add("hidden");
  const sel = window.getSelection();
  if (sel) sel.removeAllRanges();
}

function saveHighlight() {
  if (!pendingSelection) return;
  const commentEl = document.querySelector("#popoverComment");
  const comment = commentEl.value.trim();
  const highlight = {
    id: shortId("hl"),
    sectionId: pendingSelection.sectionId,
    paragraphIndex: pendingSelection.paragraphIndex,
    start: pendingSelection.start,
    end: pendingSelection.end,
    text: pendingSelection.text,
    comment,
    createdAt: new Date().toISOString(),
  };
  state.highlights.push(highlight);
  pendingNewHighlightId = highlight.id;
  recordTrace("highlight", {
    sectionId: highlight.sectionId,
    content: comment || `(无批注) ${highlight.text.slice(0, 18)}`,
  });
  hidePopover();
  render();
}

function closestParagraph(node) {
  let el = node;
  if (el && el.nodeType === 3) el = el.parentNode;
  while (el && el !== document.body) {
    if (el.classList && el.classList.contains("paragraph")) return el;
    el = el.parentNode;
  }
  return null;
}

/** 在 paragraph 元素的纯文本里，目标 node + offset 对应的字符位置。 */
function getTextOffset(rootEl, node, offset) {
  let count = 0;
  let done = false;
  function walk(el) {
    if (done) return;
    if (el === node) {
      count += offset;
      done = true;
      return;
    }
    if (el.nodeType === 3) {
      count += el.textContent.length;
      return;
    }
    for (const child of el.childNodes) {
      walk(child);
      if (done) return;
    }
  }
  walk(rootEl);
  return count;
}
