const ICONS = {
  home: '<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/>',
  bills: '<path d="M8 3h9a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M10 8h6M10 12h6M10 16h4"/>',
  stats: '<path d="M4 19h16"/><path d="M7 15v-4M12 15V6M17 15V9"/>',
  me: '<circle cx="12" cy="8" r="3.5"/><path d="M5 19.5c1.4-3.2 4-4.8 7-4.8s5.6 1.6 7 4.8"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  left: '<path d="M15 6l-6 6 6 6"/>',
  right: '<path d="M9 6l6 6-6 6"/>',
  utensils: '<path d="M4 3v6a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2V3M7 3v18M19 14V3a4 4 0 0 0-4 4v5a2 2 0 0 0 2 2h2zm0 0v7"/>',
  basket: '<path d="M5 11h14l-1 7.5a2 2 0 0 1-2 1.5H8a2 2 0 0 1-2-1.5L5 11z"/><path d="M8.5 11 10 6h4l1.5 5"/>',
  bag: '<path d="M6 8h12l1 12H5L6 8z"/><path d="M9 8a3 3 0 0 1 6 0"/>',
  train: '<rect x="6" y="3.5" width="12" height="14" rx="3"/><path d="M6 11h12M9 14.5h.01M15 14.5h.01M9 17.5 7 21M15 17.5l2 3.5"/>',
  house: '<path d="M4 10.5 12 4l8 6.5"/><path d="M6.5 9.5V20h11V9.5"/><path d="M10 20v-6h4v6"/>',
  coffee: '<path d="M5 9h11v5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V9z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16M6 21h10"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  cap: '<path d="M2.5 9.5 12 4.5l9.5 5-9.5 5-9.5-5z"/><path d="M6.5 11.5v4.2c0 .6 2.4 2.3 5.5 2.3s5.5-1.7 5.5-2.3v-4.2"/>',
  gift: '<rect x="4" y="11" width="16" height="9" rx="1.5"/><path d="M3.5 7.5h17V11h-17zM12 7.5V20M12 7.5C9 7.5 7 6 8 4.5s3.500 0 4 3c.5-3 3-4.500 4-3s-1 3-4 3z"/>',
  briefcase: '<rect x="3.5" y="7" width="17" height="12.500" rx="2"/><path d="M9 7V5.500a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2V7M3.500 12h17"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3z"/><path d="M9 8h6M9 12h6"/>',
  box: '<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9L12 3z"/><path d="M12 12l8-4.500M12 12v9M12 12 4 7.500"/>',
  back: '<path d="M8 6h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H8l-5-6 5-6z"/><path d="M12 10l4 4M16 10l-4 4"/>',
  calendar: '<rect x="3.500" y="5" width="17" height="15.500" rx="2.500"/><path d="M3.500 9.500h17M8 3.500V7M16 3.500V7"/>',
  wallet: '<path d="M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7zm0 0 11-3v3"/><path d="M16 13.500h.01"/>',
  pen: '<path d="M4 20l1-4L16 5l3 3L8 19l-4 1z"/>',
  eye: '<path d="M12 4v9M12 17.500h.01"/><circle cx="12" cy="12" r="9.500"/>',
  users: '<circle cx="9" cy="8" r="3.200"/><path d="M3.500 19c1-3 3-4.500 5.500-4.500s4.500 1.500 5.500 4.500M15.500 5.500a3 3 0 0 1 0 5.500M17 14.800c1.800.6 3 2 3.600 4.200"/>',
};
const icon = (name, size = 22) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const money = (n) => Number(n).toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const whole = (n) => Math.round(n).toLocaleString("zh-CN");
const sum = (rows) => rows.reduce((s, r) => s + r.amount, 0);
const weekday = (d) => "日一二三四五六"[new Date(YEAR, MONTH - 1, d).getDay()];
const dayName = (d) => (d === TODAY ? "今天" : d === TODAY - 1 ? "昨天" : `${MONTH}月${d}日 周${weekday(d)}`);

const S = {
  page: "home",
  scope: "life",
  mode: "normal",
  rows: [...SAMPLE],
  pickedDay: null,
  freshId: null,
  kind: "expense",
  range: "month",
  openCat: null,
  last: { life: { ledger: "mine", account: "wx" }, biz: { ledger: "design", account: "biz" } },
  draft: null,
};

const rowsOf = (scope, type) => S.rows.filter((r) => r.scope === scope && (!type || r.type === type));
const byDay = (rows, days) => {
  const out = Array(days).fill(0);
  rows.forEach((r) => (out[r.day - 1] += r.amount));
  return out;
};
const byCat = (rows) => {
  const m = {};
  rows.forEach((r) => (m[r.cat] = (m[r.cat] || 0) + r.amount));
  return m;
};
const words = (scope) =>
  scope === "life" ? { expense: "支出", income: "收入", left: "结余" } : { expense: "成本", income: "进账", left: "净利" };

/* ---------- 导航 ---------- */
function renderNav() {
  const item = (id, label) =>
    `<button type="button" class="nav-item" data-go="${id}" ${S.page === id ? 'aria-current="page"' : ""}>${icon(id)}<span>${label}</span></button>`;
  $("#nav").innerHTML = `
    <div class="nav-brand"><img src="mark.png" alt="" />luckynest</div>
    ${item("home", "首页")}${item("bills", "账单")}
    <button type="button" class="nav-add" data-add aria-label="记一笔">${icon("plus", 26)}<span>记一笔</span><kbd>N</kbd></button>
    ${item("stats", "统计")}${item("me", "我的")}`;
}

const scopeSwitch = () => `
  <div class="switch" role="group" aria-label="账本范围">
    ${[["life", "生活"], ["biz", "经营"]]
      .map(([id, l]) => `<button type="button" class="hit" data-scope="${id}" aria-pressed="${S.scope === id}">${l}</button>`)
      .join("")}
  </div>`;

/* ---------- 首页 ---------- */
function strip(rows) {
  const days = byDay(rows, DAYS);
  const active = days.filter((v) => v > 0).sort((a, b) => a - b);
  const median = active.length ? active[Math.floor(active.length / 2)] : 0;
  const cap = Math.min(Math.max(...days, 1), Math.max(median * 4, 1));
  const cells = days
    .map((v, i) => {
      const d = i + 1;
      const cls = ["strip-day"];
      if (d > TODAY) cls.push("future");
      else if (v === 0) cls.push("none");
      if (d === TODAY) cls.push("today");
      if (v > cap) cls.push("cut");
      if (d === S.pickedDay) cls.push("on");
      const h = v > 0 && d <= TODAY ? `height:${Math.max(6, (Math.min(v, cap) / cap) * 100)}%` : "";
      return `<div class="${cls.join(" ")}"><i style="${h}"></i></div>`;
    })
    .join("");
  const ticks = [1, 8, 15, 22, TODAY, 31]
    .filter((d, i, a) => a.indexOf(d) === i && (d === TODAY || Math.abs(d - TODAY) > 2))
    .map((d) => `<span class="num ${d === TODAY ? "now" : ""}" style="grid-column:${d}">${d === TODAY ? "今天" : d}</span>`)
    .join("");
  const picked = S.pickedDay || TODAY;
  return `
    <div class="strip ${S.pickedDay ? "picking" : ""}" id="strip" style="--days:${DAYS}" role="slider" tabindex="0"
      aria-label="选择日期查看当天${words(S.scope).expense}" aria-valuemin="1" aria-valuemax="${TODAY}" aria-valuenow="${picked}"
      aria-valuetext="${dayName(picked)}，${words(S.scope).expense} ${money(days[picked - 1])} 元">
      <div class="strip-bars">${cells}</div><div class="strip-ticks" aria-hidden="true">${ticks}</div>
    </div>`;
}

function txRow(r) {
  const c = CATS[r.cat];
  const acc = ACCOUNTS.find((a) => a.id === r.account);
  const led = LEDGERS.find((l) => l.id === r.ledger);
  const where = r.ledger === "family" ? led.name : acc.name;
  const meta = [r.note ? c.name : "", r.who, where].filter(Boolean).join("，");
  return `
    <li class="tx ${r.id === S.freshId ? "fresh" : ""}" style="--c:${c.color}">
      <span class="tx-icon">${icon(c.icon, 20)}</span>
      <div style="min-width:0"><div class="tx-name">${esc(r.note || c.name)}</div><div class="tx-meta">${esc(meta)}</div></div>
      <div class="tx-amt num ${r.type === "income" ? "income" : ""}">${r.type === "income" ? "+" : "−"}${money(r.amount)}</div>
    </li>`;
}

function billList(rows) {
  const days = [...new Set(rows.map((r) => r.day))].sort((a, b) => b - a);
  const w = words(S.scope);
  return `<ul class="sheet-list">${days
    .map((d) => {
      const list = rows.filter((r) => r.day === d).sort((a, b) => b.time.localeCompare(a.time) || b.id - a.id);
      const out = sum(list.filter((r) => r.type === "expense"));
      return `<li class="day-row"><span>${dayName(d)}</span>${out ? `<span class="num">${w.expense} ${money(out)}</span>` : ""}</li>${list.map(txRow).join("")}`;
    })
    .join("")}</ul>`;
}

function notice() {
  if (S.scope !== "life") return "";
  const now = byCat(rowsOf("life", "expense"));
  const before = byCat(PREV.filter((r) => r.scope === "life" && r.type === "expense" && r.day <= TODAY));
  const top = Object.keys(now)
    .map((c) => ({ c, diff: now[c] - (before[c] || 0) }))
    .sort((a, b) => b.diff - a.diff)[0];
  if (!top || top.diff < 100) return "";
  return `<button type="button" class="note" data-cat="${top.c}">${icon("eye", 20)}<span>${CATS[top.c].name}比上月同期多花 <b class="num">¥${whole(top.diff)}</b></span>${icon("right", 18)}</button>`;
}

function members() {
  const rows = rowsOf(S.scope, S.page === "stats" ? S.kind : "expense");
  const total = sum(rows);
  if (!total) return "";
  const people = [["小林", "var(--who-1)"], ["小圆", "var(--who-2)"]].map(([n, c]) => ({ n, c, v: sum(rows.filter((r) => r.who === n)) }));
  return `
    <div class="split" aria-hidden="true">${people.map((p) => (p.v ? `<i style="--c:${p.c};flex:${p.v}"></i>` : "")).join("")}</div>
    <div class="split-key">${people.map((p) => `<div style="--c:${p.c}"><span>${p.n}</span><b class="num">¥${money(p.v)}</b></div>`).join("")}</div>`;
}

function homePage() {
  const w = words(S.scope);
  const out = rowsOf(S.scope, "expense");
  const spent = sum(out);
  const income = sum(rowsOf(S.scope, "income"));
  const all = rowsOf(S.scope);
  const head = `
    <header class="top"><div class="house"><img src="mark.png" alt="" /><h1>暖窝一家</h1></div>${scopeSwitch()}</header>
    ${S.mode === "offline" ? `<div class="offline" role="alert"><p>连不上服务器。现在显示的是 17:40 的数据，暂时不能保存新账。</p><button type="button" data-retry>重新连接</button></div>` : ""}`;

  if (!all.length) {
    return `<div class="page">${head}
      <section class="month"><div class="month-label">${MONTH}月${w.expense}</div><div class="month-amt num"><small>¥</small>0.00</div>${strip([])}</section>
      <section class="blank" style="margin-top:20px"><h2>从今天的第一笔开始</h2><p>早餐、地铁、买菜都行。记下后，今天的柱子就会长出来。</p>
        <button type="button" class="primary" data-add style="margin-top:16px;width:100%">记第一笔</button>
        <div class="steps"><button type="button" data-soon="邀请家人">${icon("users")}<span>邀请家人一起记</span>${icon("right", 18)}</button>
        <button type="button" data-soon="设置预算">${icon("wallet")}<span>定一个每月预算</span>${icon("right", 18)}</button></div>
      </section></div>`;
  }

  const left = BUDGET - spent;
  const daysLeft = DAYS - TODAY + 1;
  const budget =
    S.scope === "life"
      ? `<div class="budget">
          <div class="budget-line"><b>${left >= 0 ? `预算还剩 <span class="num" style="color:inherit">¥${whole(left)}</span>` : `<span class="alert">已超预算 ¥${whole(-left)}</span>`}</b>
          <span class="num">${left >= 0 ? `每天可花约 ¥${whole(left / daysLeft)}` : `预算 ¥${whole(BUDGET)}`}</span></div>
          <div class="budget-bar ${left < 0 ? "over" : ""}"><i style="width:${Math.min(100, (spent / BUDGET) * 100)}%"></i><em style="left:${(TODAY / DAYS) * 100}%"></em></div>
          <div class="budget-key">竖线是今天该到的进度</div>
        </div>`
      : "";

  const picked = S.pickedDay;
  const list = picked ? all.filter((r) => r.day === picked) : all.filter((r) => r.day > TODAY - 5);
  return `<div class="page">${head}
    <div class="cols"><div>
      <section class="month" aria-label="本月概况">
        <div class="month-label"><span>${MONTH}月${w.expense}</span><span>还有 ${DAYS - TODAY} 天</span></div>
        <div class="month-amt num ${S.freshId ? "bump" : ""}"><small>¥</small>${money(spent)}</div>
        ${strip(out)}
        <dl class="facts" style="margin-bottom:0">
          <div><dt>${w.income}</dt><dd class="num income">+${money(income)}</dd></div>
          <div><dt>${w.left}</dt><dd class="num ${income - spent < 0 ? "alert" : ""}">${money(income - spent)}</dd></div>
        </dl>
        ${budget}
      </section>
      <div class="main-only-phone">${notice()}</div>
      <section class="bills" aria-live="polite">
        <div class="bills-head"><h2>${picked ? dayName(picked) : "最近"}</h2>
          ${picked ? '<button type="button" class="link" data-clear-day>回到最近</button>' : '<button type="button" class="link" data-go="bills">全部账单</button>'}</div>
        ${list.length ? billList(list) : `<div class="blank"><p style="margin:0">这一天没有记账。</p></div>`}
      </section>
    </div>
    <aside class="aside">
      ${S.scope === "life" ? `<div class="block" style="margin-top:0">${notice().replace('class="note"', 'class="note" style="margin-top:0"')}</div>` : ""}
      <div class="block"><div class="block-head"><h2>谁记的</h2><span>本月${w.expense}</span></div>${members()}</div>
      <div class="block"><div class="block-head"><h2>花得最多</h2></div>${ranks(byCat(out), null, spent, 4, false)}</div>
    </aside></div></div>`;
}

/* ---------- 统计 ---------- */
function ranks(now, before, total, limit = 99, expandable = true) {
  const list = Object.entries(now).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, limit);
  const max = list.length ? list[0][1] : 1;
  return `<ul class="ranks">${list
    .map(([c, v]) => {
      const cat = CATS[c];
      let diff = "";
      if (before) {
        const d = v - (before[c] || 0);
        const good = S.kind === "expense" ? d < 0 : d > 0;
        diff = Math.abs(d) < 1 ? "<small>和上月一样</small>" : `<small class="num ${good ? "down" : "up"}">${d > 0 ? "多" : "少"} ${whole(Math.abs(d))}</small>`;
      } else diff = `<small class="num">${Math.round((v / total) * 100)}%</small>`;
      const open = expandable && S.openCat === c;
      const more = open
        ? `<div class="rank-more">${rowsOf(S.scope, S.kind)
            .filter((r) => r.cat === c)
            .sort((a, b) => b.amount - a.amount)
            .slice(0, 4)
            .map((r) => `<div><span>${esc(r.note || cat.name)}<small>${dayName(r.day)}</small></span><span class="num">${money(r.amount)}</span></div>`)
            .join("")}</div>`
        : "";
      const body = `<span class="tx-icon">${icon(cat.icon, 20)}</span>
        <span style="min-width:0"><span class="rank-name">${cat.name}</span><span class="rank-bar" style="display:block"><i style="width:${(v / max) * 100}%"></i></span></span>
        <span class="rank-val"><b class="num">${money(v)}</b>${diff}</span>`;
      return `<li style="--c:${cat.color}">${
        expandable ? `<button type="button" class="rank" data-open="${c}" aria-expanded="${open}">${body}</button>` : `<div class="rank">${body}</div>`
      }${more}</li>`;
    })
    .join("")}</ul>`;
}

function yearData() {
  const base = YEAR_BASE[S.scope][S.kind];
  const cats = {};
  const months = YEAR_WAVE.map((f) => {
    let t = 0;
    for (const [c, v] of Object.entries(base)) {
      const x = Math.round(v * (STEADY.includes(c) ? 1 : f));
      cats[c] = (cats[c] || 0) + x;
      t += x;
    }
    return t;
  });
  const prev = PREV.filter((r) => r.scope === S.scope && r.type === S.kind);
  const now = rowsOf(S.scope, S.kind);
  for (const r of [...prev, ...now]) cats[r.cat] = (cats[r.cat] || 0) + r.amount;
  months.push(sum(prev), sum(now));
  return { cats, months };
}

function statsPage() {
  const w = words(S.scope);
  const label = w[S.kind];
  const verb = { life: { expense: "花了", income: "收入" }, biz: { expense: "成本", income: "进账" } }[S.scope][S.kind];
  const month = S.range === "month";
  const now = rowsOf(S.scope, S.kind);
  const total = sum(now);
  const prev = PREV.filter((r) => r.scope === S.scope && r.type === S.kind);
  const before = sum(prev.filter((r) => r.day <= TODAY));
  const diff = total - before;

  const head = `
    <header class="top"><h1>统计</h1>${scopeSwitch()}</header>
    <div class="filters">
      <div class="stepper"><button type="button" aria-label="${month ? "上个月" : "上一年"}" data-soon="切换到更早的时间">${icon("left", 20)}</button>
        <strong class="num">${month ? `${YEAR}年${MONTH}月` : `${YEAR}年`}</strong>
        <button type="button" aria-label="${month ? "下个月" : "下一年"}" disabled>${icon("right", 20)}</button></div>
      <div class="switch" role="group" aria-label="时间范围">${[["month", "月"], ["year", "年"]]
        .map(([id, l]) => `<button type="button" class="hit" style="min-width:48px" data-range="${id}" aria-pressed="${S.range === id}">${l}</button>`)
        .join("")}</div>
    </div>
    <div class="tabs" role="group" aria-label="收支类型">${["expense", "income"]
      .map((k) => `<button type="button" data-kind="${k}" aria-pressed="${S.kind === k}">${w[k]}</button>`)
      .join("")}</div>`;

  if (!total) {
    return `<div class="page">${head}<div class="blank" style="margin-top:20px"><h2>还没有${label}可以统计</h2><p>记下几笔后，这里会告诉你钱花在哪、和上月比是多是少。</p>
      <button type="button" class="primary" data-add style="margin-top:16px">记一笔</button></div></div>`;
  }

  if (!month) {
    const y = yearData();
    const sumY = y.months.reduce((a, b) => a + b, 0);
    const hi = y.months.indexOf(Math.max(...y.months)) + 1;
    return `<div class="page">${head}
      <div class="cols"><div>
        <section class="answer"><h2>今年${verb} <span class="num">¥${whole(sumY)}</span>，${hi} 月最多</h2><p>平均每月 <span class="num">¥${whole(sumY / 12)}</span></p></section>
        <div class="chart" id="chart" data-kind="year"></div>
        <section class="block"><div class="block-head"><h2>按分类</h2><span>占全年</span></div>${ranks(y.cats, null, sumY, 99, false)}</section>
      </div><aside class="aside"><div class="block"><div class="block-head"><h2>谁记的</h2><span>本月${label}</span></div>${members()}</div></aside></div></div>`;
  }

  const same = Math.abs(diff) < 1;
  return `<div class="page">${head}
    <div class="cols"><div>
      <section class="answer"><h2>${same ? `和上月同期一样` : `比上月同期${diff > 0 ? "多" : "少"}${{ expense: S.scope === "life" ? "花" : "支出", income: "收" }[S.kind]}了 <span class="num">¥${whole(Math.abs(diff))}</span>`}</h2>
        <p>到 ${TODAY} 日${verb} <span class="num">¥${money(total)}</span>，上月同期 <span class="num">¥${money(before)}</span></p></section>
      <div class="chart" id="chart" data-kind="month"></div>
      <div class="legend" id="legend"></div>
      <section class="block"><div class="block-head"><h2>按分类</h2><span>和上月同期比</span></div>
        ${ranks(byCat(now), byCat(prev.filter((r) => r.day <= TODAY)), total)}</section>
      <section class="block main-only-phone"><div class="block-head"><h2>谁记的</h2><span>本月${label}</span></div>${members()}</section>
    </div>
    <aside class="aside"><div class="block"><div class="block-head"><h2>谁记的</h2><span>本月${label}</span></div>${members()}</div></aside></div></div>`;
}

const cumulative = (arr) => {
  let t = 0;
  return arr.map((v) => (t += v));
};

function drawChart(hover = null) {
  const el = $("#chart");
  if (!el) return;
  const W = el.clientWidth;
  const H = el.clientHeight;
  const bottom = H - 24;
  if (el.dataset.kind === "year") {
    const { months } = yearData();
    const max = Math.max(...months);
    const step = W / 12;
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="全年每月合计柱状图">${months
      .map((v, i) => {
        const h = Math.max(3, (v / max) * (bottom - 24));
        const now = i + 1 === MONTH;
        const top = v === max || now;
        return `<rect x="${i * step + step * 0.2}" y="${bottom - h}" width="${step * 0.6}" height="${h}" rx="4" style="fill:var(${now ? "--now" : "--bar"})"/>
          ${top ? `<text x="${i * step + step / 2}" y="${bottom - h - 8}" text-anchor="${i === 11 ? "end" : "middle"}" ${i === 11 ? `dx="${step * 0.3}"` : ""}>${whole(v)}</text>` : ""}
          <text x="${i * step + step / 2}" y="${H - 4}" text-anchor="middle">${i + 1}</text>`;
      })
      .join("")}</svg>`;
    return;
  }
  const now = cumulative(byDay(rowsOf(S.scope, S.kind), DAYS)).slice(0, TODAY);
  const prev = cumulative(byDay(PREV.filter((r) => r.scope === S.scope && r.type === S.kind), PREV_DAYS));
  const capped = S.scope === "life" && S.kind === "expense";
  const max = Math.max(now[TODAY - 1], prev[PREV_DAYS - 1], capped ? BUDGET : 0) * 1.06;
  const x = (d) => ((d - 1) / (DAYS - 1)) * (W - 12) + 6;
  const y = (v) => bottom - (v / max) * (bottom - 16);
  const path = (a) => a.map((v, i) => `${i ? "L" : "M"}${x(i + 1).toFixed(1)} ${y(v).toFixed(1)}`).join("");
  const at = hover || TODAY;
  const label = words(S.scope)[S.kind];
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="本月与上月累计${label}对比，到${TODAY}日本月${whole(now[TODAY - 1])}元，上月${whole(prev[TODAY - 1])}元">
    <line x1="0" x2="${W}" y1="${bottom}" y2="${bottom}" style="stroke:var(--line)"/>
    ${capped ? `<line x1="0" x2="${W}" y1="${y(BUDGET)}" y2="${y(BUDGET)}" style="stroke:var(--cap)" stroke-width="1.5"/><text x="0" y="${y(BUDGET) + 16}">预算 ${whole(BUDGET)}</text>` : ""}
    <path d="${path(now)}L${x(TODAY)} ${bottom}L${x(1)} ${bottom}Z" style="fill:var(--brand)" opacity="0.08"/>
    <path d="${path(prev)}" fill="none" style="stroke:var(--prev)" stroke-width="2" stroke-dasharray="4 4" stroke-linejoin="round"/>
    <path d="${path(now)}" fill="none" style="stroke:var(--brand)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    <line x1="${x(at)}" x2="${x(at)}" y1="12" y2="${bottom}" style="stroke:var(--ink)" stroke-width="1" opacity="${hover ? 0.5 : 0}"/>
    ${at <= PREV_DAYS ? `<circle cx="${x(at)}" cy="${y(prev[at - 1])}" r="${hover ? 4 : 0}" style="fill:var(--prev)"/>` : ""}
    <circle cx="${x(at)}" cy="${y(now[at - 1])}" r="5" style="fill:var(--brand);stroke:var(--ground)" stroke-width="2"/>
    ${[1, 8, 15, 22, 31].map((d) => `<text x="${x(d)}" y="${H - 4}" text-anchor="${d === 1 ? "start" : d === 31 ? "end" : "middle"}">${d}</text>`).join("")}</svg>`;
  $("#legend").innerHTML = `<span><i></i>${hover ? `${at} 日，` : ""}本月 <b class="num">${whole(now[at - 1])}</b></span><span><i class="prev"></i>上月 <b class="num">${whole(prev[at - 1])}</b></span>${capped ? '<span><i class="cap"></i>预算</span>' : ""}`;
}

/* ---------- 记一笔 ---------- */
function openAdd() {
  if (!S.draft) {
    S.draft = { type: "expense", amount: "", cat: PICKS[S.scope].expense[0], note: "", day: TODAY, ...S.last[S.scope], pick: "" };
  }
  S.draft.pick = "";
  $("#toast").classList.remove("show");
  $("#app").inert = true;
  $("#layer").hidden = false;
  $("#layer").innerHTML = '<section class="add" role="dialog" aria-modal="true" aria-label="记一笔" tabindex="-1"></section>';
  renderAdd();
  $(".add").focus();
}
function closeAdd() {
  const d = S.draft;
  const kept = d && Number(d.amount) > 0;
  if (!kept) S.draft = null;
  $("#layer").hidden = true;
  $("#layer").innerHTML = "";
  $("#app").inert = false;
  $(".nav-add").focus({ preventScroll: true });
  if (kept) toast(`¥${d.amount} 还没保存，下次打开会接着记`);
}
const draftScope = () => LEDGERS.find((l) => l.id === S.draft.ledger).scope;

function renderAdd() {
  const d = S.draft;
  const scope = draftScope();
  const w = words(scope);
  const cats = PICKS[scope][d.type];
  if (!cats.includes(d.cat)) d.cat = cats[0];
  const ledger = LEDGERS.find((l) => l.id === d.ledger);
  const account = ACCOUNTS.find((a) => a.id === d.account);
  const chip = (id, ic, text) =>
    `<button type="button" class="chip" data-pick="${id}" aria-expanded="${d.pick === id}">${icon(ic, 18)}${esc(text)}</button>`;
  const opts = {
    day: () => [TODAY, TODAY - 1, TODAY - 2].map((n) => `<button type="button" class="chip ${d.day === n ? "on" : ""}" data-set="day" data-val="${n}">${n === TODAY - 2 ? "前天" : dayName(n)}</button>`).join("") + '<button type="button" class="chip" data-soon="选择其他日期">其他日期</button>',
    ledger: () => LEDGERS.map((l) => `<button type="button" class="chip ${d.ledger === l.id ? "on" : ""}" data-set="ledger" data-val="${l.id}">${l.name}</button>`).join(""),
    account: () => ACCOUNTS.map((a) => `<button type="button" class="chip ${d.account === a.id ? "on" : ""}" data-set="account" data-val="${a.id}">${a.name}</button>`).join(""),
    note: () => `<input id="note" value="${esc(d.note)}" maxlength="40" placeholder="例如：和同事吃午饭" aria-label="备注" />`,
  };
  const scrollTop = $(".chips")?.scrollLeft || 0;
  $(".add").innerHTML = `
    <div class="add-head"><button type="button" data-close>关闭</button>
      <div class="switch" role="group" aria-label="类型">${["expense", "income"].map((k) => `<button type="button" class="hit" data-type="${k}" aria-pressed="${d.type === k}">${w[k]}</button>`).join("")}</div>
      <button type="button" class="ledger" data-pick="ledger" aria-expanded="${d.pick === "ledger"}" aria-label="账本：${ledger.name}">${ledger.name}${icon("right", 14)}</button></div>
    <div class="add-amt num" aria-live="polite"><small>¥</small>${d.amount ? esc(d.amount) : '<span class="ghost">0</span>'}<i aria-hidden="true"></i></div>
    <div class="add-body">
      <div class="cats" role="group" aria-label="分类">${cats
        .map((c) => `<button type="button" class="cat" style="--c:${CATS[c].color}" data-pickcat="${c}" aria-pressed="${d.cat === c}"><span class="tx-icon">${icon(CATS[c].icon, 20)}</span>${CATS[c].name}</button>`)
        .join("")}</div>
      <div class="chips">${chip("day", "calendar", d.day === TODAY - 2 ? "前天" : dayName(d.day))}${chip("note", "pen", d.note || "备注")}${chip("account", "wallet", account.name)}</div>
      ${d.pick ? `<div class="options">${opts[d.pick]()}</div>` : ""}
    </div>
    <div class="pad" role="group" aria-label="数字键盘">
      ${["1", "2", "3"].map((k) => `<button type="button" data-key="${k}">${k}</button>`).join("")}<button type="button" class="soft" data-key="back" aria-label="删除一位">${icon("back")}</button>
      ${["4", "5", "6"].map((k) => `<button type="button" data-key="${k}">${k}</button>`).join("")}<button type="button" class="soft" data-save="again">再记一笔</button>
      ${["7", "8", "9"].map((k) => `<button type="button" data-key="${k}">${k}</button>`).join("")}<button type="button" class="save" data-save="done"><span>保存<kbd>回车</kbd></span></button>
      <button type="button" data-key=".">.</button><button type="button" data-key="0">0</button><button type="button" data-key="00">00</button>
    </div>`;
  $(".chips").scrollLeft = scrollTop;
  const note = $("#note");
  if (note) {
    note.focus();
    note.setSelectionRange(note.value.length, note.value.length);
    note.addEventListener("input", () => (d.note = note.value));
  }
}

function tapKey(k) {
  const d = S.draft;
  let a = d.amount;
  if (k === "back") a = a.slice(0, -1);
  else if (k === ".") a = a.includes(".") ? a : (a || "0") + ".";
  else {
    for (const c of k) {
      if (a.includes(".") && a.split(".")[1].length >= 2) break;
      if (!a.includes(".") && a.length >= 7) break;
      a = a === "0" ? c : a + c;
    }
    if (/^0+$/.test(a)) a = "0";
  }
  d.amount = a;
  renderAdd();
}

function save(again) {
  const d = S.draft;
  const amount = Number(d.amount);
  if (!(amount > 0)) return toast("先输入金额，再保存");
  if (S.mode === "offline") return toast("连不上服务器，还没保存。金额已留着，连上后再存");
  const scope = draftScope();
  const r = { id: nextId++, day: d.day, time: "18:02", cat: d.cat, amount, note: d.note.trim(), who: "小林", ledger: d.ledger, account: d.account, type: d.type, scope };
  S.rows.push(r);
  S.last[scope] = { ledger: d.ledger, account: d.account };
  S.freshId = r.id;
  S.pickedDay = null;
  if (S.mode === "empty") S.mode = "normal";
  const text = `已记 ${CATS[r.cat].name} ¥${money(amount)}`;
  const undo = () => {
    S.rows = S.rows.filter((x) => x.id !== r.id);
    S.freshId = null;
    render();
    toast("已撤销这一笔");
  };
  if (again) {
    S.draft = { ...d, amount: "", note: "", pick: "" };
    render();
    renderAdd();
  } else {
    S.draft = null;
    S.scope = scope;
    closeAdd();
    render();
  }
  toast(text, "撤销", undo);
}

/* ---------- 提示 ---------- */
let toastTimer;
function toast(text, action, fn) {
  const el = $("#toast");
  el.innerHTML = `<span>${esc(text)}</span>${action ? `<button type="button">${action}</button>` : ""}`;
  if (action) $("button", el).onclick = fn;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), action ? 6000 : 2800);
}

/* ---------- 渲染与事件 ---------- */
function render() {
  const main = $("#main");
  const top = main.scrollTop;
  renderNav();
  if (S.page === "home") main.innerHTML = homePage();
  else if (S.page === "stats") main.innerHTML = statsPage();
  else main.innerHTML = `<div class="page later"><h1>${S.page === "bills" ? "账单" : "我的"}</h1><p>这一页还没画。首页、记账、统计定稿后，会按同一套规范来做。</p></div>`;
  main.scrollTop = top;
  drawChart();
  bindStrip();
}
function go(page) {
  S.page = page;
  S.freshId = null;
  S.pickedDay = null;
  render();
  $("#main").scrollTop = 0;
}

function pickDay(d) {
  d = Math.max(1, Math.min(TODAY, d));
  if (d === S.pickedDay) return;
  S.pickedDay = d;
  S.freshId = null;
  const focused = document.activeElement?.id === "strip";
  render();
  if (focused) $("#strip").focus({ preventScroll: true });
}
let stripDrag = false;
function bindStrip() {
  const el = $("#strip");
  if (!el) return;
  el.addEventListener("pointerdown", (e) => {
    stripDrag = true;
    el.focus({ preventScroll: true });
    dayFrom(e);
  });
  el.addEventListener("keydown", (e) => {
    const cur = S.pickedDay || TODAY;
    const to = { ArrowLeft: cur - 1, ArrowDown: cur - 1, ArrowRight: cur + 1, ArrowUp: cur + 1, Home: 1, End: TODAY }[e.key];
    if (to) {
      e.preventDefault();
      pickDay(to);
    }
  });
}
function dayFrom(e) {
  const b = $("#strip")?.getBoundingClientRect();
  if (b) pickDay(Math.floor(((e.clientX - b.left) / b.width) * DAYS) + 1);
}
window.addEventListener("pointermove", (e) => {
  if (stripDrag) return dayFrom(e);
  const c = e.target.closest?.("#chart[data-kind=month]");
  if (c) {
    const b = c.getBoundingClientRect();
    drawChart(Math.max(1, Math.min(TODAY, Math.round(((e.clientX - b.left - 6) / (b.width - 12)) * (DAYS - 1)) + 1)));
  } else if ($("#chart[data-kind=month]")) drawChart();
});
["pointerup", "pointercancel"].forEach((n) => window.addEventListener(n, () => (stripDrag = false)));

/* 每次操作都会重画界面；键盘触发时把焦点放回同一个按钮 */
document.addEventListener("click", (e) => {
  if (e.target.id === "layer") return closeAdd();
  const b = e.target.closest("button");
  if (!b) return;
  const attr = [...b.attributes].find((a) => a.name.startsWith("data-"));
  act(b);
  if (e.detail === 0 && attr && !b.isConnected) $(`#device [${attr.name}="${attr.value}"]`)?.focus({ preventScroll: true });
});

function act(b) {
  const x = b.dataset;
  if (b.closest(".review")) {
    if (x.skin) {
      $("#device").dataset.skin = x.skin;
      history.replaceState(null, "", `#${x.skin}`);
    }
    if (x.device) $("#device").dataset.device = x.device;
    if (x.state) {
      S.mode = x.state;
      S.rows = x.state === "empty" ? [] : [...SAMPLE];
      S.pickedDay = S.freshId = S.draft = S.openCat = null;
      S.page = "home";
    }
    b.parentElement.querySelectorAll("button").forEach((n) => n.setAttribute("aria-pressed", n === b));
    if (x.skin) return drawChart();
    if (!$("#layer").hidden) closeAdd();
    return render();
  }
  if (x.soon) return toast(`设计稿里还没做：${x.soon}`);
  if (x.go) return go(x.go);
  if ("add" in x) return openAdd();
  if (x.scope) { S.scope = x.scope; S.pickedDay = S.freshId = S.openCat = null; return render(); }
  if ("clearDay" in x) { S.pickedDay = null; return render(); }
  if (x.cat) { S.kind = "expense"; S.range = "month"; S.openCat = x.cat; go("stats"); return $(`[data-open="${x.cat}"]`).scrollIntoView({ block: "center" }); }
  if ("retry" in x) { S.mode = "normal"; document.querySelectorAll("[data-state]").forEach((n) => n.setAttribute("aria-pressed", n.dataset.state === "normal")); render(); return toast("已连上，数据是最新的"); }
  if (x.kind) { S.kind = x.kind; S.openCat = null; return render(); }
  if (x.range) { S.range = x.range; S.openCat = null; return render(); }
  if (x.open) { S.openCat = S.openCat === x.open ? null : x.open; render(); return $(`[data-open="${x.open}"]`).focus({ preventScroll: true }); }
  if ("close" in x) return closeAdd();
  if (x.type) { S.draft.type = x.type; return renderAdd(); }
  if (x.pickcat) { S.draft.cat = x.pickcat; return renderAdd(); }
  if (x.pick) { S.draft.pick = S.draft.pick === x.pick ? "" : x.pick; return renderAdd(); }
  if (x.set) {
    S.draft[x.set] = x.set === "day" ? Number(x.val) : x.val;
    if (x.set === "ledger") S.draft.account = S.last[draftScope()].account;
    S.draft.pick = "";
    return renderAdd();
  }
  if (x.key) return tapKey(x.key);
  if (x.save) return save(x.save === "again");
}

document.addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const typing = e.target.tagName === "INPUT";
  if ($("#layer").hidden) {
    if (e.key.toLowerCase() === "n" && !typing) { e.preventDefault(); openAdd(); }
    return;
  }
  if (e.key === "Escape") return closeAdd();
  if (e.key === "Enter" && (typing || !e.target.closest("button"))) { e.preventDefault(); return save(false); }
  if (typing) return;
  if (/^[0-9.]$/.test(e.key)) { e.preventDefault(); tapKey(e.key); $(".add").focus(); }
  if (e.key === "Backspace") { e.preventDefault(); tapKey("back"); $(".add").focus(); }
});

const fromLink = $(`.review [data-skin="${CSS.escape(location.hash.slice(1))}"]`);
if (fromLink) act(fromLink);

new ResizeObserver(() => drawChart()).observe($("#device"));
render();
