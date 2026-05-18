# 互看（Team Window · Two-way Look）

面试之前的一次互看。一个团队把自己的真实工作样态（Day-1、当下在纠结的问题、协作方式、文化）放出来给候选人；候选人留下批注、自由 note、工作观和一段自我表达。两边都看见对方之后，各自勾选要不要继续聊。

不打分，不排序，没有 rubric。

## Run

```bash
node server.js
```

访问 http://localhost:5173

直接打开 `index.html` 也能跑（不依赖任何后端或第三方服务）。

## 当前版本：v2（候选人侧）

v1 是 PM Work Sample + 关键词评分（已废弃，代码在 git 历史里）。v2 把产品形态调整成"互看"——

- **没有评分**：去掉了 fitRubric、关键词命中、决策档位、score ring 等
- **可划线 + inline 批注**：候选人选中材料里的任意文字写批注，团队会看到
- **自由 note**：右栏随时记录的自由反应
- **工作观二选一**：5 道题让候选人留下"我是怎么工作的"的快照（无对错）
- **两段自我表达**：关于自己工作方式 + 看完团队后的反应
- **互勾继续**：候选人勾「继续」或「到此为止」，团队也会勾，两边都勾才发起联系

## ICP

小团队 leader / colleague——10 人以下、还在找前 5–15 号成员的早期团队。

他们不缺简历，缺的是"这个人和我们这群人坐在一起会不会松一口气"的判断。这是漏斗里大公司、ATS、测评工具都不服务的空白。

## 流程

1. **Invite**：填姓名 + 邮箱
2. **Brief**：看团队简介 + 使用说明
3. **Workspace**：三栏布局
   - 左：4 块材料的 tab + 阅读轨迹
   - 中：材料正文，可划线 + 写 inline 批注
   - 右：批注卡片列表 + 自由 note 输入
4. **Self-intro**：5 道工作观二选一 + 两段自由表达
5. **Result**：互看结果预览 + 勾选要不要继续 + 导出 JSONL

## 文件结构

```
.
├── index.html          # SPA 入口
├── server.js           # 极简静态文件服务器
├── styles.css          # 所有样式
└── src/
    ├── main.js         # 入口：bind app + restore + render
    ├── router.js       # 屏间路由 + 触发 persist
    ├── state.js        # 全局 state + serialize/hydrate
    ├── storage.js      # localStorage 自动保存 / 恢复
    ├── export.js       # JSONL 导出
    ├── utils.js        # escapeHtml / shortId / formatTime
    ├── data/
    │   ├── teamWindow.js          # 示例 team window 内容
    │   └── workValueQuestions.js  # 工作观题目
    └── views/
        ├── invite.js
        ├── brief.js
        ├── workspace.js
        ├── selfIntro.js
        └── result.js
```

## 数据流

- 候选人 session 全程存在 localStorage（key: `team-window-candidate-session-v1`），刷新不丢
- `Result` 屏可以导出完整 JSONL，包含：session_start、trace_*、highlight_added、note_added、work_values_submitted、candidate_decision
- 单 session 单 candidate；多 candidate / 多 team window 需要后端，暂未做

## 下一步

- **Leader 侧**：让 leader 在工具里创建自己的 team window，生成可分享链接（目前 team window 写死在 `src/data/teamWindow.js`）
- **后端 session**：替代 localStorage，让候选人换设备也能续上
- **团队的"看见候选人"视图**：让 leader 看到候选人留下的批注/note/工作观，并勾选
- **匿名互看 → 双方揭面**：先互看内容再揭身份，进一步降低表演压力

## v2 与 v1 的关键区别

| | v1 | v2 |
|---|---|---|
| 产品形态 | 候选人评估工具 | 双向互看工具 |
| 输出 | 0-100 分 + 8 维 rubric + 决策档位 | 候选人留下的内容 + 双方勾选 |
| 候选人材料 | 虚构 case 题 | 团队真实样态切片 |
| 候选人交互 | 4 字段推进记录 | 划线批注 + 自由 note + 工作观 + 自我表达 |
| 给招聘方的价值 | 替他筛人 / 省时间 | 让他看见对方是谁 |
| ICP | 招聘流程的 hirer | 早期团队 leader / colleague |
