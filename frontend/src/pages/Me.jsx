import { useTheme } from "../theme.js";
import { Icon, Switch, UserAvatar, hueVars } from "../ui.jsx";

const ROLE = { owner: "家长管理员", viewer: "只读成员", member: "记账成员" };

export default function Me({ me, go, logout }) {
  const [theme, setTheme] = useTheme();
  const settings = (tab) => () => go("settings", { tab });
  const groups = [
    [
      ["notebook", "mint", "账本管理", "生活账和经营账", settings("ledgers")],
      ["users", "blue", "家庭成员", ROLE[me?.user.role], settings("members")],
      ["shapes", "violet", "分类管理", "生活与经营分类", settings("ledgers")],
    ],
    [
      ["repeat", "cyan", "账本流水", "按账本查看", () => go("books")],
      ["target", "orange", "预算提醒", "本月提醒线", () => go("budget")],
      ["wallet", "amber", "账户资产", "现金、银行卡、钱包", () => go("accounts")],
      ["chart", "plum", "统计分析", "构成与趋势", () => go("stats")],
    ],
    [
      ["download", "mint", "导出与备份", "本地与 NAS 备份", () => go("backup")],
      ["chat", "blue", "微信 / AI 同步", "语音入账", () => go("ai")],
      ["info", "violet", "关于与资料", `@${me?.user.username || ""}`, settings("profile")],
    ],
  ];

  return (
    <div className="page narrow stack">
      <header className="top">
        <h1>我的</h1>
      </header>
      <button type="button" className="card me-card" onClick={settings("profile")}>
        <UserAvatar user={me?.user} size={58} />
        <span>
          <strong>{me?.user.display_name}</strong>
          <small>
            {me?.household?.name}，{ROLE[me?.user.role]}
          </small>
        </span>
        <Icon name="chevron-right" size={16} />
      </button>
      {groups.map((items) => (
        <ul className="card rows" key={items[0][2]}>
          {items.map(([icon, hue, title, value, action]) => (
            <li key={title}>
              <button type="button" className="row" onClick={action}>
                <span className="tx-icon" style={hueVars(hue)}>
                  <Icon name={icon} size={20} />
                </span>
                <span>{title}</span>
                <small>{value}</small>
                <Icon name="chevron-right" size={14} />
              </button>
            </li>
          ))}
        </ul>
      ))}
      <section className="card setting">
        <h2>外观</h2>
        <Switch
          label="外观"
          value={theme}
          options={[
            ["auto", "跟随系统"],
            ["light", "浅色"],
            ["dark", "深色"],
          ]}
          onChange={setTheme}
        />
      </section>
      <button type="button" className="btn ghost" onClick={logout}>
        退出登录
      </button>
      <p className="lock-note">
        <Icon name="lock" size={16} />
        数据保存在家庭 NAS，仅家人可见
      </p>
      <p className="sign">
        <img src="/brand/mark.svg" alt="" />
        luckynest，认真生活
      </p>
    </div>
  );
}
