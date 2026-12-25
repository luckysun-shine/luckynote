const icon = (name, size = 24) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">${ICONS[name]}</svg>`;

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
  calOpen: false,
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
    `<button type="button" class="nav-item" data-go="${id}" ${S.page === id ? 'aria-current="page"' : ""}>${icon(S.page === id ? id : `${id}Line`, 25)}<span>${label}</span></button>`;
  $("#nav").innerHTML = `
    <div class="nav-brand"><img src="mark.svg" alt="" />luckynest</div>
    ${item("home", "首页")}${item("bills", "账单")}
    <button type="button" class="nav-add" data-add aria-label="记一笔">${icon("plus", 22)}<span>记一笔</span><kbd>N</kbd></button>
    ${item("stats", "统计")}${item("me", "我的")}`;
}

const scopeSwitch = () => `
  <div class="switch" role="group" aria-label="账本范围">
    ${[["life", "生活"], ["biz", "经营"]]
      .map(([id, l]) => `<button type="button" data-scope="${id}" aria-pressed="${S.scope === id}">${l}</button>`)
      .join("")}
  </div>`;

/* ---------- 首页 ---------- */
function calendar(rows) {
  const days = byDay(rows, DAYS);
  const label = words(S.scope).expense;
  const lead = (new Date(YEAR, MONTH - 1, 1).getDay() + 6) % 7;
  const cells = [...Array(lead).fill(0), ...days.map((_, i) => i + 1)];
  const week = Math.floor((lead + (S.pickedDay || TODAY) - 1) / 7);
  const shown = S.calOpen ? cells : cells.slice(week * 7, week * 7 + 7);
  return `
    <section class="cal" aria-label="每天${label}">
      <div class="cal-head"><h2>每天${label}</h2>
        <button type="button" class="link cal-toggle" data-cal aria-expanded="${S.calOpen}">${S.calOpen ? "只看一周" : "看整月"}${icon("down", 14)}</button></div>
      <div class="cal-grid">${[..."一二三四五六日"].map((d) => `<span aria-hidden="true">${d}</span>`).join("")}${shown
        .map((d) => {
          if (!d) return "<div></div>";
          const v = days[d - 1];
          return `<button type="button" class="day ${d === TODAY ? "today" : ""}" data-day="${d}" ${d > TODAY ? "disabled" : ""} aria-pressed="${d === S.pickedDay}"
            aria-label="${dayName(d)}，${v ? `${label} ${money(v)} 元` : "没有" + label}"><b class="num">${d}</b><small class="num">${v ? whole(v) : ""}</small></button>`;
        })
        .join("")}</div>
    </section>`;
}

function txRow(r) {
  const c = CATS[r.cat];
  const acc = ACCOUNTS.find((a) => a.id === r.account);
  const led = LEDGERS.find((l) => l.id === r.ledger);
  const where = r.ledger === "family" ? led.name : acc.name;
  const meta = [r.note ? c.name : "", r.who, where].filter(Boolean).join("，");
  return `
    <li class="tx ${r.id === S.freshId ? "fresh" : ""}">
      <span class="tx-icon">${icon(c.icon, 20)}</span>
      <div style="min-width:0"><div class="tx-name">${esc(r.note || c.name)}</div><div class="tx-meta">${esc(meta)}</div></div>
      <div class="tx-amt num">${r.type === "income" ? "+" : "−"}${money(r.amount)}</div>
    </li>`;
}

function billList(rows) {
  const days = [...new Set(rows.map((r) => r.day))].sort((a, b) => b - a);
  const w = words(S.scope);
  return `<ul class="sheet-list">${days
    .map((d) => {
      const list = rows.filter((r) => r.day === d).sort((a, b) => b.time.localeCompare(a.time) || b.id - a.id);
      const out = sum(list.filter((r) => r.type === "expense"));
      return `<li class="day-row"><span>${S.pickedDay ? `共 ${list.length} 笔` : dayName(d)}</span>${out ? `<span class="num">${w.expense} ${money(out)}</span>` : ""}</li>${list.map(txRow).join("")}`;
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
  return `<button type="button" class="note" data-cat="${top.c}"><span>${CATS[top.c].name}比上月同期多花 <b class="num">¥${whole(top.diff)}</b></span>${icon("right", 16)}</button>`;
}

function members() {
  const rows = rowsOf(S.scope, S.page === "stats" ? S.kind : "expense");
  const total = sum(rows);
  if (!total) return "";
  const people = [["小林", "var(--data)"], ["小圆", "#a3a3aa"]].map(([n, c]) => ({ n, c, v: sum(rows.filter((r) => r.who === n)) }));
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
    <header class="top"><h1>暖窝一家</h1>${scopeSwitch()}</header>
    ${S.mode === "offline" ? `<div class="offline" role="alert"><p>连不上服务器。现在显示的是 17:40 的数据，暂时不能保存新账。</p><button type="button" data-retry>重新连接</button></div>` : ""}`;

  if (!all.length) {
    return `<div class="page">${head}
      <section class="month"><div class="month-label">${MONTH}月${w.expense}</div><div class="month-amt"><small>¥</small>0.00</div></section>
      <section class="blank"><h2>从今天的第一笔开始</h2><p>早餐、地铁、买菜都行。记下后，每天花了多少会显示在日历上。</p>
        <button type="button" class="primary" data-add style="margin-top:16px;width:100%">记第一笔</button>
        <div class="steps"><button type="button" data-soon="邀请家人">${icon("users")}<span>邀请家人一起记</span>${icon("right", 18)}</button>
        <button type="button" data-soon="设置预算">${icon("target")}<span>定一个每月预算</span>${icon("right", 18)}</button></div>
      </section></div>`;
  }

  const left = BUDGET - spent;
  const daysLeft = DAYS - TODAY + 1;
  const budget =
    S.scope === "life"
      ? `<div class="budget">
          <div class="budget-bar ${left < 0 ? "over" : ""}"><i style="width:${Math.min(100, (spent / BUDGET) * 100)}%"></i></div>
          <div class="budget-line num"><span ${left < 0 ? 'class="alert"' : ""}>${left >= 0 ? `预算还剩 ¥${whole(left)}` : `已超预算 ¥${whole(-left)}`}</span>
          <span>${left >= 0 ? `每天可花约 ¥${whole(left / daysLeft)}` : `预算 ¥${whole(BUDGET)}`}</span></div>
        </div>`
      : "";

  const picked = S.pickedDay;
  const list = picked ? all.filter((r) => r.day === picked) : all.filter((r) => r.day > TODAY - 5);
  return `<div class="page">${head}
    <div class="cols"><div>
      <section class="month" aria-label="本月概况">
        <div class="month-label">${MONTH}月${w.expense}</div>
        <div class="month-amt"><small>¥</small>${money(spent)}</div>
        ${budget}
        <dl class="facts">
          <div><dt>${w.income}</dt><dd class="num">${money(income)}</dd></div>
          <div><dt>${w.left}</dt><dd class="num ${income - spent < 0 ? "alert" : ""}">${money(income - spent)}</dd></div>
        </dl>
      </section>
      ${calendar(out)}
      <div class="main-only-phone">${notice()}</div>
      <section class="bills" aria-live="polite">
        <div class="bills-head"><h2>${picked ? dayName(picked) : "最近"}</h2>
          ${picked ? '<button type="button" class="link" data-clear-day>回到最近</button>' : '<button type="button" class="link" data-go="bills">全部账单</button>'}</div>
        ${list.length ? billList(list) : `<div class="blank"><p style="margin:0">这一天没有记账。</p></div>`}
      </section>
    </div>
    <aside class="aside">
      ${S.scope === "life" ? `<div class="block">${notice()}</div>` : ""}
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
        diff = Math.abs(d) < 1 ? "<small>和上月一样</small>" : `<small class="num">${d > 0 ? "多" : "少"} ${whole(Math.abs(d))}</small>`;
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
        <span style="min-width:0">${cat.name}<span class="rank-bar"><i style="width:${(v / max) * 100}%"></i></span></span>
        <span class="rank-val"><b class="num">${money(v)}</b>${diff}</span>`;
      return `<li>${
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
        .map(([id, l]) => `<button type="button" data-range="${id}" aria-pressed="${S.range === id}">${l}</button>`)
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
        return `<rect x="${i * step + step * 0.2}" y="${bottom - h}" width="${step * 0.6}" height="${h}" rx="5" style="fill:${now ? "var(--data)" : "#c7c7cd"}"/>
          ${top ? `<text x="${i * step + step / 2}" y="${bottom - h - 8}" text-anchor="middle">${whole(v)}</text>` : ""}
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
    ${capped ? `<line x1="0" x2="${W}" y1="${y(BUDGET)}" y2="${y(BUDGET)}" stroke="#8e8e93" stroke-width="1"/><text x="0" y="${y(BUDGET) + 16}">预算 ${whole(BUDGET)}</text>` : ""}
    <path d="${path(now)}L${x(TODAY)} ${bottom}L${x(1)} ${bottom}Z" style="fill:var(--data)" opacity="0.07"/>
    <path d="${path(prev)}" fill="none" stroke="#a3a3aa" stroke-width="2" stroke-linejoin="round"/>
    <path d="${path(now)}" fill="none" style="stroke:var(--data)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    <line x1="${x(at)}" x2="${x(at)}" y1="12" y2="${bottom}" style="stroke:var(--ink)" stroke-width="1" opacity="${hover ? 0.5 : 0}"/>
    ${at <= PREV_DAYS ? `<circle cx="${x(at)}" cy="${y(prev[at - 1])}" r="${hover ? 4 : 0}" fill="#a3a3aa"/>` : ""}
    <circle cx="${x(at)}" cy="${y(now[at - 1])}" r="5" style="fill:var(--data);stroke:var(--ground)" stroke-width="2"/>
    ${[1, 8, 15, 22, 31].map((d) => `<text x="${x(d)}" y="${H - 4}" text-anchor="${d === 1 ? "start" : d === 31 ? "end" : "middle"}">${d}</text>`).join("")}</svg>`;
  $("#legend").innerHTML = `<span><i></i>${hover ? `${at} 日，` : ""}本月 <b class="num">${whole(now[at - 1])}</b></span><span><i class="prev"></i>上月 <b class="num">${whole(prev[at - 1])}</b></span>`;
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
      <div class="switch" role="group" aria-label="类型">${["expense", "income"].map((k) => `<button type="button" data-type="${k}" aria-pressed="${d.type === k}">${w[k]}</button>`).join("")}</div>
      <button type="button" class="ledger" data-pick="ledger" aria-expanded="${d.pick === "ledger"}" aria-label="账本：${ledger.name}">${ledger.name}${icon("down", 14)}</button></div>
    <div class="add-amt" aria-live="polite"><small>¥</small>${d.amount ? esc(d.amount) : '<span class="ghost">0</span>'}<i aria-hidden="true"></i></div>
    <div class="add-body">
      <div class="cats" role="group" aria-label="分类">${cats
        .map((c) => `<button type="button" class="cat" data-pickcat="${c}" aria-pressed="${d.cat === c}"><span class="tx-icon">${icon(CATS[c].icon, 20)}</span>${CATS[c].name}</button>`)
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
}
function go(page) {
  S.page = page;
  S.freshId = null;
  S.pickedDay = null;
  render();
  $("#main").scrollTop = 0;
}

window.addEventListener("pointermove", (e) => {
  const c = e.target.closest?.("#chart[data-kind=month]");
  if (c) {
    const b = c.getBoundingClientRect();
    drawChart(Math.max(1, Math.min(TODAY, Math.round(((e.clientX - b.left - 6) / (b.width - 12)) * (DAYS - 1)) + 1)));
  } else if ($("#chart[data-kind=month]")) drawChart();
});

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
    if (x.device) $("#device").dataset.device = x.device;
    if (x.state) {
      S.mode = x.state;
      S.rows = x.state === "empty" ? [] : [...SAMPLE];
      S.pickedDay = S.freshId = S.draft = S.openCat = null;
      S.calOpen = false;
      S.page = "home";
    }
    b.parentElement.querySelectorAll("button").forEach((n) => n.setAttribute("aria-pressed", n === b));
    if (!$("#layer").hidden) closeAdd();
    return render();
  }
  if (x.soon) return toast(`设计稿里还没做：${x.soon}`);
  if (x.go) return go(x.go);
  if ("add" in x) return openAdd();
  if (x.scope) { S.scope = x.scope; S.pickedDay = S.freshId = S.openCat = null; return render(); }
  if ("cal" in x) { S.calOpen = !S.calOpen; return render(); }
  if (x.day) { S.pickedDay = S.pickedDay === Number(x.day) ? null : Number(x.day); S.freshId = null; return render(); }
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

new ResizeObserver(() => drawChart()).observe($("#device"));
render();
