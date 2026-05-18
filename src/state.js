import { demoTeamWindow } from "./data/teamWindow.js";
import { workValueQuestions } from "./data/workValueQuestions.js";

/**
 * @typedef {{ id: string, name: string, email: string, startedAt: string, submittedAt: string | null }} Candidate
 *
 * @typedef {{
 *   id: string,
 *   sectionId: string,
 *   paragraphIndex: number,
 *   start: number,
 *   end: number,
 *   text: string,
 *   comment: string,
 *   createdAt: string
 * }} Highlight
 *
 * @typedef {{
 *   id: string,
 *   sectionId: string,
 *   content: string,
 *   createdAt: string
 * }} CandidateNote
 *
 * @typedef {{
 *   eventType: "view" | "highlight" | "note" | "answer",
 *   sectionId: string | null,
 *   content: string,
 *   timestamp: string,
 *   durationSeconds: number
 * }} Trace
 */

export const teamWindow = demoTeamWindow;

/**
 * 全局可变 state。所有写入走 setState / mutateState 包装，以便顺手触发 persistState 自动保存。
 * （为了 v1 简洁，我们直接 export object，view 层手动调用 persist。）
 */
export const state = {
  screen: /** @type {"invite" | "brief" | "workspace" | "selfIntro" | "result"} */ ("invite"),
  candidate: /** @type {Candidate | null} */ (null),
  currentSectionId: teamWindow.sections[0].id,
  viewedSections: new Set([teamWindow.sections[0].id]),
  viewedStartedAt: Date.now(),
  highlights: /** @type {Highlight[]} */ ([]),
  notes: /** @type {CandidateNote[]} */ ([]),
  traces: /** @type {Trace[]} */ ([]),
  workValueAnswers: /** @type {Record<string, string>} */ ({}),
  freeExpression: {
    selfNote: "",
    reactionNote: "",
  },
  continueDecision: /** @type {"" | "want" | "pass"} */ (""),
  isSubmitting: false,
};

export function currentSection() {
  return teamWindow.sections.find((s) => s.id === state.currentSectionId);
}

export function sectionById(sectionId) {
  return teamWindow.sections.find((s) => s.id === sectionId);
}

/** 阅读完成度：6 个 section 都看过算完成，但实际只有 4 个 section。 */
export function readingProgress() {
  return state.viewedSections.size / teamWindow.sections.length;
}

export function workValueAnsweredCount() {
  return workValueQuestions.filter((q) => state.workValueAnswers[q.id]).length;
}

export const SUBMIT_REQUIREMENTS = {
  minWorkValues: Math.ceil(workValueQuestions.length / 2), // 至少答一半
  minSelfNoteChars: 8,
  minReactionNoteChars: 8,
};

/** 候选人可以提交的最低条件：4 块都看过 + 至少答完一半工作观题 + 两段自由表达都不为空。 */
export function canSubmit() {
  return missingForSubmit().length === 0;
}

/** 返回还差哪些条件——空数组表示可以提交。 */
export function missingForSubmit() {
  const missing = [];
  if (state.viewedSections.size < teamWindow.sections.length) {
    missing.push({
      key: "sections",
      label: `还有 ${teamWindow.sections.length - state.viewedSections.size} 块材料没读`,
    });
  }
  const answered = workValueAnsweredCount();
  if (answered < SUBMIT_REQUIREMENTS.minWorkValues) {
    missing.push({
      key: "workValues",
      label: `工作观题答 ${answered}/${SUBMIT_REQUIREMENTS.minWorkValues}（至少答一半）`,
    });
  }
  const selfLen = state.freeExpression.selfNote.trim().length;
  if (selfLen < SUBMIT_REQUIREMENTS.minSelfNoteChars) {
    missing.push({
      key: "selfNote",
      label: `自我描述还差 ${SUBMIT_REQUIREMENTS.minSelfNoteChars - selfLen} 字`,
    });
  }
  const reactionLen = state.freeExpression.reactionNote.trim().length;
  if (reactionLen < SUBMIT_REQUIREMENTS.minReactionNoteChars) {
    missing.push({
      key: "reactionNote",
      label: `看完反应还差 ${SUBMIT_REQUIREMENTS.minReactionNoteChars - reactionLen} 字`,
    });
  }
  return missing;
}

/** 写入一条 trace。 */
export function recordTrace(eventType, payload = {}) {
  state.traces.push({
    eventType,
    sectionId: payload.sectionId ?? state.currentSectionId ?? null,
    content: payload.content || "",
    timestamp: new Date().toISOString(),
    durationSeconds: payload.durationSeconds || 0,
  });
}

/** 切换 section 时把上一段停留时长封成一条 view trace。 */
export function flushViewTrace(nextSectionId) {
  const now = Date.now();
  const durationSeconds = Math.max(1, Math.round((now - state.viewedStartedAt) / 1000));
  const prev = currentSection();
  recordTrace("view", {
    sectionId: state.currentSectionId,
    content: `阅读「${prev?.label || ""}」`,
    durationSeconds,
  });
  state.currentSectionId = nextSectionId;
  state.viewedStartedAt = now;
  state.viewedSections.add(nextSectionId);
}

export function createCandidate(name, email) {
  return {
    id: `candidate-${Date.now()}`,
    name,
    email,
    startedAt: new Date().toISOString(),
    submittedAt: null,
  };
}

/** 把 state 序列化成可以存进 localStorage 的纯对象。 */
export function serializeState() {
  return {
    screen: state.screen,
    candidate: state.candidate,
    currentSectionId: state.currentSectionId,
    viewedSections: [...state.viewedSections],
    highlights: state.highlights,
    notes: state.notes,
    traces: state.traces,
    workValueAnswers: state.workValueAnswers,
    freeExpression: state.freeExpression,
    continueDecision: state.continueDecision,
  };
}

/** 用 localStorage 里的快照覆盖当前 state。 */
export function hydrateState(snapshot) {
  if (!snapshot || typeof snapshot !== "object") return;
  state.screen = snapshot.screen ?? "invite";
  state.candidate = snapshot.candidate ?? null;
  state.currentSectionId = snapshot.currentSectionId ?? teamWindow.sections[0].id;
  state.viewedSections = new Set(snapshot.viewedSections ?? [teamWindow.sections[0].id]);
  state.highlights = snapshot.highlights ?? [];
  state.notes = snapshot.notes ?? [];
  state.traces = snapshot.traces ?? [];
  state.workValueAnswers = snapshot.workValueAnswers ?? {};
  state.freeExpression = snapshot.freeExpression ?? { selfNote: "", reactionNote: "" };
  state.continueDecision = snapshot.continueDecision ?? "";
  state.viewedStartedAt = Date.now();
}

export function resetState() {
  state.screen = "invite";
  state.candidate = null;
  state.currentSectionId = teamWindow.sections[0].id;
  state.viewedSections = new Set([teamWindow.sections[0].id]);
  state.viewedStartedAt = Date.now();
  state.highlights = [];
  state.notes = [];
  state.traces = [];
  state.workValueAnswers = {};
  state.freeExpression = { selfNote: "", reactionNote: "" };
  state.continueDecision = "";
  state.isSubmitting = false;
}
