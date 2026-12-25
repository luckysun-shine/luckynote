import { useEffect, useState } from "react";
import { api } from "../lib.js";
import { SubPageHead } from "../ui.jsx";

export default function Ai({ token, show, me, back, onChanged }) {
  const [text, setText] = useState("中午吃饭花了35，记我账上");
  const [reply, setReply] = useState("");
  const [tokenInfo, setTokenInfo] = useState(null);
  const [logs, setLogs] = useState([]);
  useEffect(() => {
    api("/api/v1/tokens", { token })
      .then(setTokenInfo)
      .catch(() => {});
    if (me?.user.role === "owner")
      api("/api/v1/ai/logs", { token })
        .then(setLogs)
        .catch(() => {});
  }, [token, me]);
  async function ingest(dry) {
    try {
      const data = await api("/api/v1/ai/ingest", { token, method: "POST", body: { text, dry_run: dry } });
      setReply(data.reply);
      show(dry ? "只是预览，还没有入账" : "已写入账本");
      if (!dry) onChanged();
      if (me?.user.role === "owner") api("/api/v1/ai/logs", { token }).then(setLogs);
    } catch (err) {
      show(err.message);
    }
  }
  async function mint() {
    try {
      const data = await api("/api/v1/tokens", { token, method: "POST" });
      setTokenInfo([{ prefix: data.prefix, raw: data.token }]);
      show("Token 已生成，请立刻复制到 OpenClaw");
    } catch (err) {
      show(err.message);
    }
  }
  return (
    <div className="page narrow stack">
      <SubPageHead title="微信 / AI 同步" sub="OpenClaw 转写后调用本接口。也可以在这里先用文字试一试。" onBack={() => back("me")} />
      <div className="card">
        <textarea rows={3} aria-label="要入账的话" value={text} onChange={(e) => setText(e.target.value)} />
        <div className="modal-actions">
          <button className="btn ghost" type="button" onClick={() => ingest(true)}>
            先看看解析
          </button>
          <button className="btn" type="button" onClick={() => ingest(false)}>
            正式入账
          </button>
        </div>
        {reply && <p className="reply">{reply}</p>}
      </div>
      <div className="card">
        <h2>OpenClaw Token</h2>
        <p className="muted">家长生成后填入 Skill 环境变量 LUCKYNOTE_API_TOKEN。</p>
        {Array.isArray(tokenInfo) &&
          tokenInfo.map((t, i) => (
            <p key={i}>
              前缀 {t.prefix} {t.raw && <code>{t.raw}</code>}
            </p>
          ))}
        {me?.user.role === "owner" && (
          <button className="btn sage" onClick={mint}>
            生成新 Token
          </button>
        )}
      </div>
      {logs.length > 0 && (
        <div className="card">
          <h2>入账审计</h2>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>时间</th>
                  <th>原文</th>
                  <th>状态</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.id}>
                    <td>{l.created_at.slice(0, 19)}</td>
                    <td>{l.raw_text}</td>
                    <td>{l.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
