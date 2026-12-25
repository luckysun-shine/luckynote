import { signed, useApi } from "../lib.js";
import { LoadingCard, TransactionList } from "../tx.jsx";
import { CardHead, Facts, SubPageHead } from "../ui.jsx";

export default function Biz({ token, me, show, back, tick, onChanged }) {
  const { data: dash } = useApi("/api/v1/dashboard", token, { tick, onError: show });
  return (
    <div className="page narrow stack">
      <SubPageHead title="经营账本" sub="进账、进货、订阅费单独统计，不计入家庭生活总额。" onBack={() => back("home")} />
      {!dash ? (
        <LoadingCard />
      ) : (
        <>
          <Facts
            items={[
              { label: "本月实收", value: signed(dash.business.income), hue: "violet" },
              { label: "本月实付", value: signed(dash.business.expense), hue: "orange" },
              { label: "净利润", value: signed(dash.business.profit), hue: "cyan", bad: dash.business.profit < 0 },
            ]}
          />
          <section className="card bills">
            <CardHead title="经营流水" />
            <TransactionList
              token={token}
              me={me}
              show={show}
              query="ledger_type=business"
              emptyText="经营账还没有流水。"
              tick={tick}
              onChanged={onChanged}
              spentWord="实付"
            />
          </section>
        </>
      )}
    </div>
  );
}
