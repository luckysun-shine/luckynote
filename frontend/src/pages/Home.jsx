import { useEffect, useMemo, useState } from "react";
import { MonthGrid, YearGrid } from "../calendar.jsx";
import {
  byDate,
  dayName,
  daysInMonth,
  iso,
  mergeCats,
  money,
  shiftMonth,
  signed,
  today,
  todayIso,
  totalBudget,
  useApi,
  whole,
  words,
} from "../lib.js";
import { LoadingCard, TxList, useTxEditor } from "../tx.jsx";
import { CardHead, CatIcon, Facts, Icon, Ring, Stepper, Switch, UserAvatar } from "../ui.jsx";

const QUICK = [
  ["calendar", "日历查账", "calendar"],
  ["budget", "预算管理", "target"],
  ["accounts", "账户资产", "wallet"],
  ["family", "家庭成员", "users"],
];

function hello() {
  const h = new Date().getHours();
  return h < 5 ? "夜深了" : h < 11 ? "早上好" : h < 14 ? "中午好" : h < 18 ? "下午好" : "晚上好";
}

function Hero({ dash, isLife, w, go }) {
  const spent = isLife ? dash.family.expense : dash.business.expense;
  const { m, y, d } = today();
  const budget = isLife ? totalBudget(dash.budgets) : { amount: 0 };
  const left = budget.amount - budget.spent;
  const daysLeft = daysInMonth(y, m) - d + 1;
  return (
    <section className={`card hero ${money(spent).length > 8 ? "long" : ""}`} aria-label="本月概况">
      <div className="month-label">
        {dash.period.month}月{w.expense}
      </div>
      <img className="scene" src="/brand/house.webp" width="560" height="489" alt="" />
      <div className="month-amt num">
        <small>¥</small>
        {money(spent)}
      </div>
      {budget.amount > 0 && (
        <div className="budget num">
          <div className={`bar ${left < 0 ? "over" : ""}`}>
            <i style={{ width: `${Math.min(100, (budget.spent / budget.amount) * 100)}%` }} />
          </div>
          <div className="budget-line">
            <span className={left < 0 ? "alert" : ""}>{left >= 0 ? `预算还剩 ¥${whole(left)}` : `已超预算 ¥${whole(-left)}`}</span>
            {left >= 0 && <span>每天可花约 ¥{whole(left / daysLeft)}</span>}
          </div>
        </div>
      )}
      <button type="button" className="link hero-link" onClick={() => go(isLife ? "budget" : "biz")}>
        <span className="num">
          {!isLife
            ? "经营账单独统计，看经营详情"
            : budget.amount > 0
              ? `${left < 0 ? "" : `已用 ${Math.round((budget.spent / budget.amount) * 100)}%，`}本月预算 ¥${whole(budget.amount)}`
              : "还没有设预算，去定一个"}
        </span>
        <Icon name="chevron-right" size={14} />
      </button>
    </section>
  );
}

function CalendarCard({ cal, view, setView, at, setAt, picked, onPick, w, isLife }) {
  const days = useMemo(() => byDate(cal?.days), [cal]);
  const now = today();
  // 去年 12 月和今年 1 月之间来回翻时，数据要等那一年读回来
  const ready = cal?.year === at.y;
  const step = (n) => {
    const [y, m] = shiftMonth(at.y, at.m, n);
    setAt({ y, m });
  };
  return (
    <section className="card cal" aria-label={`每天${w.expense}`}>
      <CardHead title={`每天${w.expense}`}>
        <Switch
          label="日历范围"
          value={view}
          options={[
            ["week", "周"],
            ["month", "月"],
            ["year", "年"],
          ]}
          onChange={(v) => {
            setView(v);
            if (v === "week") setAt({ y: now.y, m: now.m });
          }}
        />
      </CardHead>
      {view === "month" && (
        <Stepper label={`${at.y}年${at.m}月`} prev="上个月" next="下个月" onPrev={() => step(-1)} onNext={() => step(1)} />
      )}
      {view === "year" && (
        <Stepper
          label={`${at.y}年`}
          prev="上一年"
          next="下一年"
          onPrev={() => setAt({ ...at, y: at.y - 1 })}
          onNext={() => setAt({ ...at, y: at.y + 1 })}
        />
      )}
      {!ready ? (
        <p className="empty-line">正在读取…</p>
      ) : view === "year" ? (
        <div className="grow" key="year">
          <YearGrid
            compact
            year={at.y}
            months={cal.months}
            days={days}
            picked={picked}
            isLife={isLife}
            onPick={(m) => {
              setAt({ ...at, m });
              setView("month");
            }}
          />
        </div>
      ) : (
        <div className={view === "month" ? "grow" : ""} key={`${view}-${at.y}-${at.m}`}>
          <MonthGrid
            year={at.y}
            month={at.m}
            days={days}
            picked={picked}
            word={w.expense}
            week={view === "week" ? (picked?.startsWith(iso(at.y, at.m, 1).slice(0, 7)) ? picked : todayIso()) : null}
            onPick={(d) => onPick(d === picked ? null : d)}
          />
        </div>
      )}
    </section>
  );
}

/** 和上月同期比，哪一类多花得最明显 */
function growth(now, before) {
  const prev = Object.fromEntries(before.map((c) => [c.name, c.value]));
  const top = now.map((c) => ({ name: c.name, diff: c.value - (prev[c.name] || 0) })).sort((a, b) => b.diff - a.diff)[0];
  return top && top.diff >= 100 ? top : null;
}

function FamilyCard({ dash, isLife, go }) {
  const members = dash.members || [];
  if (!isLife || !members.length) return null;
  const hasPrev = dash.previous?.family.expense > 0;
  const up = hasPrev && growth(mergeCats(dash.by_category), mergeCats(dash.previous.by_category));
  return (
    <section className="card">
      <CardHead title="一起记的">
        <button type="button" className="link" onClick={() => go("family")}>
          {members.length} 位家人
          <Icon name="chevron-right" size={14} />
        </button>
      </CardHead>
      <div className="people">
        {members.slice(0, 6).map((m) => (
          <div className="person" key={m.user_id}>
            <UserAvatar user={m} />
            <div>
              <span>{m.display_name}</span>
              <b className="num">¥{money(m.expense)}</b>
            </div>
          </div>
        ))}
      </div>
      {up && (
        <button type="button" className="note" onClick={() => go("stats", { cat: up.name })}>
          <Icon name="bulb" size={20} />
          <span>
            {up.name}比上月同期多花 <b className="num">¥{whole(up.diff)}</b>
          </span>
          <Icon name="chevron-right" size={16} />
        </button>
      )}
    </section>
  );
}

export default function Home({ token, me, go, show, tick, onChanged, freshId }) {
  const [scope, setScope] = useState(() => localStorage.getItem("ln_home_scope") || "life");
  const [view, setView] = useState("week");
  const now = today();
  const [at, setAt] = useState({ y: now.y, m: now.m });
  const [picked, setPicked] = useState(null);
  const isLife = scope === "life";
  const w = words(isLife);

  useEffect(() => localStorage.setItem("ln_home_scope", scope), [scope]);

  const { data: dash } = useApi("/api/v1/dashboard", token, { tick, onError: show });
  const { data: cal } = useApi(`/api/v1/calendar/year?year=${at.y}&scope=${isLife ? "family" : "business"}`, token, {
    tick,
    onError: show,
  });
  const [py, pm, pd] = (picked || "").split("-").map(Number);
  const day = useApi(
    picked && `/api/v1/transactions?year=${py}&month=${pm}&day=${pd}&limit=100&ledger_type=${isLife ? "life" : "business"}`,
    token,
    { tick, onError: show },
  );
  const editor = useTxEditor({ token, me, show, onChanged });

  const head = (
    <header className="top">
      <button type="button" className="who" onClick={() => go("books")} aria-label={`${me?.household?.name || "家庭"}，切换账本`}>
        <img src="/brand/mark.svg" alt="" />
        <span>
          <small>
            {hello()}，{me?.user.display_name}
          </small>
          <strong>
            {me?.household?.name || "我的家庭"}
            <Icon name="chevron-down" size={14} />
          </strong>
        </span>
      </button>
      <Switch
        label="账本范围"
        value={scope}
        options={[
          ["life", "生活"],
          ["biz", "经营"],
        ]}
        onChange={(v) => {
          setScope(v);
          setPicked(null);
        }}
      />
    </header>
  );

  if (!dash) {
    return (
      <div className="page">
        {head}
        <LoadingCard />
      </div>
    );
  }

  const sum = isLife
    ? { income: dash.family.income, expense: dash.family.expense, left: dash.family.balance }
    : { income: dash.business.income, expense: dash.business.expense, left: dash.business.profit };
  const recent = (isLife ? dash.recent : dash.recent_business) || [];
  const cats = mergeCats(isLife ? dash.by_category : dash.by_category_business);
  const isNew = !dash.recent.length && !dash.recent_business.length;
  const rows = picked ? (day.fresh ? day.data : null) : recent.slice(0, 8);

  return (
    <div className="page">
      {head}
      <div className="cols">
        <div className="stack">
          <Hero dash={dash} isLife={isLife} w={w} go={go} />
          <Facts
            items={[
              { label: `本月${w.income}`, value: signed(sum.income), hue: "violet" },
              { label: isLife ? "本月结余" : w.left, value: signed(sum.left), hue: "cyan", bad: sum.left < 0 },
            ]}
          />
          <nav className="card quick" aria-label="常用功能">
            {QUICK.map(([id, label, icon]) => (
              <button key={id} type="button" onClick={() => go(id)}>
                <Icon name={icon} size={24} />
                {label}
              </button>
            ))}
          </nav>
          {isNew ? (
            <section className="card welcome">
              <h2>从今天的第一笔开始</h2>
              <p>早餐、地铁、买菜都行。记下后，每天花了多少会显示在日历上。</p>
              <button type="button" className="btn" onClick={() => go("add")}>
                记第一笔
              </button>
            </section>
          ) : (
            <>
              <CalendarCard
                cal={cal}
                view={view}
                setView={setView}
                at={at}
                setAt={setAt}
                picked={picked}
                onPick={setPicked}
                w={w}
                isLife={isLife}
              />
              {!picked && (
                <div className="phone-only">
                  <FamilyCard dash={dash} isLife={isLife} go={go} />
                </div>
              )}
              <section className="card bills" aria-live="polite">
                <CardHead title={picked ? dayName(picked) : "近期账单"}>
                  {picked ? (
                    <button type="button" className="link" onClick={() => setPicked(null)}>
                      回到近期
                    </button>
                  ) : (
                    <button type="button" className="link" onClick={() => go("bills")}>
                      全部账单
                    </button>
                  )}
                </CardHead>
                {!rows ? (
                  <p className="empty-line">正在读取…</p>
                ) : rows.length ? (
                  <TxList rows={rows} onOpen={editor.open} single={!!picked} freshId={freshId} spentWord={w.expense} />
                ) : (
                  <p className="empty-line">{picked ? "这一天没有记账。" : "这里还没有账单，记下第一笔吧。"}</p>
                )}
              </section>
            </>
          )}
        </div>
        <aside className="aside stack">
          <FamilyCard dash={dash} isLife={isLife} go={go} />
          {cats.length > 0 && (
            <section className="card">
              <CardHead title="花在哪" />
              <Ring cats={cats} total={cats.reduce((s, c) => s + c.value, 0)} label={`${now.m}月${w.expense}`} />
              <ul className="ranks">
                {cats.slice(0, 4).map((c) => (
                  <li key={c.name}>
                    <button type="button" className="rank" onClick={() => go("stats", { cat: c.name, book: scope })}>
                      <CatIcon name={c.name} />
                      <span className="rank-name">{c.name}</span>
                      <span className="rank-val">
                        <b className="num">{money(c.value)}</b>
                        <small className="num">{((c.value / cats.reduce((s, x) => s + x.value, 0)) * 100).toFixed(0)}%</small>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
      {editor.dialog}
    </div>
  );
}
