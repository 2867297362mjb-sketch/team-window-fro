import { state, teamWindow } from "./state.js";
import { workValueQuestions } from "./data/workValueQuestions.js";
import { safeFilePart } from "./utils.js";

const SCHEMA_VERSION = "team-window-session-v1";

/** 把 candidate 这一轮的全部内容序列化成 JSONL 字符串。 */
export function buildSessionJsonl() {
  const base = {
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    candidateId: state.candidate?.id || "anonymous",
    teamId: teamWindow.id,
  };
  const lines = [
    {
      ...base,
      eventType: "session_start",
      candidate: state.candidate,
      teamWindow: {
        id: teamWindow.id,
        teamName: teamWindow.teamName,
        position: teamWindow.position,
        sectionIds: teamWindow.sections.map((s) => s.id),
      },
    },
    ...state.traces.map((trace, index) => ({
      ...base,
      eventType: `trace_${trace.eventType}`,
      sequence: index + 1,
      trace,
    })),
    ...state.highlights.map((highlight) => ({
      ...base,
      eventType: "highlight_added",
      highlight,
    })),
    ...state.notes.map((note) => ({
      ...base,
      eventType: "note_added",
      note,
    })),
    {
      ...base,
      eventType: "work_values_submitted",
      workValueAnswers: workValueQuestions.map((q) => ({
        questionId: q.id,
        question: q.question,
        answerId: state.workValueAnswers[q.id] || null,
        answerLabel: q.options.find((o) => o.id === state.workValueAnswers[q.id])?.label || null,
      })),
      freeExpression: state.freeExpression,
    },
    {
      ...base,
      eventType: "candidate_decision",
      submittedAt: state.candidate?.submittedAt || null,
      continueDecision: state.continueDecision,
      viewedSections: [...state.viewedSections],
    },
  ];
  return `${lines.map((line) => JSON.stringify(line)).join("\n")}\n`;
}

export function downloadSessionJsonl() {
  const jsonl = buildSessionJsonl();
  const blob = new Blob([jsonl], { type: "application/x-ndjson;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${safeFilePart(state.candidate?.name || "candidate")}-${safeFilePart(teamWindow.id)}.jsonl`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
