import { useState } from "react";
import { useApi } from "../lib.js";
import { LoadingCard, TransactionList } from "../tx.jsx";
import { Chip, LedgerThumb, SubPageHead } from "../ui.jsx";

export default function Books({ token, me, show, back, tick, onChanged }) {
  const { data: ledgers } = useApi("/api/v1/ledgers", token, { tick, onError: show });
  const [active, setActive] = useState(null);
  const current = ledgers?.find((l) => l.id === active) || ledgers?.[0];
  return (
    <div className="page narrow stack">
      <SubPageHead title="账本流水" sub="点账本切换，点流水可编辑或删除。" onBack={() => back("me")} />
      {!ledgers && <LoadingCard />}
      {ledgers && !current && <p className="card empty-line">还没有账本，到“我的 → 账本管理”里添加一本。</p>}
      {current && (
        <>
          <div className="chips" role="group" aria-label="账本">
            {ledgers.map((l) => (
              <Chip key={l.id} on={l.id === current.id} onClick={() => setActive(l.id)}>
                <LedgerThumb ledger={l} size={24} />
                {l.name}
              </Chip>
            ))}
          </div>
          {current.cover_url && <img className="cover" src={current.cover_url} alt="" />}
          <p className="muted">
            {current.description || (current.type === "business" ? "经营账不进入家庭消费统计。" : "会计入家庭总览。")}
          </p>
          <section className="card bills">
            <TransactionList
              key={current.id}
              token={token}
              me={me}
              show={show}
              query={`ledger_id=${current.id}`}
              emptyText="这本账还空着，去记一笔吧。"
              tick={tick}
              onChanged={onChanged}
              spentWord={current.type === "business" ? "实付" : "支出"}
            />
          </section>
        </>
      )}
    </div>
  );
}
