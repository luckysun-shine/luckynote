import { useEffect, useMemo, useState } from "react";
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
  totalBudget,
  useApi,
  whole,
  words,
} from "../lib.js";
import { LoadingCard, useTxEditor } from "../tx.jsx";
import { CardHead, CatIcon, Icon, LineChart, Ring, Stepper, Switch, UserAvatar } from "../ui.jsx";

const pct = (v) => `${v > 0 ? "+" : ""}${Number(v).toFixed(1)}%`;
const delta = (v) => (v ? `${v > 0 ? "+" : "−"}¥${money(Math.abs(v))}` : "持平");

/** 分析接口读不到时，用总览数据写一段最基本的总结 */
function fallbackInsights({ period, w, kind, total, cats, avg, members }) {
  const parts = [`${period}${w[kind]}合计 ¥${money(total)}。`];
  if (cats[0]) parts.push(`${cats[0].name}占比最高（${((cats[0].value / total) * 100).toFixed(1)}%）。`);
  if (avg > 0) parts.push(`日均约 ¥${money(avg)}。`);
  if (members[0]?.value > 0) parts.push(`${members[0].display_name}本期${w[kind]}较多。`);
  return { summary_text: parts.join("") };
}

function Insights({ data, w, kind, go }) {
  const { totals, anomalies = [], savings_hints: hints = [] } = data;
  const than = data.compare_period?.label || "上期";
  return (
    <section className="card insights">
      <CardHead title="智能分析">
        <span>按规则统计，不用大模型</span>
      </CardHead>
      <p>{data.summary_text || "数据还不够，多记几笔再来看。"}</p>
      {totals && (
        <dl className="versus">
          <div>
            <dt>
              {w[kind]}较{than}
            </dt>
            <dd className="num">{totals.delta_pct ? pct(totals.delta_pct) : "持平"}</dd>
            <dd className="num">{delta(totals.delta)}</dd>
          </div>
          {kind === "expense" && (
            <div>
              <dt>结余较{than}</dt>
              <dd className="num">{delta(totals.balance_delta)}</dd>
            </div>
          )}
          {totals.prev_focus != null && (
            <p className="num">
              {than}
              {w[kind]} ¥{money(totals.prev_focus)}，本期 ¥{money(totals.focus)}
            </p>
          )}
        </dl>
      )}
      {anomalies.length > 0 && (
        <>
          <h3>需要留意</h3>
          <ul>
            {anomalies.map((a, i) => (
              <li key={i} className={`sev-${a.severity || "info"}`}>
                <Icon name="warning" size={20} />
                <div>
                  <b>{a.title}</b>
                  <p>{a.detail}</p>
                  {a.type === "spike_day" && a.ref?.date && (
                    <button type="button" className="link" onClick={() => go("calendar", { date: a.ref.date })}>
                      去日历看这一天
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      {hints.length > 0 && (
        <>
          <h3>{kind === "expense" ? "可以省的地方" : "收入结构"}</h3>
          <ul>
            {hints.map((h, i) => (
              <li key={i}>
                <Icon name="bulb" size={20} />
                <div>
                  <b>{h.title}</b>
                  <p>{h.detail}</p>
                  {h.estimate_save > 0 && <p className="save num">预估可关注约 ¥{money(h.estimate_save)}</p>}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

export default function Stats({ token, me, go, show, tick, onChanged, params }) {
  const now = today();
  const [book, setBook] = useState(params?.book || "life");
  const [kind, setKind] = useState("expense");
  const [range, setRange] = useState("month");
  const [at, setAt] = useState([now.y, now.m]);
  const [cat, setCat] = useState(params?.cat || null);
  const [hover, setHover] = useState(null);
  const [year, month] = at;
  const isLife = book === "life";
  const isYear = range === "year";
  const w = words(isLife);
  const word = w[kind];
  const isNow = year === now.y && (isYear || month === now.m);
  const [py, pm] = shiftMonth(year, month, -1);
  const scope = isLife ? "family" : "business";
  const opts = { tick, onError: show };

  const gran = isYear ? "granularity=year" : `month=${month}&granularity=month`;
  const { data: dash } = useApi(`/api/v1/dashboard?year=${year}&${gran}`, token, opts);
  const { data: cal } = useApi(`/api/v1/calendar/year?year=${year}&scope=${scope}`, token, opts);
  const { data: calPrev } = useApi(!isYear && py !== year ? `/api/v1/calendar/year?year=${py}&scope=${scope}` : null, token, opts);
  const insights = useApi(`/api/v1/insights?year=${year}&${gran}&scope=${isLife ? "life" : "business"}&kind=${kind}`, token, { tick });
  const detail = useApi(
    cat && !isYear
      ? `/api/v1/transactions?year=${year}&month=${month}&tx_type=${kind}&ledger_type=${isLife ? "life" : "business"}&limit=500`
      : null,
    token,
    opts,
  );
  const editor = useTxEditor({ token, me, show, onChanged });

  useEffect(() => setHover(null), [book, kind, range, year, month]);

  const days = useMemo(() => byDate([...(calPrev?.days || []), ...(cal?.days || [])]), [cal, calPrev]);
  const ready =
    dash &&
    cal?.year === year &&
    dash.period.year === year &&
    (isYear ? dash.period.granularity === "year" : dash.period.month === month && dash.period.granularity === "month");

  const reset = (fn) => (v) => {
    fn(v);
    setCat(null);
  };
  const step = (n) => reset(setAt)(isYear ? [year + n, month] : shiftMonth(year, month, n));

  const head = (
    <>
      <header className="top">
        <button type="button" className="who" onClick={() => go("books")} aria-label="统计，切换账本">
          <span>
            <small>{me?.household?.name || "家庭"}</small>
            <strong>
              统计
              <Icon name="chevron-down" size={14} />
            </strong>
          </span>
        </button>
        <Switch
          label="账本范围"
          value={book}
          options={[
            ["life", "生活"],
            ["biz", "经营"],
          ]}
          onChange={reset(setBook)}
        />
      </header>
      <div className="filters">
        <Stepper
          label={isYear ? `${year}年` : `${year}年${month}月`}
          prev={isYear ? "上一年" : "上个月"}
          next={isYear ? "下一年" : "下个月"}
          onPrev={() => step(-1)}
          onNext={() => step(1)}
        />
        <Switch
          label="时间范围"
          value={range}
          options={[
            ["month", "月"],
            ["year", "年"],
            ["custom", "自定义"],
          ]}
          onChange={(v) => (v === "custom" ? show("自定义区间还没做好，先看月或年") : reset(setRange)(v))}
        />
      </div>
    </>
  );
  if (!ready) {
    return (
      <div className="page">
        {head}
        <LoadingCard />
      </div>
    );
  }

  const field = `by_category${isLife ? "" : "_business"}${kind === "income" ? "_income" : ""}`;
  const side = isLife ? "family" : "business";
  const total = dash[side][kind];
  const cats = mergeCats(dash[field]);

  /* 按天累计：本月画到今天，和上个月整月放在一起比 */
  const dim = daysInMonth(year, month);
  const pdim = daysInMonth(py, pm);
  const cap = isNow ? now.d : dim;
  const daily = (y, m, n) => Array.from({ length: n }, (_, i) => days[iso(y, m, i + 1)]?.[kind] || 0);
  const add = (vs) =>
    vs.map(
      (
        (t) => (v) =>
          (t += v)
      )(0),
    );
  const thisDaily = isYear ? [] : daily(year, month, cap);
  const cur = add(thisDaily);
  const prev = isYear ? [] : add(daily(py, pm, pdim));
  const top = thisDaily.indexOf(Math.max(...thisDaily));

  /* 全年：每月合计 */
  const monthCap = isNow ? now.m : 12;
  const months = cal.months.slice(0, monthCap);
  const perMonth = months.map((m) => m[kind]);
  const hi = perMonth.indexOf(Math.max(...perMonth));

  const span = isYear ? monthCap : cap;
  const before = dash.previous?.[side][kind] || 0;
  const diff = total - before;
  const same = isNow && dash.previous?.until_day ? "上月同期" : "上月";
  const verb = w[kind === "expense" ? "spent" : "earned"];
  const budget = isLife && kind === "expense" && isNow && !isYear ? totalBudget(dash.budgets).amount : 0;
  const members = (dash.members || []).map((m) => ({ ...m, value: m[kind] || 0 })).sort((a, b) => b.value - a.value);
  const membersTotal = members.reduce((s, m) => s + m.value, 0);
  const prevOf = Object.fromEntries(mergeCats(dash.previous?.[field]).map((c) => [c.name, c.value]));

  const title = isYear
    ? `${isNow ? "今年" : `${year}年`}${verb} ¥${whole(total)}，${hi + 1} 月最多`
    : before <= 0
      ? `${isNow ? "本月" : `${month}月`}${verb} ¥${whole(total)}`
      : Math.abs(diff) < 1
        ? `和${same}一样`
        : `比${same}${diff > 0 ? "多" : "少"}${kind === "expense" && isLife ? "花" : kind === "income" && isLife ? "收" : verb}了 ¥${whole(Math.abs(diff))}`;
  const sub = isYear
    ? `平均每月 ¥${money(total / monthCap)}`
    : before > 0
      ? `${isNow ? `到 ${cap} 日` : "全月"}${verb} ¥${money(total)}，${same} ¥${money(before)}`
      : `${same}没有记录，暂时没法比较`;

  const kinds = (
    <div className="tabs" role="group" aria-label="收支类型">
      {["expense", "income"].map((k) => (
        <button key={k} type="button" aria-pressed={kind === k} onClick={() => reset(setKind)(k)}>
          {w[k]}
        </button>
      ))}
    </div>
  );

  const info =
    insights.data && insights.fresh
      ? insights.data
      : fallbackInsights({
          period: isYear ? `${year}年` : `${year}年${month}月`,
          w,
          kind,
          total,
          cats,
          avg: isYear ? 0 : total / span,
          members: isLife ? members : [],
        });

  if (!total) {
    return (
      <div className="page">
        {head}
        <section className="card welcome">
          {kinds}
          <h2>
            {isYear ? `${year}年` : `${month}月`}还没有{word}
          </h2>
          <p>记下几笔后，这里会告诉你钱花在哪、和上月比是多是少。</p>
          <button type="button" className="btn" onClick={() => go("add")}>
            记一笔
          </button>
        </section>
      </div>
    );
  }

  const h = hover;
  return (
    <div className="page">
      {head}
      <div className="stats-cols">
        <section className="card answer">
          {kinds}
          <h2>{title}</h2>
          <p className="num">{sub}</p>
          {isYear ? (
            <>
              <LineChart
                n={12}
                reach={monthCap}
                hover={h}
                onHover={setHover}
                label={`全年每月${word}折线图`}
                series={[{ values: perMonth, color: "var(--chart)", fill: true }]}
                marks={perMonth[hi] > 0 ? [{ i: hi, value: perMonth[hi], text: whole(perMonth[hi]) }] : []}
                ticks={Array.from({ length: 12 }, (_, i) => [i, i + 1])}
              />
              <p className="legend">
                {h == null ? (
                  <span>
                    月均 <b className="num">{money(total / monthCap)}</b>，最高 {hi + 1} 月 <b className="num">{money(perMonth[hi])}</b>
                  </span>
                ) : (
                  <span>
                    <i style={{ background: "var(--chart)" }} />
                    {h + 1} 月{word} <b className="num">{money(perMonth[h])}</b>
                  </span>
                )}
              </p>
            </>
          ) : (
            <>
              <LineChart
                n={Math.max(dim, pdim)}
                reach={cap}
                hover={h}
                onHover={setHover}
                label={`本月与上月累计${word}对比折线图`}
                series={[
                  { values: prev, color: "var(--prev)", thin: true },
                  { values: cur, color: "var(--chart)", fill: true },
                ]}
                guide={budget > 0 ? { value: budget, text: `预算 ${whole(budget)}` } : null}
                ticks={[1, 8, 15, 22, dim].map((d) => [d - 1, d])}
              />
              <p className="legend">
                <span>
                  <i style={{ background: "var(--chart)" }} />
                  {h == null ? `${month}月` : `到 ${h + 1} 日`} <b className="num">{whole(cur[h ?? cap - 1])}</b>
                </span>
                <span>
                  <i style={{ background: "var(--prev)" }} />
                  {pm}月{h == null ? "" : "同期"} <b className="num">{whole(prev[Math.min(h ?? cap - 1, pdim - 1)])}</b>
                </span>
                {h == null ? (
                  <span>
                    日均 <b className="num">{money(total / cap)}</b>，最高 {top + 1} 日 <b className="num">{money(thisDaily[top])}</b>
                  </span>
                ) : (
                  <span>
                    当天{word} <b className="num">{money(thisDaily[h])}</b>
                  </span>
                )}
              </p>
            </>
          )}
        </section>

        <section className="card by-cat">
          <CardHead title="按分类">
            <span>{isYear || before <= 0 ? `共 ${cats.length} 类` : `和${same}比`}</span>
          </CardHead>
          <Ring
            cats={cats}
            total={total}
            label={`${isYear ? `${year}年` : `${month}月`}${word}`}
            active={cat}
            onPick={(c) => setCat(c === cat ? null : c)}
          />
          <ul className="ranks">
            {cats.map((c) => {
              const d = c.value - (prevOf[c.name] || 0);
              const open = cat === c.name;
              const rows =
                open && detail.data ? detail.data.filter((t) => t.category_name === c.name).sort((a, b) => b.amount - a.amount) : [];
              return (
                <li key={c.name}>
                  <button type="button" className="rank" aria-expanded={open} onClick={() => setCat(open ? null : c.name)}>
                    <CatIcon name={c.name} />
                    <span className="rank-name">
                      {c.name}
                      <small className="num">{((c.value / total) * 100).toFixed(1)}%</small>
                    </span>
                    <span className="rank-val">
                      <b className="num">{money(c.value)}</b>
                      <small className="num">
                        {isYear || before <= 0
                          ? `${c.count} 笔`
                          : Math.abs(d) < 1
                            ? "持平"
                            : `${d > 0 ? "多" : "少"} ${whole(Math.abs(d))}`}
                      </small>
                    </span>
                  </button>
                  {open && (
                    <div className="rank-more">
                      <p className="num">
                        共 {c.count} 笔，{isYear ? "月均" : "日均"}约 ¥{money(c.value / span)}
                      </p>
                      {rows.slice(0, 4).map((t) => (
                        <button key={t.id} type="button" onClick={() => editor.open(t)}>
                          <span>
                            {t.note || t.category_name}
                            <small>{dayName(t.occurred_at)}</small>
                          </span>
                          <span className="num">{money(t.amount)}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        {isYear && (
          <section className="card">
            <CardHead title={`${year}年收支走势`} />
            <LineChart
              n={12}
              label="全年收入与支出折线图"
              series={[
                { values: months.map((m) => m.income), color: "var(--violet-soft)", thin: true },
                { values: months.map((m) => m.expense), color: "var(--chart)" },
              ]}
              ticks={Array.from({ length: 12 }, (_, i) => [i, i + 1])}
            />
            <p className="legend">
              <span>
                <i style={{ background: "var(--violet-soft)" }} />
                {w.income} <b className="num">{whole(cal.summary.income)}</b>
              </span>
              <span>
                <i style={{ background: "var(--chart)" }} />
                {w.expense} <b className="num">{whole(cal.summary.expense)}</b>
              </span>
            </p>
          </section>
        )}

        <Insights data={info} w={w} kind={kind} go={go} />

        {isLife ? (
          <section className="card">
            <CardHead title={`家人${word}`}>
              <span className="num">合计 ¥{money(membersTotal)}</span>
            </CardHead>
            <ul className="member-bars">
              {members.map((m) => (
                <li key={m.user_id}>
                  <UserAvatar user={m} size={36} />
                  <div>
                    <p>
                      <span>{m.display_name}</span>
                      <b className="num">¥{money(m.value)}</b>
                    </p>
                    <div className="bar">
                      <i style={{ width: `${membersTotal ? (m.value / membersTotal) * 100 : 0}%` }} />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <section className="card">
            <CardHead title="经营概览">
              <button type="button" className="link" onClick={() => go("biz")}>
                经营详情
                <Icon name="chevron-right" size={14} />
              </button>
            </CardHead>
            <p className="muted num">
              实收 {signed(dash.business.income)}，实付 {signed(dash.business.expense)}，净利润 {signed(dash.business.profit)}
            </p>
          </section>
        )}
      </div>
      {editor.dialog}
    </div>
  );
}
