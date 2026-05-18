import { state, createCandidate, resetState } from "../state.js";
import { clearStorage } from "../storage.js";
import { render } from "../router.js";

export function renderInvite(app) {
  app.innerHTML = `
    <main class="app screen center-shell">
      <section class="invite-layout">
        <div class="hero-copy">
          <div>
            <div class="eyebrow">面试之前的一次互看</div>
            <h1>在投简历和面试之间，先互相看见。</h1>
            <p>这不是一份考题。是一个团队在邀请你看见他们真实的工作样态——Day-1 在做什么、他们最近在吵什么、平常怎么协作。看完之后你留下一些反应和一段自我介绍，他们看你的，你看他们的。两边都觉得对，再继续往下。</p>
          </div>
          <div class="stats-row" aria-label="体验要点">
            <div class="stat"><strong>15–25 min</strong><span>建议时长，可按自己节奏阅读</span></div>
            <div class="stat"><strong>4 块内容</strong><span>Day-1、纠结、协作、文化</span></div>
            <div class="stat"><strong>无评分</strong><span>没有 rubric，没有分数，只有一份"你给团队留下的内容"</span></div>
          </div>
        </div>
        <form class="panel invite-card" id="inviteForm">
          <div class="card-head">
            <h2>开始</h2>
            <p>留下你的姓名和邮箱，之后团队能和你联系。</p>
          </div>
          <div class="field">
            <label for="candidateName">姓名</label>
            <input class="input" id="candidateName" name="name" autocomplete="name" required placeholder="例如：林一" />
          </div>
          <div class="field">
            <label for="candidateEmail">邮箱</label>
            <input class="input" id="candidateEmail" name="email" type="email" autocomplete="email" required placeholder="name@example.com" />
          </div>
          <button class="primary-button" type="submit">开始</button>
        </form>
      </section>
    </main>
  `;

  const form = app.querySelector("#inviteForm");
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    // 新一轮 candidate 进入时清空历史 session（避免上次的高亮/反应残留）
    clearStorage();
    resetState();
    const data = new FormData(event.currentTarget);
    state.candidate = createCandidate(
      String(data.get("name")).trim(),
      String(data.get("email")).trim()
    );
    state.screen = "brief";
    render();
  });

  // 预填上次的名字（如果有）
  if (state.candidate?.name) {
    app.querySelector("#candidateName").value = state.candidate.name;
  }
  if (state.candidate?.email) {
    app.querySelector("#candidateEmail").value = state.candidate.email;
  }
}
