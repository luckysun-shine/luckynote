import { useMemo, useState } from "react";
import { MonthGrid, YearGrid } from "../calendar.jsx";
import { byDate, dayName, iso, money, shiftMonth, signed, today, todayIso, useApi, whole } from "../lib.js";
import { LoadingCard, TxList, useTxEditor } from "../tx.jsx";
import { CardHead, Chip, Facts, Icon, Stepper, SubPageHead, Switch, UserAvatar } from "../ui.jsx";

const SCOPES = [
  ["family", "生活"],
  ["business", "经营"],
  ["all", "对照"],
];
const SCOPE_NAME = { family: "生活账", business: "经营账", all: "生活和经营" };

export default function CalendarPage({ token, me, show, back, tick, onChanged, params }) {
  const now = today();
  const start = params?.date ? params.date.split("-").map(Number) : [now.y, now.m];
  const [mode, setMode] = useState("month");
  const [year, setYear] = useState(start[0]);
  const [month, setMonth] = useState(start[1]);
  const [day, setDay] = useState(params?.date || null);
  const [scope, setScope] = useState(params?.scope || "family");
  const [person, setPerson] = useState("");
  const [open, setOpen] = useState(false);

  const { data: members } = useApi("/api/v1/members", token);
  const who = members?.find((m) => String(m.id) === person);
  const byPerson = person ? `&owner_user_id=${person}` : "";
  const { data: cal, fresh } = useApi(`/api/v1/calendar/year?year=${year}&scope=${scope}${byPerson}`, token, {
    tick,
    onError: show,
  });
  const days = useMemo(() => byDate(cal?.days), [cal]);
  const ready = cal?.year === year;

  // 没点过日期时：本月看今天，其他月份看有账的第一天
  const prefix = iso(year, month, 1).slice(0, 7);
  const first = todayIso().startsWith(prefix) ? todayIso() : cal?.days.find((d) => d.date.startsWith(prefix))?.date;
  const picked = day?.startsWith(prefix) ? day : first || iso(year, month, 1);
  const type = { business: "&ledger_type=business", family: "&ledger_type=life" }[scope] || "";
  const rows = useApi(
    mode === "month" && ready
      ? `/api/v1/transactions?year=${year}&month=${month}&day=${Number(picked.slice(8))}&limit=100${byPerson}${type}`
      : null,
    token,
    { tick, onError: show },
  );
  const editor = useTxEditor({ token, me, show, onChanged });

  const step = (n) => {
    const [y, m] = shiftMonth(year, month, n);
    setYear(y);
    setMonth(m);
  };
  const isYear = mode === "year";
  const sum = ready ? (isYear ? cal.summary : cal.months[month - 1]) : { income: 0, expense: 0, balance: 0 };
  const cell = days[picked];
  // 全年数字位数多，省掉角分才放得下
  const amount = (n) => (isYear ? `${n < 0 ? "−" : ""}¥${whole(Math.abs(n))}` : signed(n));

  return (
    <div className="page">
      <SubPageHead
        title="日历查账"
        sub={`${me?.household?.name || "家庭"}，${SCOPE_NAME[scope]}${who ? `，只看${who.display_name}记的` : ""}`}
        onBack={() => back("home")}
        right={
          <button
            type="button"
            className="link"
            onClick={() => {
              setYear(now.y);
              setMonth(now.m);
              setDay(todayIso());
              setMode("month");
            }}
          >
            今天
          </button>
        }
      />
      <div className="filters">
        <Switch
          label="日历范围"
          value={mode}
          options={[
            ["month", "月历"],
            ["year", "整年"],
          ]}
          onChange={setMode}
        />
        <button
          type="button"
          className={`chip ${person || scope !== "family" ? "on" : ""}`}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          筛选账本和成员
          <Icon name="chevron-down" size={14} />
        </button>
      </div>
      {open && (
        <section className="card filter-card">
          <div role="group" aria-label="账本">
            <span>账本</span>
            {SCOPES.map(([id, label]) => (
              <Chip key={id} on={scope === id} onClick={() => setScope(id)}>
                {label}
              </Chip>
            ))}
          </div>
          <div role="group" aria-label="记账人">
            <span>记账人</span>
            <Chip on={!person} onClick={() => setPerson("")}>
              全家人
            </Chip>
            {(members || []).map((m) => (
              <Chip key={m.id} on={person === String(m.id)} onClick={() => setPerson(String(m.id))}>
                <UserAvatar user={m} size={22} />
                {m.display_name}
              </Chip>
            ))}
          </div>
        </section>
      )}

      <Stepper
        label={isYear ? `${year}年` : `${year}年${month}月`}
        prev={isYear ? "上一年" : "上月"}
        next={isYear ? "下一年" : "下月"}
        onPrev={() => (isYear ? setYear(year - 1) : step(-1))}
        onNext={() => (isYear ? setYear(year + 1) : step(1))}
      />
      <Facts
        items={[
          { label: isYear ? "全年支出" : "支出", value: amount(sum.expense), hue: "orange" },
          { label: isYear ? "全年收入" : "收入", value: amount(sum.income), hue: "violet" },
          { label: isYear ? "全年结余" : "结余", value: amount(sum.balance), hue: "cyan", bad: sum.balance < 0 },
        ]}
      />

      {!ready ? (
        <LoadingCard />
      ) : isYear ? (
        <section className="year-page grow" key={year} aria-busy={!fresh}>
          <YearGrid
            year={year}
            months={cal.months}
            days={days}
            picked={day}
            isLife={scope !== "business"}
            onPick={(m, d) => {
              setMonth(m);
              setDay(d ? iso(year, m, d) : null);
              setMode("month");
              window.scrollTo(0, 0);
            }}
          />
        </section>
      ) : (
        <div className="cal-cols" aria-busy={!fresh}>
          <section className="card cal grow" key={prefix}>
            <MonthGrid
              year={year}
              month={month}
              days={days}
              picked={picked}
              onPick={setDay}
              showIncome
              allowFuture
              word={scope === "business" ? "实付" : "支出"}
            />
          </section>
          <section className="card bills" aria-live="polite">
            <CardHead title={dayName(picked)}>
              {cell && (
                <span className="num">
                  {[cell.expense > 0 && `支出 ${money(cell.expense)}`, cell.income > 0 && `收入 ${money(cell.income)}`]
                    .filter(Boolean)
                    .join("，")}
                </span>
              )}
            </CardHead>
            {!rows.fresh || !rows.data ? (
              <p className="empty-line">正在读取…</p>
            ) : rows.data.length ? (
              <TxList rows={rows.data} onOpen={editor.open} single />
            ) : (
              <p className="empty-line">{who ? `${who.display_name}这一天没有记账。` : "这一天没有记账。"}</p>
            )}
          </section>
        </div>
      )}
      {editor.dialog}
    </div>
  );
}
