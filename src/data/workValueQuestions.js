/**
 * 工作观二选一 + 一段自由表达。
 * 这些题不打分、不评判优劣——只是让候选人留下一份"我是怎么工作的"的快照，让 leader 能看到。
 *
 * 题目设计原则：
 *   - 两个选项都不应该"政治正确"，否则候选人会全选 B
 *   - 题目本身要暴露候选人的真实倾向，而不是测能力
 */

/** @typedef {{ id: string, label: string }} WorkValueOption */
/** @typedef {{ id: string, question: string, options: [WorkValueOption, WorkValueOption] }} WorkValueQuestion */

/** @type {WorkValueQuestion[]} */
export const workValueQuestions = [
  {
    id: "workLifeView",
    question: "你怎么看待工作和生活的关系？",
    options: [
      { id: "boundary", label: "工作是工作，下班是下班。好的工作有清晰的边界。" },
      { id: "integrated", label: "工作是我自己的一部分，它会和我的生活、成长融在一起。" },
    ],
  },
  {
    id: "ambiguity",
    question: "面对一个模糊的任务，你的第一反应？",
    options: [
      { id: "scope", label: "先把它拆清楚，确认边界和验收，再开始。" },
      { id: "ship", label: "先动手做一版很糙的，再用产出去对齐。" },
    ],
  },
  {
    id: "ownership",
    question: "看到一个不在你 owner 范围内的问题，你会？",
    options: [
      { id: "respect", label: "先确认这是不是该我管，避免越界。" },
      { id: "act", label: "先动手解决，事后再讨论 ownership。" },
    ],
  },
  {
    id: "aiUsage",
    question: "AI 工具在你日常工作里？",
    options: [
      { id: "assistive", label: "偶尔用，主要靠自己的经验和判断。" },
      { id: "integrated", label: "深度集成在工作流里，没了它会明显慢。" },
    ],
  },
  {
    id: "pace",
    question: "你更倾向于？",
    options: [
      { id: "quick", label: "Quick & dirty——先跑起来再说。" },
      { id: "deliberate", label: "想清楚再下手——一次做对省得回头。" },
    ],
  },
];

export const freeExpressionPrompts = {
  selfNote:
    "有什么是你希望团队提前知道的、关于你工作方式的事？（一两句话即可，不用全面）",
  reactionNote:
    "看完团队介绍后，你想对他们说什么？包括好奇的点、共鸣的点、保留意见、想反问的问题——都可以。",
};
