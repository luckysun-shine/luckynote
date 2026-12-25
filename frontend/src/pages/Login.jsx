import { useState } from "react";
import { api } from "../lib.js";
import { Icon, hueVars } from "../ui.jsx";

const REMEMBER_KEY = "ln_remember_user";
const VALUES = [
  ["house", "mint", "生活与经营，各有一本账", "家庭收支和店铺往来，清晰分开"],
  ["users", "violet", "一家人，一起记录", "共享账本、分工记账，权限可控"],
  ["calendar", "orange", "让每一天心中有数", "日历查账、预算提醒，照顾日常"],
];

export default function Login({ onLogin, show }) {
  const [step, setStep] = useState("welcome");
  const [username, setUsername] = useState(() => localStorage.getItem(REMEMBER_KEY) || "");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [remember, setRemember] = useState(true);
  const [agreed, setAgreed] = useState(true);
  const [busy, setBusy] = useState(false);
  const joining = step === "join";

  function open(next) {
    if (!agreed) return show("请先勾选同意用户协议和隐私政策");
    setStep(next);
  }

  async function submit(e) {
    e.preventDefault();
    if (!username.trim() || !password) return show("请输入用户名和密码");
    setBusy(true);
    try {
      const { token } = await api("/api/v1/auth/login", { method: "POST", body: { username: username.trim(), password } });
      if (remember) localStorage.setItem(REMEMBER_KEY, username.trim());
      else localStorage.removeItem(REMEMBER_KEY);
      onLogin(token);
    } catch (err) {
      show(err.message);
      setBusy(false);
    }
  }

  if (step === "welcome") {
    return (
      <main className="login">
        <header>
          <img className="login-logo" src="/brand/mark.svg" alt="" />
          <h1>luckynest</h1>
          <p>每一笔，都是认真生活的印记</p>
        </header>
        <ul className="card login-values">
          {VALUES.map(([icon, hue, title, desc]) => (
            <li key={title}>
              <span className="tx-icon" style={hueVars(hue)}>
                <Icon name={icon} size={22} />
              </span>
              <div>
                <strong>{title}</strong>
                <p>{desc}</p>
              </div>
            </li>
          ))}
        </ul>
        <div className="login-actions">
          <button type="button" className="btn" onClick={() => open("login")}>
            登录家庭账本
          </button>
          <button type="button" className="btn ghost" onClick={() => open("join")}>
            第一次用？加入家庭账本
          </button>
          <label className="check">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            已阅读并同意《用户协议》和《隐私政策》
          </label>
        </div>
      </main>
    );
  }

  return (
    <main className="login">
      <button type="button" className="back" onClick={() => setStep("welcome")} aria-label="返回">
        <Icon name="chevron-left" size={20} />
      </button>
      <header>
        <img className="login-logo small" src="/brand/mark.svg" alt="" />
        <h1>{joining ? "加入家庭账本" : "登录家庭账本"}</h1>
        <p>{joining ? "用家长在“家庭成员”里为你创建的账号登录。" : "用你的家庭账号登录。新家庭先用管理员账号进入。"}</p>
      </header>
      <form className="card login-form" onSubmit={submit} noValidate>
        <label>
          用户名
          <input
            autoComplete="username"
            autoCapitalize="none"
            name="username"
            placeholder="请输入用户名"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={busy}
          />
        </label>
        <label>
          密码
          <span className="password">
            <input
              type={visible ? "text" : "password"}
              autoComplete="current-password"
              name="password"
              placeholder="请输入密码"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={busy}
            />
            <button type="button" className="link" onClick={() => setVisible(!visible)} aria-label={visible ? "隐藏密码" : "显示密码"}>
              {visible ? "隐藏" : "显示"}
            </button>
          </span>
        </label>
        <label className="check">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          记住我
        </label>
        <button className="btn" disabled={busy}>
          {busy ? "登录中…" : joining ? "加入并登录" : "登录"}
        </button>
      </form>
    </main>
  );
}
