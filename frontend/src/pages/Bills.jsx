import { useEffect, useRef, useState } from "react";
import { api, money, shiftMonth, today } from "../lib.js";
import { TxList, useTxEditor } from "../tx.jsx";
import { Icon, Stepper, Switch } from "../ui.jsx";

const PAGE_SIZE = 120;

export default function Bills({ token, me, show, go, tick, onChanged }) {
  const now = today();
  const [scope, setScope] = useState("all");
  const [q, setQ] = useState("");
  const [at, setAt] = useState([now.y, now.m]);
  const [rows, setRows] = useState(null);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const turn = useRef(0);
  const [y, m] = at;
  const editor = useTxEditor({ token, me, show, onChanged });

  function load(offset, limit = PAGE_SIZE) {
    const id = ++turn.current;
    const type = { biz: "&ledger_type=business", life: "&ledger_type=life" }[scope] || "";
    setLoading(true);
    api(`/api/v1/transactions?limit=${limit}&offset=${offset}&year=${y}&month=${m}${type}`, { token })
      .then((list) => {
        if (id !== turn.current) return;
        setMore(list.length >= limit);
        setRows((prev) => (offset ? [...(prev || []), ...list] : list));
      })
      .catch((e) => id === turn.current && show(e.message))
      .finally(() => id === turn.current && setLoading(false));
  }

  useEffect(() => {
    setRows(null);
    load(0);
  }, [token, scope, y, m]);

  // 改了账单后按已加载的条数重读，不把人弹回第一页
  const seen = useRef(tick);
  useEffect(() => {
    if (seen.current === tick) return;
    seen.current = tick;
    load(0, Math.min(500, Math.max(PAGE_SIZE, Math.ceil((rows?.length || 0) / PAGE_SIZE) * PAGE_SIZE)));
  }, [tick]);

  const key = q.trim().toLowerCase();
  const list = (rows || []).filter(
    (t) => !key || `${t.note || ""}${t.category_name || ""}${t.ledger_name || ""}${t.user_name || ""}`.toLowerCase().includes(key),
  );
  const total = (type) => list.filter((t) => t.type === type).reduce((s, t) => s + Number(t.amount), 0);

  return (
    <div className="page narrow">
      <header className="top">
        <h1>账单</h1>
        <button type="button" className="link" onClick={() => go("calendar")}>
          <Icon name="calendar" size={20} />
          日历查账
        </button>
      </header>
      <div className="filters">
        <Stepper
          label={`${y}年${m}月`}
          prev="上月"
          next="下月"
          onPrev={() => setAt(shiftMonth(y, m, -1))}
          onNext={() => setAt(shiftMonth(y, m, 1))}
        />
        <Switch
          label="账本范围"
          value={scope}
          options={[
            ["all", "全部"],
            ["life", "生活"],
            ["biz", "经营"],
          ]}
          onChange={setScope}
        />
      </div>
      <label className="search">
        <Icon name="search" size={20} />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="搜索备注、分类、账本或家人"
          aria-label="搜索账单"
        />
      </label>
      <section className="card bills" aria-busy={loading}>
        {!rows ? (
          <p className="empty-line">正在读取…</p>
        ) : list.length ? (
          <>
            <p className="bills-sum num">
              {more ? `已显示 ${list.length} 笔` : `共 ${list.length} 笔`}，支出 {money(total("expense"))}，收入 {money(total("income"))}
            </p>
            <TxList rows={list} onOpen={editor.open} />
          </>
        ) : (
          <p className="empty-line">{key ? `没有找到和“${q.trim()}”有关的账单。` : "这个月还没有账单。"}</p>
        )}
      </section>
      {more && !key && (
        <button type="button" className="btn ghost" disabled={loading} onClick={() => load(rows.length)}>
          {loading ? "加载中…" : "加载更早账单"}
        </button>
      )}
      {editor.dialog}
    </div>
  );
}
