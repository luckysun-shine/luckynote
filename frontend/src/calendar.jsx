import { useMemo } from "react";
import { dayName, daysInMonth, iso, leadingBlanks, money, moneyCell, todayIso, whole } from "./lib.js";

const WEEKDAYS = [..."一二三四五六日"];

/** 月历。week 只显示包含该日期的一周；showIncome 时格子里多一行收入 */
export function MonthGrid({ year, month, days, picked, onPick, word = "支出", week, showIncome, allowFuture }) {
  const now = todayIso();
  const cells = [
    ...Array(leadingBlanks(year, month)).fill(null),
    ...Array.from({ length: daysInMonth(year, month) }, (_, i) => iso(year, month, i + 1)),
  ];
  const row = week ? Math.floor(cells.indexOf(week) / 7) : 0;
  const shown = week ? cells.slice(row * 7, row * 7 + 7) : cells;
  return (
    <div className={`cal-grid ${showIncome ? "tall" : ""}`}>
      {WEEKDAYS.map((d) => (
        <span key={d} aria-hidden="true">
          {d}
        </span>
      ))}
      {shown.map((date, i) => {
        if (!date) return <div key={`b${i}`} />;
        const cell = days[date];
        const out = cell?.expense || 0;
        const inc = cell?.income || 0;
        const text = [
          dayName(date),
          out > 0 && `${word} ${money(out)} 元`,
          inc > 0 && `收入 ${money(inc)} 元`,
          !cell && "没有记账",
        ];
        return (
          <button
            key={date}
            type="button"
            className={`day ${date === now ? "today" : ""}`}
            aria-pressed={date === picked}
            aria-label={text.filter(Boolean).join("，")}
            disabled={!allowFuture && !cell && date > now}
            onClick={() => onPick(date)}
          >
            <b className="num">{Number(date.slice(8))}</b>
            <small className="num">{moneyCell(out)}</small>
            {showIncome && <small className="num in">{inc > 0 ? `+${moneyCell(inc)}` : ""}</small>}
          </button>
        );
      })}
    </div>
  );
}

/** 按全年花过钱的日子分四档，房租这种大额只会落在最深一档，不会把其他日子压成一个颜色 */
function useLevels(days) {
  return useMemo(() => {
    const vs = Object.values(days)
      .map((d) => d.expense)
      .filter((v) => v > 0)
      .sort((a, b) => a - b);
    const cut = [0.25, 0.5, 0.8].map((q) => vs[Math.floor(q * (vs.length - 1))]);
    return (v) => (v > 0 ? 1 + cut.filter((c) => v > c).length : 0);
  }, [days]);
}

/**
 * 整年日历：12 个小月历，底色越深当天花得越多。
 * 点月份进入那个月；点到具体某天时，顺便选中那天。
 */
export function YearGrid({ year, months, days, onPick, picked, isLife = true, compact }) {
  const level = useLevels(days);
  const now = todayIso();
  const thisMonth = now.slice(0, 7);
  return (
    <>
      <div className={`year-grid ${compact ? "compact" : ""}`}>
        {months.map((m) => {
          const key = iso(year, m.month, 1).slice(0, 7);
          const empty = !m.income && !m.expense;
          const text = empty
            ? "没有记账"
            : `${isLife ? "支出" : "实付"} ${money(m.expense)} 元，${isLife ? "收入" : "实收"} ${money(m.income)} 元，结余 ${money(m.balance)} 元`;
          return (
            <button
              key={m.month}
              type="button"
              className={`mini ${key === thisMonth ? "now" : ""}`}
              aria-label={`${year}年${m.month}月，${text}`}
              onClick={(e) => onPick(m.month, Number(e.target.closest("[data-day]")?.dataset.day) || null)}
            >
              <span className="mini-head">
                <strong>{m.month}月</strong>
                {compact && !empty && <span className="num">{moneyCell(m.expense)}</span>}
              </span>
              <span className="mini-days" aria-hidden="true">
                {Array.from({ length: leadingBlanks(year, m.month) }, (_, i) => (
                  <i key={`b${i}`} className="none" />
                ))}
                {Array.from({ length: daysInMonth(year, m.month) }, (_, i) => {
                  const date = iso(year, m.month, i + 1);
                  const cell = days[date];
                  const cls = [
                    `lv${level(cell?.expense)}`,
                    date === now && "today",
                    date === picked && "picked",
                    date > now && !cell && "later",
                  ];
                  return (
                    <i key={date} className={cls.filter(Boolean).join(" ")} data-day={i + 1}>
                      {compact ? "" : i + 1}
                    </i>
                  );
                })}
              </span>
              {!compact && (
                <span className="mini-sum num">
                  {empty ? (
                    <span>没有记账</span>
                  ) : (
                    <>
                      <span>
                        {isLife ? "支出" : "实付"} <b>{whole(m.expense)}</b>
                      </span>
                      <span>
                        {isLife ? "收入" : "实收"} <b>{whole(m.income)}</b>
                      </span>
                      <span>
                        结余 <b className={m.balance < 0 ? "alert" : ""}>{m.balance < 0 ? "−" : ""}{whole(Math.abs(m.balance))}</b>
                      </span>
                    </>
                  )}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <p className="heat-key" aria-hidden="true">
        花得少
        {[1, 2, 3, 4].map((l) => (
          <i key={l} className={`lv${l}`} />
        ))}
        花得多
      </p>
    </>
  );
}
