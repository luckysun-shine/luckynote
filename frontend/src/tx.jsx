import { useCallback, useEffect, useState } from "react";
import {
  accountKindLabel,
  api,
  canEditTx,
  dayName,
  money,
  useApi,
  useBodyScrollLock,
  useMeta,
} from "./lib.js";
import { CatIcon, Icon, Switch } from "./ui.jsx";

function TxRow({ t, onOpen, fresh }) {
  const meta = [t.note && t.category_name, t.user_name, t.account_name || t.ledger_name].filter(Boolean).join("，");
  return (
    <li>
      <button type="button" className={`tx ${fresh ? "fresh" : ""}`} onClick={() => onOpen(t)}>
        <CatIcon name={t.category_name} />
        <span className="tx-body">
          <span className="tx-name">{t.note || t.category_name}</span>
          <span className="tx-meta">{meta}</span>
        </span>
        <span className={`tx-amt num ${t.type === "income" ? "in" : ""}`}>
          {t.type === "income" ? "+" : "−"}
          {money(t.amount)}
        </span>
      </button>
    </li>
  );
}

/** 按天分组的流水。single 用在只看某一天的地方，不再重复写日期 */
export function TxList({ rows, onOpen, single, freshId, spentWord = "支出" }) {
  const days = new Map();
  for (const t of rows) {
    const d = t.occurred_at?.slice(0, 10) || "";
    days.set(d, [...(days.get(d) || []), t]);
  }
  return (
    <div className="tx-list">
      {[...days].sort((a, b) => b[0].localeCompare(a[0])).map(([day, list]) => {
        const out = list.filter((t) => t.type === "expense").reduce((s, t) => s + Number(t.amount), 0);
        return (
          <section key={day}>
            {!single && (
              <h3 className="day-row">
                <span>{dayName(day)}</span>
                {out > 0 && (
                  <span className="num">
                    {spentWord} {money(out)}
                  </span>
                )}
              </h3>
            )}
            <ul>
              {list.map((t) => (
                <TxRow key={t.id} t={t} onOpen={onOpen} fresh={t.id === freshId} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

/** 点开一笔看详情、编辑、删除。返回 open 和要渲染的弹层 */
export function useTxEditor({ token, me, show, onChanged }) {
  const [tx, setTx] = useState(null);
  const meta = useMeta(token);
  const close = useCallback(() => setTx(null), []);

  async function remove(t) {
    if (!window.confirm(`删除「${t.note || t.category_name} ¥${money(t.amount)}」？删除后无法恢复。`)) return;
    try {
      await api(`/api/v1/transactions/${t.id}`, { token, method: "DELETE" });
      show("已删除");
      close();
      onChanged();
    } catch (err) {
      show(err.message);
    }
  }

  const dialog = tx && (
    <TxDialog key={tx.id} tx={tx} token={token} me={me} meta={meta} show={show} onClose={close} onSaved={onChanged} onDelete={remove} />
  );
  return { open: setTx, dialog };
}

function TxDialog({ tx, token, me, meta, onClose, onSaved, onDelete, show }) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const blank = () => ({
    type: tx.type,
    amount: String(tx.amount),
    note: tx.note || "",
    ledger_id: tx.ledger_id,
    account_id: tx.account_id,
    category_id: tx.category_id,
    date: tx.occurred_at?.slice(0, 10) || "",
  });
  const [form, setForm] = useState(blank);
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const { ledgers, accounts, cats } = meta;
  const ledger = ledgers.find((l) => String(l.id) === String(form.ledger_id));
  const options = cats.filter((c) => c.kind === form.type && (!ledger || c.ledger_type === ledger.type));
  const canEdit = canEditTx(me, tx);
  useBodyScrollLock();

  useEffect(() => {
    function onKey(e) {
      if (e.key !== "Escape") return;
      if (editing) setEditing(false);
      else onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editing, onClose]);

  async function save(e) {
    e.preventDefault();
    if (!(Number(form.amount) > 0)) return show("请输入大于 0 的金额");
    setBusy(true);
    try {
      await api(`/api/v1/transactions/${tx.id}`, {
        token,
        method: "PATCH",
        body: {
          type: form.type,
          amount: Number(form.amount),
          note: form.note,
          ledger_id: Number(form.ledger_id),
          account_id: Number(form.account_id),
          category_id: Number(form.category_id || options[0]?.id),
          occurred_at: `${form.date}T12:00:00`,
        },
      });
      show("已保存修改");
      onSaved();
      onClose();
    } catch (err) {
      show(err.message);
      setBusy(false);
    }
  }

  const head = (title, back, right) => (
    <header className="sheet-head">
      <button type="button" className="link" onClick={back}>
        {title === "编辑账单" ? "取消" : "关闭"}
      </button>
      <h2>{title}</h2>
      {right}
    </header>
  );

  return (
    <div className="layer" onClick={editing ? undefined : onClose}>
      <section className="sheet" role="dialog" aria-modal="true" aria-label={editing ? "编辑账单" : "账单详情"} onClick={(e) => e.stopPropagation()}>
        {!editing ? (
          <>
            {head(
              "账单详情",
              onClose,
              canEdit ? (
                <button type="button" className="link" onClick={() => setEditing(true)}>
                  编辑
                </button>
              ) : (
                <span />
              )
            )}
            <div className="detail-top">
              <CatIcon name={tx.category_name} size={28} />
              <p>{tx.note || tx.category_name}</p>
              <b className="num">
                {tx.type === "expense" ? "−" : "+"}¥{money(tx.amount)}
              </b>
            </div>
            <dl className="detail">
              {[
                ["类型", tx.type === "income" ? "收入" : "支出"],
                ["分类", tx.category_name],
                ["账户", tx.account_name],
                ["账本", tx.ledger_name],
                ["记账人", tx.user_name],
                ["日期", dayName(tx.occurred_at, { short: false })],
                ["来源", tx.source === "ai_wechat" ? "微信入账" : "手工记账"],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            {canEdit && (
              <button type="button" className="btn danger" onClick={() => onDelete(tx)}>
                删除这笔账单
              </button>
            )}
          </>
        ) : (
          <form onSubmit={save}>
            {head("编辑账单", () => (setForm(blank()), setEditing(false)), <span />)}
            <Switch
              wide
              label="类型"
              value={form.type}
              options={[
                ["expense", "支出"],
                ["income", "收入"],
              ]}
              onChange={(type) => set({ type, category_id: "" })}
            />
            <label className="amount-field">
              金额
              <input
                type="text"
                inputMode="decimal"
                className="num"
                value={form.amount}
                onChange={(e) => set({ amount: e.target.value.replace(/[^\d.]/g, "") })}
                required
              />
            </label>
            <div className="cats" role="group" aria-label="分类">
              {options.map((c) => (
                <button key={c.id} type="button" className="cat" aria-pressed={String(form.category_id || options[0]?.id) === String(c.id)} onClick={() => set({ category_id: c.id })}>
                  <CatIcon name={c.name} size={24} />
                  {c.name}
                </button>
              ))}
            </div>
            <div className="form-grid">
              <label>
                日期
                <input type="date" value={form.date} onChange={(e) => set({ date: e.target.value })} required />
              </label>
              <label>
                账本
                <select value={form.ledger_id} onChange={(e) => set({ ledger_id: e.target.value, category_id: "" })}>
                  {ledgers.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                账户
                <select value={form.account_id} onChange={(e) => set({ account_id: e.target.value })}>
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}，{accountKindLabel(a.kind)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                备注
                <input value={form.note} onChange={(e) => set({ note: e.target.value })} />
              </label>
            </div>
            <button className="btn" type="submit" disabled={busy}>
              {busy ? "保存中…" : "保存修改"}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}

/** 按条件取流水并支持编辑，账本页和经营页用 */
export function TransactionList({ token, me, show, query, emptyText, tick, onChanged, spentWord }) {
  const { data, reload } = useApi(`/api/v1/transactions?limit=300&${query}`, token, { tick, onError: show });
  const editor = useTxEditor({
    token,
    me,
    show,
    onChanged: () => {
      reload();
      onChanged?.();
    },
  });
  if (!data) return <p className="empty-line">正在读取…</p>;
  return (
    <>
      {data.length ? <TxList rows={data} onOpen={editor.open} spentWord={spentWord} /> : <p className="empty-line">{emptyText}</p>}
      {editor.dialog}
    </>
  );
}

export const LoadingCard = () => (
  <div className="card loading" role="status">
    <Icon name="notebook" size={20} />
    正在读取账本…
  </div>
);
