/**
 * Team Window 是 leader / colleague 想让候选人在面试之前看见的一份"团队真实样态"切片。
 * v1 只有一个 demo 用的示例 team；后续 leader 侧做完之后会改成从存储读取。
 *
 * 每一份 team window 包含 4 个 section（顺序即阅读顺序）：
 *   1. day1        —— Day-1 工作内容 + 这个位置为什么开
 *   2. realProblem —— 团队当下在纠结的一个真实问题
 *   3. collaboration —— 怎么协作 / 怎么吵架 / 怎么和解
 *   4. culture     —— 团队工作方式与文化
 *
 * 每个 section 的 content 是一个段落数组——保持段落级别的粒度，方便候选人针对具体段落留 reaction。
 */

/** @typedef {{ id: string, label: string, title: string, summary: string, content: string[] }} TeamSection */
/** @typedef {{ id: string, teamName: string, position: string, hostName: string, brief: string, sections: TeamSection[] }} TeamWindow */

/** @type {TeamWindow} */
export const demoTeamWindow = {
  id: "ai-tool-team-demo",
  teamName: "一个 AI 协作工具方向的早期项目",
  position: "全栈 / 产品 / 运营 generalist（第 5 号成员）",
  hostName: "团队 leader",
  brief:
    "我们现在 4 个人，做一款帮小团队异步协作的 AI 工具。v1 已经跑通，正在找第 5 号成员。下面这些内容是我们想让你在投简历之前看见的——团队真实样态，不是 JD。",
  sections: [
    {
      id: "day1",
      label: "Day-1",
      title: "Day-1 工作内容 + 这个位置为什么开",
      summary: "新人入职后的真实节奏，以及我们为什么需要这个人。",
      content: [
        "第一周：和现有 4 个成员各做一次一对一，理解每个人手上在做什么、卡在哪里、想推但没空推的事是什么。",
        "第二周开始：选一件你觉得最值得做的事，直接开干。我们没有 PM、没有 specs、没有 backlog——没人会告诉你做什么。",
        "我们开这个位置不是因为某一块缺人手。是因为我们 4 个人每个人都有自己的主线，但有大量「应该有人管但谁都没空管」的事堆着：上线后的客户运营、UI 细节打磨、用户访谈、社区维护、内容更新、增长实验。我们需要一个能自己定义这些工作并推进它们的人，不是一个等 brief 的人。",
        "我们没法承诺你具体做什么，因为这个位置就是为「自己找到要做的事」开的。如果你需要明确 KPI 和职责书才能工作，这里会很难受。",
      ],
    },
    {
      id: "realProblem",
      label: "纠结",
      title: "团队当下在纠结的一个真实问题",
      summary: "我们最近 2 周搁置的一个决策，给你看看我们怎么吵这种事。",
      content: [
        "我们在纠结要不要把现在的 v1 demo 开源。",
        "支持开源：目标用户里有大量开发者，开源能带来天然的第一波传播；早期没有商业化，开源不会失去什么；社区贡献可以补我们没空做的功能。",
        "反对开源：核心模型/数据这层应该 open 到什么程度我们没共识；如果未来商业化走 SaaS，self-host 的用户就不会付费；维护开源项目本身要时间和精力，我们 4 个人没有 bandwidth。",
        "现状：3 票支持、1 票反对，但反对的那个人是负责长期商业模式的合伙人。已经搁置 2 周。",
        "我们把它放在这里不是让你给答案——是想让你看看：我们这种规模的团队真实在为什么样的事情吵架。",
      ],
    },
    {
      id: "collaboration",
      label: "协作",
      title: "团队怎么协作 / 怎么吵架 / 怎么和解",
      summary: "异步、文档驱动、相信 ownership 而非共识。",
      content: [
        "我们没有日常的 standup。Slack 上有一个 #thinking 频道，谁卡住了或者在想什么就甩进去，其他人按自己节奏回。",
        "重要决策都走文档。谁有想法谁评论，截止某个时间点没有强烈反对就执行。",
        "吵架确实会有。最近一次是关于产品命名——一个成员坚持一个很 quirky 的名字，其他人觉得太小众。处理方式是让他写一份「为什么这个名字对」的备忘录，剩下的人各自读完再投。结果他被反向说服了 50%，名字微调后通过。",
        "我们不太相信「客观正确」的决策。我们相信「有人 own 它就比没人 own 强」。所以大部分争论会以「那这件事谁来 own」结束，而不是「我们怎么达成共识」。",
        "我们说话很直接，「我觉得这个不行因为 XXX」是常态。但我们不做人身评价、不阴阳、不背后讨论。",
      ],
    },
    {
      id: "culture",
      label: "文化",
      title: "团队工作方式与文化",
      summary: "AI native、proactive、lean、直接。",
      content: [
        "AI native：我们假设你已经把 AI 工具深度集成到工作流里了，不是偶尔问一下 ChatGPT。运营自己写 prompt 跑客户分析，设计用 AI 出 mood board，工程当然也是。如果你还停留在「AI 是辅助」阶段，节奏会对不齐。",
        "Keep agency and be proactive：我们不会给你 brief，也没人 check 你今天做了什么。卡住了主动喊；看到一件该做的事，主动做。等指令的人在这里会很痛苦。",
        "Bias towards lean：先做一版糙但能跑的看反馈，再决定要不要 polish。完美主义在这里不是优点。",
        "不加班文化但项目周期会赶。我们更像一群成年人在共同推进一件事，不是一份打卡 8 小时的工作。",
      ],
    },
  ],
};
