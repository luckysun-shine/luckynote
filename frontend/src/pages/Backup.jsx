import { useEffect, useState } from "react";
import { api, downloadFile } from "../lib.js";
import { SubPageHead } from "../ui.jsx";

const WEEKDAYS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

export default function Backup({ token, me, show, back }) {
  const [items, setItems] = useState([]);
  const [cfg, setCfg] = useState({
    enabled: false,
    frequency: "daily",
    hour: 3,
    minute: 0,
    weekday: 0,
    keep_count: 7,
  });
  const [busy, setBusy] = useState(false);

  function load() {
    api("/api/v1/backups", { token })
      .then((data) => {
        setItems(data.items || []);
        if (data.config) setCfg((c) => ({ ...c, ...data.config }));
      })
      .catch((e) => show(e.message));
  }
  useEffect(() => {
    if (me?.user.role === "owner") load();
  }, [token, me]);

  if (me?.user.role !== "owner") {
    return (
      <div className="page narrow stack">
        <SubPageHead title="数据备份" sub="仅家长可管理备份与恢复。" onBack={() => back("me")} />
      </div>
    );
  }

  async function saveConfig(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const saved = await api("/api/v1/backup-config", { token, method: "PUT", body: cfg });
      setCfg(saved);
      show("定时备份设置已保存");
    } catch (err) {
      show(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function backupNow() {
    setBusy(true);
    try {
      await api("/api/v1/backups", { token, method: "POST" });
      show("备份已完成");
      load();
    } catch (err) {
      show(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(name) {
    if (!window.confirm(`删除备份 ${name}？`)) return;
    try {
      await api(`/api/v1/backups/${encodeURIComponent(name)}`, { token, method: "DELETE" });
      show("已删除");
      load();
    } catch (err) {
      show(err.message);
    }
  }

  async function restore(name) {
    if (!window.confirm(`确定用 ${name} 恢复数据？当前账本会被覆盖，建议先手动备份一次。恢复后建议在 NAS 上重启容器。`)) {
      return;
    }
    setBusy(true);
    try {
      const res = await api(`/api/v1/backups/${encodeURIComponent(name)}/restore`, { token, method: "POST" });
      show(res.hint || "已恢复");
    } catch (err) {
      show(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page narrow stack">
      <SubPageHead
        title="数据备份"
        sub="备份保存在 NAS 数据卷 /data/backups，可下载到电脑或配合定时任务自动备份。"
        onBack={() => back("me")}
      />

      <div className="card">
        <h2>立即备份</h2>
        <p className="muted">打包当前账本数据库为 zip，含 luckynote.db 与说明文件。</p>
        <button className="btn" disabled={busy} onClick={backupNow}>
          立即备份
        </button>
      </div>

      <form className="card form-grid" onSubmit={saveConfig}>
        <h2 className="full">定时备份</h2>
        <label className="full check">
          <input type="checkbox" checked={cfg.enabled} onChange={(e) => setCfg({ ...cfg, enabled: e.target.checked })} />
          启用自动备份（容器运行中按下方时间执行）
        </label>
        <label>
          频率
          <select value={cfg.frequency} onChange={(e) => setCfg({ ...cfg, frequency: e.target.value })}>
            <option value="daily">每天</option>
            <option value="weekly">每周</option>
          </select>
        </label>
        {cfg.frequency === "weekly" && (
          <label>
            星期
            <select value={cfg.weekday} onChange={(e) => setCfg({ ...cfg, weekday: Number(e.target.value) })}>
              {WEEKDAYS.map((d, i) => (
                <option key={d} value={i}>
                  {d}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          小时 (0-23)
          <input type="number" min={0} max={23} value={cfg.hour} onChange={(e) => setCfg({ ...cfg, hour: Number(e.target.value) })} />
        </label>
        <label>
          分钟
          <input type="number" min={0} max={59} value={cfg.minute} onChange={(e) => setCfg({ ...cfg, minute: Number(e.target.value) })} />
        </label>
        <label className="full">
          保留份数（超出自动删最旧）
          <input
            type="number"
            min={1}
            max={365}
            value={cfg.keep_count}
            onChange={(e) => setCfg({ ...cfg, keep_count: Number(e.target.value) })}
          />
        </label>
        <button className="btn sage full" disabled={busy}>
          保存定时设置
        </button>
      </form>

      <div className="card">
        <h2>备份列表</h2>
        {items.length === 0 && <p className="muted">还没有备份，点「立即备份」创建第一份。</p>}
        {items.map((b) => (
          <div className="member-row" key={b.filename}>
            <div>
              <strong>{b.filename}</strong>
              <div className="muted">
                {b.created_at.slice(0, 19).replace("T", " ")}，{b.size_human}
              </div>
            </div>
            <div className="member-actions">
              <button
                type="button"
                className="btn ghost btn-sm"
                onClick={() =>
                  downloadFile(`/api/v1/backups/${encodeURIComponent(b.filename)}/download`, token, b.filename).catch((e) =>
                    show(e.message),
                  )
                }
              >
                下载
              </button>
              <button type="button" className="btn ghost btn-sm" onClick={() => restore(b.filename)}>
                恢复
              </button>
              <button type="button" className="btn ghost btn-sm" onClick={() => remove(b.filename)}>
                删除
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
