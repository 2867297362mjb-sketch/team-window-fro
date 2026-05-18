/**
 * 烟雾测试：直接 import 纯逻辑模块（不含视图），模拟一个完整的 candidate session。
 * 跑：node --experimental-vm-modules test/smoke.mjs   或   node test/smoke.mjs
 */

// 最小 localStorage stub
const memStore = new Map();
globalThis.localStorage = {
  getItem: (k) => memStore.get(k) ?? null,
  setItem: (k, v) => memStore.set(k, String(v)),
  removeItem: (k) => memStore.delete(k),
  clear: () => memStore.clear(),
};

// 一些断言工具
let passed = 0;
let failed = 0;
function check(label, ok, extra) {
  if (ok) {
    passed += 1;
    console.log(`  ✓ ${label}`);
  } else {
    failed += 1;
    console.log(`  ✗ ${label}${extra ? "  · " + extra : ""}`);
  }
}

const {
  state,
  teamWindow,
  currentSection,
  sectionById,
  workValueAnsweredCount,
  canSubmit,
  recordTrace,
  flushViewTrace,
  createCandidate,
  resetState,
} = await import("../src/state.js");
const { persistState, restoreState, clearStorage } = await import("../src/storage.js");
const { buildSessionJsonl } = await import("../src/export.js");
const { workValueQuestions } = await import("../src/data/workValueQuestions.js");

console.log("\n[1] 初始 state");
check("有 4 个 section", teamWindow.sections.length === 4);
check("初始 screen 是 invite", state.screen === "invite");
check("初始 candidate 是 null", state.candidate === null);
check("初始已看 1 个 section（第一块）", state.viewedSections.size === 1);
check("currentSection 工作", currentSection()?.id === teamWindow.sections[0].id);

console.log("\n[2] 候选人填邀请表");
state.candidate = createCandidate("林一", "lin@example.com");
state.screen = "brief";
check("candidate.id 存在", state.candidate.id.startsWith("candidate-"));
check("startedAt 存在", typeof state.candidate.startedAt === "string");
check("submittedAt 仍是 null", state.candidate.submittedAt === null);

console.log("\n[3] 走 workspace：切换并 flushView 4 个 section");
state.screen = "workspace";
state.viewedStartedAt = Date.now() - 5000;
flushViewTrace(teamWindow.sections[1].id);
flushViewTrace(teamWindow.sections[2].id);
flushViewTrace(teamWindow.sections[3].id);
check("4 个 section 全部已看", state.viewedSections.size === 4);
check("有 3 条 view trace", state.traces.filter((t) => t.eventType === "view").length === 3);
check(
  "view trace 都带 durationSeconds",
  state.traces.every((t) => t.eventType !== "view" || t.durationSeconds >= 1)
);

console.log("\n[4] 加 highlight 和 note");
const sec1 = teamWindow.sections[0];
state.highlights.push({
  id: "hl-1",
  sectionId: sec1.id,
  paragraphIndex: 0,
  start: 0,
  end: 5,
  text: sec1.content[0].slice(0, 5),
  comment: "这一句让我想起以前的团队",
  createdAt: new Date().toISOString(),
});
recordTrace("highlight", { sectionId: sec1.id, content: "这一句让我想起以前的团队" });
state.notes.push({
  id: "note-1",
  sectionId: sec1.id,
  content: "Day-1 这种「自己定义工作」对我是吸引",
  createdAt: new Date().toISOString(),
});
recordTrace("note", { sectionId: sec1.id, content: state.notes[0].content });
check("1 条 highlight", state.highlights.length === 1);
check("1 条 note", state.notes.length === 1);
check(
  "highlight trace 已记录",
  state.traces.some((t) => t.eventType === "highlight")
);

console.log("\n[5] self-intro：工作观 + 自由表达");
// 全答
for (const q of workValueQuestions) {
  state.workValueAnswers[q.id] = q.options[0].id;
}
check("工作观答 5/5", workValueAnsweredCount() === workValueQuestions.length);
state.freeExpression.selfNote = "我习惯边做边想，不喜欢被日历排满。";
state.freeExpression.reactionNote = "看到你们的协作方式我有点紧张但也很想尝试。";
check("canSubmit 应该为 true（4 个 section + 工作观 + 两段表达）", canSubmit() === true);

console.log("\n[6] persist → clear in-memory → restore");
state.continueDecision = "want";
state.candidate.submittedAt = new Date().toISOString();
state.screen = "result";
persistState();
// 强制等 persist 防抖落地
await new Promise((r) => setTimeout(r, 400));
const beforeReset = {
  candidateName: state.candidate.name,
  highlightCount: state.highlights.length,
  noteCount: state.notes.length,
  workValueAnswerCount: Object.keys(state.workValueAnswers).length,
  decision: state.continueDecision,
  screen: state.screen,
  selfNote: state.freeExpression.selfNote,
};
resetState();
check("reset 后 candidate 为 null", state.candidate === null);
check("reset 后 highlight 为空", state.highlights.length === 0);
check("reset 后 screen=invite", state.screen === "invite");

const restored = restoreState();
check("restore 返回 true", restored === true);
check("restore 后 candidate name 恢复", state.candidate?.name === beforeReset.candidateName);
check("restore 后 highlight 数量恢复", state.highlights.length === beforeReset.highlightCount);
check(
  "restore 后 workValueAnswers 数量恢复",
  Object.keys(state.workValueAnswers).length === beforeReset.workValueAnswerCount
);
check("restore 后 decision 恢复", state.continueDecision === beforeReset.decision);
check("restore 后 screen 恢复", state.screen === beforeReset.screen);
check("restore 后 selfNote 恢复", state.freeExpression.selfNote === beforeReset.selfNote);
check("restore 后 viewedSections 是 Set", state.viewedSections instanceof Set);

console.log("\n[7] JSONL export 结构");
const jsonl = buildSessionJsonl();
const lines = jsonl.trim().split("\n").map((l) => JSON.parse(l));
check("有 session_start", lines.some((l) => l.eventType === "session_start"));
check("有 trace_view", lines.some((l) => l.eventType === "trace_view"));
check("有 trace_highlight", lines.some((l) => l.eventType === "trace_highlight"));
check("有 trace_note", lines.some((l) => l.eventType === "trace_note"));
check("有 highlight_added", lines.some((l) => l.eventType === "highlight_added"));
check("有 note_added", lines.some((l) => l.eventType === "note_added"));
check("有 work_values_submitted", lines.some((l) => l.eventType === "work_values_submitted"));
check("有 candidate_decision", lines.some((l) => l.eventType === "candidate_decision"));
const decision = lines.find((l) => l.eventType === "candidate_decision");
check("decision 值是 want", decision?.continueDecision === "want");
check("decision 里有 viewedSections", Array.isArray(decision?.viewedSections));
const workValues = lines.find((l) => l.eventType === "work_values_submitted");
check("work values 包含所有 5 题", workValues?.workValueAnswers?.length === workValueQuestions.length);
check("work values 题目带 label", workValues?.workValueAnswers?.every((a) => a.answerLabel));

console.log("\n[8] canSubmit 各边界条件");
resetState();
clearStorage();
state.candidate = createCandidate("a", "a@x.com");
state.viewedSections = new Set(teamWindow.sections.map((s) => s.id));
for (const q of workValueQuestions) state.workValueAnswers[q.id] = q.options[0].id;
state.freeExpression = { selfNote: "这是一段足够长的自我描述", reactionNote: "这是看完之后的反应也够长" };
check("所有条件满足时 canSubmit=true", canSubmit() === true);
state.freeExpression.selfNote = "短";
check("selfNote 太短时 canSubmit=false", canSubmit() === false);
state.freeExpression.selfNote = "已填够长";
state.viewedSections = new Set([teamWindow.sections[0].id, teamWindow.sections[1].id]);
check("只看 2/4 个 section 时 canSubmit=false", canSubmit() === false);
state.viewedSections = new Set(teamWindow.sections.map((s) => s.id));
state.workValueAnswers = {};
check("工作观 0 题时 canSubmit=false", canSubmit() === false);

console.log("\n--------------------------------");
console.log(`${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
