import { useState } from "react";
import { api, money, today, totalBudget, useApi } from "../lib.js";
import { LoadingCard } from "../tx.jsx";
import { SubPageHead } from "../ui.jsx";

export default function Budget({ token, show, back, tick, onChanged }) {
  const { y, m } = today();
  const { data: dash } = useApi("/api/v1/dashboard", token, { tick, onError: show });
  const [typed, setTyped] = useState(null);
  const [busy, setBusy] = useState(false);
  const current = totalBudget(dash?.budgets).amount;
  const amount = typed ?? (current ? String(current) : "");

  async function save(e) {
    e.preventDefault();
    if (!(Number(amount) > 0)) return show("请输入大于 0 的预算");
    setBusy(true);
    try {
      await api("/api/v1/budgets", { token, method: "POST", body: { year: y, month: m, amount: Number(amount) } });
      show("预算已更新");
      setTyped(null);
      onChanged();
    } catch (err) {
      show(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page narrow stack">
      <SubPageHead title="预算提醒" sub="给这个月画一条温柔的线。" onBack={() => back("me")} />
      {!dash ? (
        <LoadingCard />
      ) : (
        <>
          <form className="card" onSubmit={save}>
            <label className="amount-field">
              {m}月家庭总支出预算（元）
              <input
                className="num"
                inputMode="decimal"
                placeholder="例如 8000"
                value={amount}
                onChange={(e) => setTyped(e.target.value.replace(/[^\d.]/g, ""))}
              />
            </label>
            <button className="btn" disabled={busy}>
              {busy ? "保存中…" : "保存"}
            </button>
          </form>
          {dash.budgets.length > 0 && (
            <ul className="card budgets">
              {dash.budgets.map((b) => (
                <li key={b.id}>
                  <p>
                    <strong>{b.category_name}</strong>
                    <span className="num">{Math.round(b.ratio * 100)}%</span>
                  </p>
                  <div className={`bar ${b.ratio > 1 ? "over" : b.ratio > 0.85 ? "warn" : ""}`}>
                    <i style={{ width: `${Math.min(100, b.ratio * 100)}%` }} />
                  </div>
                  <p className="muted num">
                    已用 {money(b.spent)}，预算 {money(b.amount)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
