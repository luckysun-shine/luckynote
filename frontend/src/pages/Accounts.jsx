import { accountKindLabel, money, signed, useApi } from "../lib.js";
import { LoadingCard } from "../tx.jsx";
import { Facts, Icon, SubPageHead, hueVars } from "../ui.jsx";

const KIND = {
  cash: ["cash", "mint"],
  bank: ["bank", "blue"],
  ewallet: ["phone", "violet"],
  credit: ["card", "pink"],
  business: ["store", "orange"],
};

export default function Accounts({ token, me, show, go, back, tick }) {
  const { data: wallets } = useApi("/api/v1/accounts", token, { tick, onError: show });
  const { data: dash } = useApi("/api/v1/dashboard", token, { tick });
  const opening = (biz) => (wallets || []).filter((w) => (w.kind === "business") === biz).reduce((s, w) => s + (w.opening_balance || 0), 0);
  return (
    <div className="page narrow stack">
      <SubPageHead
        title="账户资产"
        sub={`${me?.user.display_name || ""}，生活与经营账户分开统计。`}
        onBack={() => back("home")}
        right={
          <button type="button" className="link" onClick={() => go("settings", { tab: "wallets" })}>
            管理
          </button>
        }
      />
      {!wallets ? (
        <LoadingCard />
      ) : (
        <>
          <section className="card hero asset">
            <p className="month-label">生活账户期初合计</p>
            <p className="month-amt num">
              <small>¥</small>
              {money(opening(false))}
            </p>
          </section>
          <Facts
            items={[
              { label: "本月支出", value: signed(dash?.family.expense || 0), hue: "orange" },
              { label: "本月收入", value: signed(dash?.family.income || 0), hue: "violet" },
              { label: "经营期初", value: signed(opening(true)), hue: "cyan" },
            ]}
          />
          <ul className="card rows">
            {wallets.map((w) => {
              const [icon, hue] = KIND[w.kind] || ["wallet", "ash"];
              return (
                <li key={w.id} className="row">
                  <span className="tx-icon" style={hueVars(hue)}>
                    <Icon name={icon} size={20} />
                  </span>
                  <span>
                    {w.name}
                    <small>
                      {accountKindLabel(w.kind)}，{w.kind === "business" ? "经营" : "生活"}
                    </small>
                  </span>
                  <span className="rank-val">
                    <b className="num">{signed(w.opening_balance)}</b>
                    <small>期初余额</small>
                  </span>
                </li>
              );
            })}
            {!wallets.length && <li className="empty-line">还没有资金账户，点右上角“管理”添加。</li>}
          </ul>
        </>
      )}
    </div>
  );
}
