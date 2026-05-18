# AGENTS.md — 协作守则

这份文档是仓库的**工程纪律层**——给所有 AI agent（Claude Code / Cursor / Codex）以及人类协作者看的"不变规矩"。

⚠️ **它故意只写"几乎不变"的事**：commit 风格、安全规矩、AI 协作守则。
- 当前的**架构选择**（state 怎么管、要不要构建链、要不要第三方依赖）**不在这里**——那些是 v1 的权衡，会随产品演进。它们将来会进 `ARCHITECTURE.md`，那是另一份带版本号的文档。
- **产品决策**（这一轮要做什么 / 不做什么）也不在这里——那些会进 `docs/spec-vN.md`。

如果你正在改这份文档，先问一句：**"这条规矩 6 个月后还成立吗？"** 不成立就别放这里。

---

## 1. 项目快速参考

- **是什么**：纯前端 SPA，候选人 / 团队互看工具（"互看 / Team Window"）
- **跑起来**：项目根目录 `node server.js` → 浏览器开 `http://localhost:5173`（端口被占可 `PORT=5180 node server.js`）
- **测试**：`node test/smoke.mjs`
- **部署**：push 到 `main` → GitHub Actions 自动重新构建 GitHub Pages → 1-2 分钟后 https://2867297362mjb-sketch.github.io/team-window-fro/ 更新

---

## 2. Commit 规矩（Conventional Commits）

### 类型 + 范围

| 类型 | 什么时候用 |
|---|---|
| `feat(<scope>)` | 新增用户能感知到的功能 |
| `fix(<scope>)` | 修 bug |
| `refactor(<scope>)` | 行为不变的代码重构 |
| `chore(<scope>)` | 工具 / 配置 / 文档外的杂活 |
| `docs(<scope>)` | 只改文档 |
| `test(<scope>)` | 只改测试 |

常见 scope（按 `git log --oneline -10` 已存在的为准，不要发明新的）：
`router` / `state` / `views` / `storage` / `export` / `styles` / `data` / `infra`。

### Subject 行
- 祈使句（`add X`，不写 `added X` / `adds X`）
- 冒号后小写
- 上限约 70 字符
- 末尾不加句号

### Body（可选，非琐碎改动建议加）
- 解释 **why**，不解释 what——diff 已经告诉你 what 了
- 与 subject 之间空一行

### 签名（必须）
每个 commit 末尾必须有：

```
Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
```

### Heredoc 提交（避免 shell 转义事故）

```bash
git commit -m "$(cat <<'EOF'
<subject>

<optional body explaining why>

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
EOF
)"
```

---

## 3. Staging 规矩

- **永远不要 `git add -A` 或 `git add .`**。按文件名显式 add。
  - 历史教训：一旦自动 add，本地编辑器生成的杂文件、用户改了一半的草稿都会混进 commit。
- 如果有不确定要不要进 commit 的文件，**先问用户**，别擅自决定。
- 永远不要把这些文件提交进仓库：`.env*` / `*.pem` / `*.key` / `credentials*` / 任何 token / 任何写死的邮箱密码。每次 commit 前扫一遍 `git status`。

---

## 4. 错误处理 / 安全 git 操作

- **pre-commit hook 失败后 → 新建一个 commit**，绝不 `--amend`。hook 失败意味着 commit **没发生**，amend 会改写**上一个**已成功的 commit、静默丢失工作。
- **不强推**：除非用户明说要强推，不然 `git push --force` 永远不允许。
- **不在 main 上直接改**（等有第二个开发者了再启用 branch + PR 流程；目前单人开发可以直接推 main）
- **不动 git config**（user.name / user.email）。需要带身份提交时，用内联 `-c user.name=... -c user.email=...`。
- **不跳 hook**：`--no-verify` / `--no-gpg-sign` 都不允许，除非用户明说。

---

## 5. 安全基线（XSS）

这条**永远不变**：

- **任何用户输入渲染到 DOM 前必须 escape**。用 `src/utils.js` 里的 `escapeHtml`。
- 凡是 `innerHTML = "...${someVar}..."` 这种模板，`someVar` 来自 `state` 或用户输入的，**必须** `${escapeHtml(someVar)}`。
- 候选人姓名、邮箱、note 内容、自由表达——**全部**走 `escapeHtml`。
- 如果未来引入 markdown 渲染，必须用受信任的库 + sanitize，不能自己写 `replace`。

---

## 6. AI Agent 协作守则

这一节是给 Claude Code / Cursor / Codex 等 AI agent 的明确指令。

### 必做
- **改代码前先读完相关文件**。SPA 共享 `state` 这种"全局可变"模式，盲改容易踩到其它 view。
- **生成代码前先 plan**：复述将改哪些文件、为什么改、可能的副作用。用户认可了再动。
- **改完跑一次 `node test/smoke.mjs`**，至少要绿。
- **改完做语法检查**：`node --check src/path/to/changed.js`。
- **每个 commit 解释 why**，不要只 paste 文件名。

### 不做
- **不引入未经讨论的依赖**（npm 包 / 第三方 CDN / 字体服务）。如果觉得有必要，**先问用户、说明权衡**。
- **不擅自 commit**。除非用户明确说"提交"/"推"/"ship"，否则改完只展示 diff，等用户拍板。
- **不擅自重构跟当前任务无关的代码**。如果发现别处有问题，**记下来告诉用户**，让用户决定是否单独修。
- **不创建 `*.md` 文档** 除非用户明确要求（这条文档本身就是用户要求的）。
- **不在 commit message / 代码注释里塞 emoji**，除非用户明确要求。

### 当用户是 PM（不是开发）

- 用大白话解释技术决策，**少用术语**，必要时打比方。
- 涉及"会不会丢数据 / 会不会让用户困惑 / 改完用户能不能感知"这类问题，**主动说**，不要等 PM 来问。
- 给选择时，**给推荐 + 理由**，不要列 5 个方案让 PM 自己选。
- 任何会影响线上 demo 的改动（push 到 main 即触发 Pages 重建），**push 前确认一次**。

---

## 7. 这份文档**不**包含什么

明确写在这里、防止以后糊涂：

- ❌ **架构现状**（state 怎么组织、要不要构建链、要不要第三方依赖）→ 等 `ARCHITECTURE.md` v1 写完再放那
- ❌ **产品方向 / spec**（这一轮做什么、为谁做）→ 进 `docs/spec-vN.md`
- ❌ **设计稿 / 文案规范** → 等需要时单独建文档
- ❌ **任何带有"当前阶段我们暂时不做 X"语气的条款** → 那是架构决策、不是工程纪律

如果你想加一条规矩，先想：「这条规矩 6 个月后会不会变？」会变就别加进这份文档。

---

## 8. 这份文档怎么更新

- 想加 / 改条款 → **先在 commit message 或 PR 里说为什么这条永久成立**
- 改这份文档的 commit 用 `docs(agents):` 前缀
- **删条款也要在 commit 解释为什么**——某条规矩被推翻，未来人需要知道前因后果

---

*最后更新：第一版。*
