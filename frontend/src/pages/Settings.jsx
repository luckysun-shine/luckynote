import { useEffect, useState } from "react";
import { ACCOUNT_KIND_LABELS, accountKindLabel, api, apiUpload, canEditLedger, money } from "../lib.js";
import { Icon, LEDGER_ICONS, LedgerThumb, Modal, SubPageHead, Switch, UserAvatar, resolveLedgerIcon } from "../ui.jsx";

const AVATAR_COLORS = ["#E07A5F", "#81B29A", "#F2CC8F", "#3D405B", "#C77DFF", "#D4A373"];
const ROLE_LABEL = { owner: "家长", member: "成员", viewer: "只读" };
const LEDGER_TYPES = [
  ["personal", "个人账本"],
  ["family", "家庭公共"],
  ["business", "经营副业"],
];

export default function Settings({ token, me, show, back, onMeUpdate, onChanged, initialTab = "profile" }) {
  const [tab, setTab] = useState(initialTab);
  const [profile, setProfile] = useState({
    username: "",
    display_name: "",
    wechat_alias: "",
    avatar_color: "#E07A5F",
  });
  const [pwd, setPwd] = useState({ old_password: "", new_password: "", confirm: "" });
  const [members, setMembers] = useState([]);
  const [wallets, setWallets] = useState([]);
  const [memberForm, setMemberForm] = useState({
    username: "",
    password: "",
    display_name: "",
    wechat_alias: "",
    role: "member",
  });
  const [walletForm, setWalletForm] = useState({ name: "", kind: "cash", opening_balance: "0" });
  const [editWallet, setEditWallet] = useState(null);
  const [editMember, setEditMember] = useState(null);
  const [resetPwd, setResetPwd] = useState({ id: null, password: "" });
  const [ledgers, setLedgers] = useState([]);
  const [ledgerForm, setLedgerForm] = useState({
    name: "",
    type: "personal",
    icon: "notebook",
    description: "",
    include_in_family: true,
    owner_user_id: "",
  });
  const [editLedger, setEditLedger] = useState(null);
  const [avatarBusy, setAvatarBusy] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (me?.user) {
      setProfile({
        username: me.user.username,
        display_name: me.user.display_name,
        wechat_alias: me.user.wechat_alias || "",
        avatar_color: me.user.avatar_color,
      });
    }
  }, [me]);

  function loadMembers() {
    api("/api/v1/members", { token })
      .then(setMembers)
      .catch((e) => show(e.message));
  }
  function loadWallets() {
    api("/api/v1/accounts", { token })
      .then(setWallets)
      .catch((e) => show(e.message));
  }
  function loadLedgers() {
    api("/api/v1/ledgers", { token })
      .then(setLedgers)
      .catch((e) => show(e.message));
  }
  useEffect(() => {
    loadMembers();
    loadWallets();
    loadLedgers();
  }, [token]);
  async function uploadAvatar(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarBusy(true);
    try {
      const updated = await apiUpload("/api/v1/me/avatar", token, file);
      onMeUpdate((prev) => ({ ...prev, user: { ...prev.user, ...updated } }));
      show("头像已更新");
      onChanged();
    } catch (err) {
      show(err.message);
    } finally {
      setAvatarBusy(false);
      e.target.value = "";
    }
  }

  async function addLedger(e) {
    e.preventDefault();
    try {
      const body = {
        name: ledgerForm.name,
        type: ledgerForm.type,
        icon: ledgerForm.icon,
        description: ledgerForm.description,
        include_in_family: ledgerForm.type === "business" ? false : ledgerForm.include_in_family,
      };
      if (ledgerForm.type === "personal" && isOwner && ledgerForm.owner_user_id) {
        body.owner_user_id = Number(ledgerForm.owner_user_id);
      }
      await api("/api/v1/ledgers", { token, method: "POST", body });
      show("账本已创建");
      onChanged();
      setLedgerForm({
        name: "",
        type: "personal",
        icon: "notebook",
        description: "",
        include_in_family: true,
        owner_user_id: "",
      });
      loadLedgers();
    } catch (err) {
      show(err.message);
    }
  }

  async function saveLedgerEdit(e) {
    e.preventDefault();
    try {
      await api(`/api/v1/ledgers/${editLedger.id}`, {
        token,
        method: "PATCH",
        body: {
          name: editLedger.name,
          icon: editLedger.icon,
          description: editLedger.description,
          include_in_family: editLedger.include_in_family,
          owner_user_id:
            editLedger.type === "personal" && isOwner && editLedger.owner_user_id ? Number(editLedger.owner_user_id) : undefined,
        },
      });
      setEditLedger(null);
      show("账本已保存");
      onChanged();
      loadLedgers();
    } catch (err) {
      show(err.message);
    }
  }

  async function uploadLedgerCover(e) {
    const file = e.target.files?.[0];
    if (!file || !editLedger) return;
    try {
      const updated = await apiUpload(`/api/v1/ledgers/${editLedger.id}/cover`, token, file);
      setEditLedger((l) => l && { ...l, cover_url: updated.cover_url });
      show("封面已更新");
      onChanged();
      loadLedgers();
    } catch (err) {
      show(err.message);
    } finally {
      e.target.value = "";
    }
  }

  async function removeLedger(id) {
    if (!window.confirm("确定删除这个账本？已有流水的账本无法删除。")) return;
    try {
      await api(`/api/v1/ledgers/${id}`, { token, method: "DELETE" });
      show("账本已删除");
      onChanged();
      loadLedgers();
      if (editLedger?.id === id) setEditLedger(null);
    } catch (err) {
      show(err.message);
    }
  }

  async function saveProfile(e) {
    e.preventDefault();
    try {
      const updated = await api("/api/v1/me", {
        token,
        method: "PATCH",
        body: profile,
      });
      onMeUpdate((prev) => ({ ...prev, user: { ...prev.user, ...updated } }));
      show("资料已保存");
      onChanged();
    } catch (err) {
      show(err.message);
    }
  }

  async function savePassword(e) {
    e.preventDefault();
    if (pwd.new_password !== pwd.confirm) {
      show("两次新密码不一致");
      return;
    }
    try {
      await api("/api/v1/me/password", {
        token,
        method: "POST",
        body: { old_password: pwd.old_password, new_password: pwd.new_password },
      });
      setPwd({ old_password: "", new_password: "", confirm: "" });
      show("密码已更新");
    } catch (err) {
      show(err.message);
    }
  }

  async function addMember(e) {
    e.preventDefault();
    try {
      await api("/api/v1/members", { token, method: "POST", body: memberForm });
      show("新成员已添加");
      onChanged();
      setMemberForm({ username: "", password: "", display_name: "", wechat_alias: "", role: "member" });
      loadMembers();
    } catch (err) {
      show(err.message);
    }
  }

  async function saveMemberEdit(e) {
    e.preventDefault();
    try {
      await api(`/api/v1/members/${editMember.id}`, {
        token,
        method: "PATCH",
        body: {
          display_name: editMember.display_name,
          wechat_alias: editMember.wechat_alias,
          role: editMember.role,
          avatar_color: editMember.avatar_color,
        },
      });
      show("成员资料已更新");
      onChanged();
      setEditMember(null);
      loadMembers();
      if (editMember.id === me?.user.id) {
        const fresh = await api("/api/v1/me", { token });
        onMeUpdate(fresh);
      }
    } catch (err) {
      show(err.message);
    }
  }

  async function doResetPassword(e) {
    e.preventDefault();
    try {
      await api(`/api/v1/members/${resetPwd.id}/password`, {
        token,
        method: "POST",
        body: { new_password: resetPwd.password },
      });
      show("密码已重置");
      setResetPwd({ id: null, password: "" });
    } catch (err) {
      show(err.message);
    }
  }

  async function addWallet(e) {
    e.preventDefault();
    try {
      await api("/api/v1/accounts", {
        token,
        method: "POST",
        body: {
          name: walletForm.name,
          kind: walletForm.kind,
          opening_balance: Number(walletForm.opening_balance) || 0,
        },
      });
      show("资金账户已添加");
      onChanged();
      setWalletForm({ name: "", kind: "cash", opening_balance: "0" });
      loadWallets();
    } catch (err) {
      show(err.message);
    }
  }

  async function removeWallet(id) {
    if (!window.confirm("确定删除这个资金账户？已有流水的账户无法删除。")) return;
    try {
      await api(`/api/v1/accounts/${id}`, { token, method: "DELETE" });
      show("已删除");
      onChanged();
      loadWallets();
    } catch (err) {
      show(err.message);
    }
  }

  async function saveWalletEdit(e) {
    e.preventDefault();
    try {
      await api(`/api/v1/accounts/${editWallet.id}`, {
        token,
        method: "PATCH",
        body: {
          name: editWallet.name,
          kind: editWallet.kind,
          opening_balance: Number(editWallet.opening_balance) || 0,
        },
      });
      show("资金账户已更新");
      onChanged();
      setEditWallet(null);
      loadWallets();
    } catch (err) {
      show(err.message);
    }
  }

  const isOwner = me?.user.role === "owner";

  return (
    <div className="page narrow stack">
      <SubPageHead title="设置" sub="资料、账本、家人与资金账户。" onBack={() => back("me")} />
      <Switch
        wide
        label="设置分类"
        value={tab}
        options={[
          ["profile", "资料"],
          ["ledgers", "账本"],
          ["members", "家人"],
          ["wallets", "账户"],
        ]}
        onChange={setTab}
      />

      {tab === "profile" && (
        <>
          <form className="card form-grid" onSubmit={saveProfile}>
            <h2 className="full">个人资料</h2>
            <div className="avatar-upload full">
              <UserAvatar user={me?.user} size={72} />
              <div>
                <p className="muted">上传头像（JPG/PNG，最大 2MB）</p>
                <label className="btn ghost btn-sm avatar-btn">
                  {avatarBusy ? "上传中…" : "更换头像"}
                  <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={uploadAvatar} />
                </label>
              </div>
            </div>
            <label>
              登录名
              <input
                value={profile.username}
                onChange={(e) => setProfile({ ...profile, username: e.target.value })}
                autoComplete="username"
                minLength={2}
                maxLength={40}
                required
              />
            </label>
            <label>
              角色
              <input value={ROLE_LABEL[me?.user.role] || me?.user.role} disabled />
            </label>
            <label>
              显示昵称
              <input value={profile.display_name} onChange={(e) => setProfile({ ...profile, display_name: e.target.value })} required />
            </label>
            <label>
              微信别名
              <input
                value={profile.wechat_alias}
                onChange={(e) => setProfile({ ...profile, wechat_alias: e.target.value })}
                placeholder="与微信备注一致，语音记账用"
              />
            </label>
            <div className="full">
              <span className="cat-label">头像颜色</span>
              <div className="chips">
                {AVATAR_COLORS.map((c) => (
                  <button
                    type="button"
                    key={c}
                    className={`color-dot ${profile.avatar_color === c ? "on" : ""}`}
                    aria-label={`头像颜色 ${AVATAR_COLORS.indexOf(c) + 1}`}
                    aria-pressed={profile.avatar_color === c}
                    style={{ background: c }}
                    onClick={() => setProfile({ ...profile, avatar_color: c })}
                  />
                ))}
              </div>
            </div>
            <button className="btn full">保存资料</button>
          </form>
          <form className="card form-grid" onSubmit={savePassword}>
            <h2 className="full">修改密码</h2>
            <label className="full">
              当前密码
              <input type="password" value={pwd.old_password} onChange={(e) => setPwd({ ...pwd, old_password: e.target.value })} required />
            </label>
            <label>
              新密码
              <input
                type="password"
                value={pwd.new_password}
                onChange={(e) => setPwd({ ...pwd, new_password: e.target.value })}
                minLength={6}
                required
              />
            </label>
            <label>
              确认新密码
              <input
                type="password"
                value={pwd.confirm}
                onChange={(e) => setPwd({ ...pwd, confirm: e.target.value })}
                minLength={6}
                required
              />
            </label>
            <button className="btn ghost full">更新密码</button>
          </form>
        </>
      )}

      {tab === "ledgers" && (
        <>
          <div className="card">
            {ledgers.map((l) => (
              <div className="member-row ledger-row" key={l.id}>
                <div className="member-main">
                  <LedgerThumb ledger={l} size={48} />
                  <div>
                    <strong>{l.name}</strong>
                    <div className="muted">
                      {LEDGER_TYPES.find(([t]) => t === l.type)?.[1] || l.type}
                      {l.include_in_family ? "，计入家庭总览" : "，不计入家庭总览"}
                    </div>
                    {l.description && <div className="muted">{l.description}</div>}
                  </div>
                </div>
                <div className="member-actions">
                  {canEditLedger(me, l) && (
                    <button type="button" className="btn ghost btn-sm" onClick={() => setEditLedger({ ...l })}>
                      编辑
                    </button>
                  )}
                  {isOwner && (
                    <button type="button" className="btn ghost btn-sm" onClick={() => removeLedger(l.id)}>
                      删除
                    </button>
                  )}
                </div>
              </div>
            ))}
            {ledgers.length === 0 && <p className="muted">还没有账本，在下方添加一本。</p>}
          </div>
          {me?.user.role !== "viewer" && (
            <form className="card form-grid" onSubmit={addLedger}>
              <h2 className="full">新增账本</h2>
              <label>
                名称
                <input
                  value={ledgerForm.name}
                  onChange={(e) => setLedgerForm({ ...ledgerForm, name: e.target.value })}
                  placeholder="小林私房 / 周末摆摊"
                  required
                />
              </label>
              <label>
                类型
                <select
                  value={ledgerForm.type}
                  onChange={(e) =>
                    setLedgerForm({
                      ...ledgerForm,
                      type: e.target.value,
                      include_in_family: e.target.value !== "business",
                    })
                  }
                >
                  {LEDGER_TYPES.map(([t, label]) => (
                    <option key={t} value={t} disabled={!isOwner && t !== "personal"}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              {ledgerForm.type === "personal" && isOwner && (
                <label className="full">
                  归属成员
                  <select
                    value={ledgerForm.owner_user_id || me?.user.id}
                    onChange={(e) => setLedgerForm({ ...ledgerForm, owner_user_id: e.target.value })}
                  >
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.display_name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label className="full">
                简介
                <input
                  value={ledgerForm.description}
                  onChange={(e) => setLedgerForm({ ...ledgerForm, description: e.target.value })}
                  placeholder="可选，账本页会显示"
                />
              </label>
              {ledgerForm.type !== "business" && (
                <label className="full check">
                  <input
                    type="checkbox"
                    checked={ledgerForm.include_in_family}
                    onChange={(e) => setLedgerForm({ ...ledgerForm, include_in_family: e.target.checked })}
                  />
                  计入家庭总览与饼图
                </label>
              )}
              <div className="full">
                <span className="cat-label">图标</span>
                <div className="chips">
                  {LEDGER_ICONS.map((ic) => (
                    <button
                      type="button"
                      key={ic}
                      className={`chip icon-chip ${resolveLedgerIcon(ledgerForm.icon) === ic ? "on" : ""}`}
                      onClick={() => setLedgerForm({ ...ledgerForm, icon: ic })}
                      aria-label={ic}
                    >
                      <Icon name={ic} size={18} />
                    </button>
                  ))}
                </div>
              </div>
              <button className="btn full">创建账本</button>
            </form>
          )}
        </>
      )}

      {tab === "members" && (
        <>
          <div className="card">
            {members.map((m) => (
              <div className="member-row" key={m.id}>
                <div className="member-main">
                  <UserAvatar user={m} size={40} />
                  <div>
                    <strong>{m.display_name}</strong>
                    <div className="muted">
                      @{m.username}，{ROLE_LABEL[m.role] || m.role}
                    </div>
                    <div className="muted">微信：{m.wechat_alias || "未设置"}</div>
                  </div>
                </div>
                <div className="member-actions">
                  {(isOwner || m.id === me?.user.id) && (
                    <button type="button" className="btn ghost btn-sm" onClick={() => setEditMember({ ...m })}>
                      编辑
                    </button>
                  )}
                  {(isOwner || m.id === me?.user.id) && (
                    <button
                      type="button"
                      className="btn ghost btn-sm"
                      onClick={() => {
                        if (m.id === me?.user.id) {
                          setTab("profile");
                          show("请在下方「修改密码」表单操作");
                        } else {
                          setResetPwd({ id: m.id, password: "" });
                        }
                      }}
                    >
                      改密
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          {isOwner && (
            <form className="card form-grid" onSubmit={addMember}>
              <h2 className="full">添加家庭成员</h2>
              <label>
                登录名
                <input value={memberForm.username} onChange={(e) => setMemberForm({ ...memberForm, username: e.target.value })} required />
              </label>
              <label>
                初始密码
                <input
                  type="password"
                  value={memberForm.password}
                  onChange={(e) => setMemberForm({ ...memberForm, password: e.target.value })}
                  minLength={6}
                  required
                />
              </label>
              <label>
                昵称
                <input
                  value={memberForm.display_name}
                  onChange={(e) => setMemberForm({ ...memberForm, display_name: e.target.value })}
                  required
                />
              </label>
              <label>
                微信别名
                <input value={memberForm.wechat_alias} onChange={(e) => setMemberForm({ ...memberForm, wechat_alias: e.target.value })} />
              </label>
              <label className="full">
                角色
                <select value={memberForm.role} onChange={(e) => setMemberForm({ ...memberForm, role: e.target.value })}>
                  <option value="member">成员</option>
                  <option value="viewer">只读</option>
                  <option value="owner">家长</option>
                </select>
              </label>
              <button className="btn full">添加成员</button>
            </form>
          )}
        </>
      )}

      {tab === "wallets" && (
        <>
          <div className="card">
            {wallets.map((w) => (
              <div className="member-row" key={w.id}>
                <div>
                  <strong>{w.name}</strong>
                  <div className="muted">
                    {accountKindLabel(w.kind)}，期初 ¥ {money(w.opening_balance)}
                  </div>
                </div>
                <div className="member-actions">
                  {me?.user.role !== "viewer" && (
                    <button type="button" className="btn ghost btn-sm" onClick={() => setEditWallet({ ...w })}>
                      编辑
                    </button>
                  )}
                  {isOwner && (
                    <button type="button" className="btn ghost btn-sm" onClick={() => removeWallet(w.id)}>
                      删除
                    </button>
                  )}
                </div>
              </div>
            ))}
            {wallets.length === 0 && <p className="muted">还没有资金账户，记帐时需要选择账户。</p>}
          </div>
          {me?.user.role !== "viewer" && (
            <form className="card form-grid" onSubmit={addWallet}>
              <h2 className="full">新增资金账户</h2>
              <label>
                名称
                <input
                  value={walletForm.name}
                  onChange={(e) => setWalletForm({ ...walletForm, name: e.target.value })}
                  placeholder="小林微信 / 家庭备用金"
                  required
                />
              </label>
              <label>
                类型
                <select value={walletForm.kind} onChange={(e) => setWalletForm({ ...walletForm, kind: e.target.value })}>
                  {Object.entries(ACCOUNT_KIND_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="full">
                期初余额
                <input
                  type="text"
                  inputMode="decimal"
                  value={walletForm.opening_balance}
                  onChange={(e) => setWalletForm({ ...walletForm, opening_balance: e.target.value })}
                />
              </label>
              <button className="btn full">添加账户</button>
            </form>
          )}
        </>
      )}

      {editWallet && (
        <Modal onClose={() => setEditWallet(null)} onSubmit={saveWalletEdit} title={`编辑资金账户：${editWallet.name}`}>
          <label>
            名称
            <input value={editWallet.name} onChange={(e) => setEditWallet({ ...editWallet, name: e.target.value })} required />
          </label>
          <label>
            类型
            <select value={editWallet.kind} onChange={(e) => setEditWallet({ ...editWallet, kind: e.target.value })}>
              {Object.entries(ACCOUNT_KIND_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            期初余额
            <input
              type="text"
              inputMode="decimal"
              value={editWallet.opening_balance}
              onChange={(e) => setEditWallet({ ...editWallet, opening_balance: e.target.value })}
            />
          </label>
          <div className="modal-actions">
            <button type="button" className="btn ghost" onClick={() => setEditWallet(null)}>
              取消
            </button>
            <button className="btn">保存</button>
          </div>
        </Modal>
      )}

      {editLedger && (
        <Modal onClose={() => setEditLedger(null)} onSubmit={saveLedgerEdit} title={`编辑账本：${editLedger.name}`}>
          <div className="ledger-edit-cover">
            <LedgerThumb ledger={editLedger} size={72} />
            <label className="btn ghost btn-sm">
              上传封面
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={uploadLedgerCover} />
            </label>
          </div>
          <label>
            名称
            <input value={editLedger.name} onChange={(e) => setEditLedger({ ...editLedger, name: e.target.value })} required />
          </label>
          <label>
            简介
            <input value={editLedger.description || ""} onChange={(e) => setEditLedger({ ...editLedger, description: e.target.value })} />
          </label>
          {editLedger.type === "personal" && isOwner && (
            <label>
              归属成员
              <select
                value={editLedger.owner_user_id || ""}
                onChange={(e) => setEditLedger({ ...editLedger, owner_user_id: Number(e.target.value) })}
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.display_name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {editLedger.type !== "business" && (
            <label className="check">
              <input
                type="checkbox"
                checked={editLedger.include_in_family}
                onChange={(e) => setEditLedger({ ...editLedger, include_in_family: e.target.checked })}
              />
              计入家庭总览
            </label>
          )}
          <div className="chips">
            {LEDGER_ICONS.map((ic) => (
              <button
                type="button"
                key={ic}
                className={`chip icon-chip ${resolveLedgerIcon(editLedger.icon) === ic ? "on" : ""}`}
                onClick={() => setEditLedger({ ...editLedger, icon: ic })}
                aria-label={ic}
              >
                <Icon name={ic} size={18} />
              </button>
            ))}
          </div>
          <div className="modal-actions">
            <button type="button" className="btn ghost" onClick={() => setEditLedger(null)}>
              取消
            </button>
            <button className="btn">保存</button>
          </div>
        </Modal>
      )}

      {editMember && (
        <Modal onClose={() => setEditMember(null)} onSubmit={saveMemberEdit} title={`编辑成员：${editMember.display_name}`}>
          <label>
            昵称
            <input
              value={editMember.display_name}
              onChange={(e) => setEditMember({ ...editMember, display_name: e.target.value })}
              required
            />
          </label>
          <label>
            微信别名
            <input value={editMember.wechat_alias || ""} onChange={(e) => setEditMember({ ...editMember, wechat_alias: e.target.value })} />
          </label>
          {isOwner && editMember.id !== me?.user.id && (
            <label>
              角色
              <select value={editMember.role} onChange={(e) => setEditMember({ ...editMember, role: e.target.value })}>
                <option value="member">成员</option>
                <option value="viewer">只读</option>
                <option value="owner">家长</option>
              </select>
            </label>
          )}
          <div className="chips">
            {AVATAR_COLORS.map((c) => (
              <button
                type="button"
                key={c}
                className={`color-dot ${editMember.avatar_color === c ? "on" : ""}`}
                aria-label={`头像颜色 ${AVATAR_COLORS.indexOf(c) + 1}`}
                aria-pressed={editMember.avatar_color === c}
                style={{ background: c }}
                onClick={() => setEditMember({ ...editMember, avatar_color: c })}
              />
            ))}
          </div>
          <div className="modal-actions">
            <button type="button" className="btn ghost" onClick={() => setEditMember(null)}>
              取消
            </button>
            <button className="btn">保存</button>
          </div>
        </Modal>
      )}

      {resetPwd.id && resetPwd.id !== me?.user.id && (
        <Modal onClose={() => setResetPwd({ id: null, password: "" })} onSubmit={doResetPassword} title="重置成员密码">
          <label>
            新密码
            <input
              type="password"
              value={resetPwd.password}
              onChange={(e) => setResetPwd({ ...resetPwd, password: e.target.value })}
              minLength={6}
              required
            />
          </label>
          <div className="modal-actions">
            <button type="button" className="btn ghost" onClick={() => setResetPwd({ id: null, password: "" })}>
              取消
            </button>
            <button className="btn">确认重置</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
