import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { accountKindLabel, api, dayName, money, todayIso, useBodyScrollLock } from "../lib.js";
import { CatIcon, Chip, Icon, LedgerThumb, Switch } from "../ui.jsx";

const DRAFT_KEY = "ln_tx_draft";
const LAST_KEY = "ln_last_pick";
const ORDER = ["餐饮", "交通", "日用", "购物", "居住", "娱乐", "医疗", "教育", "人情"];
const SHOWN = 10;

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
}

function startForm() {
  const draft = read(DRAFT_KEY) || {};
  const last = read(LAST_KEY) || {};
  return {
    amount: "",
    note: "",
    category_id: "",
    date: todayIso(),
    ledger_id: last.ledger_id || "",
    account_id: last.account_id || "",
    ...draft,
    // 旧草稿可能带转账类型，统一当支出
    type: draft.type === "income" ? "income" : "expense",
  };
}

export default function AddSheet({ token, meta, show, onClose, onSaved }) {
  const { ledgers, accounts, cats, ready } = meta;
  const [form, setForm] = useState(startForm);
  const [pick, setPick] = useState("");
  const [allCats, setAllCats] = useState(false);
  const [saving, setSaving] = useState(false);
  const [closing, setClosing] = useState(false);
  const sheet = useRef(null);
  const note = useRef(null);
  useBodyScrollLock();

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const ledger = ledgers.find((l) => String(l.id) === String(form.ledger_id)) || ledgers.find((l) => l.type !== "business") || ledgers[0];
  const account = accounts.find((a) => String(a.id) === String(form.account_id)) || accounts[0];
  const isBiz = ledger?.type === "business";
  const rank = (c) => (ORDER.includes(c.name) ? ORDER.indexOf(c.name) : c.name.includes("其他") ? 99 : 50);
  const options = cats.filter((c) => c.kind === form.type && c.ledger_type === ledger?.type).sort((a, b) => rank(a) - rank(b));
  const cat = options.find((c) => String(c.id) === String(form.category_id)) || options[0];
  const shown = allCats || options.length <= SHOWN ? options : options.slice(0, SHOWN - 1);
  const typeWord = form.type === "income" ? (isBiz ? "实收" : "收入") : isBiz ? "实付" : "支出";

  // 有金额就随时存着：误关、刷新、断网都不会丢
  useEffect(() => {
    if (Number(form.amount) > 0) localStorage.setItem(DRAFT_KEY, JSON.stringify(form));
    else localStorage.removeItem(DRAFT_KEY);
  }, [form]);

  useLayoutEffect(() => sheet.current?.focus({ preventScroll: true }), []);

  function finish(after) {
    setClosing(true);
    setTimeout(() => {
      onClose();
      if (after) after();
    }, 260);
  }

  function close() {
    if (closing) return;
    const kept = Number(form.amount) > 0;
    finish(
      kept &&
        (() =>
          show(`¥${form.amount} 还没保存，下次打开接着记`, [["丢弃", () => (localStorage.removeItem(DRAFT_KEY), show("已丢弃这笔草稿"))]])),
    );
  }

  function tap(key) {
    setForm((f) => {
      let a = f.amount;
      if (key === "back") a = a.slice(0, -1);
      else if (key === ".") a = a.includes(".") ? a : `${a || "0"}.`;
      else {
        for (const c of key) {
          if (a.includes(".") ? a.split(".")[1].length >= 2 : a.length >= 8) break;
          a = a === "0" ? c : a + c;
        }
      }
      return { ...f, amount: a };
    });
  }

  async function save(again) {
    if (saving || closing) return;
    if (!(Number(form.amount) > 0)) return show("先输入金额，再保存");
    if (!ready || !cat || !ledger || !account) return show("账本还没读取好，请稍等");
    setSaving(true);
    try {
      const tx = await api("/api/v1/transactions", {
        token,
        method: "POST",
        body: {
          type: form.type,
          amount: Number(form.amount),
          note: form.note.trim(),
          ledger_id: ledger.id,
          account_id: account.id,
          category_id: cat.id,
          occurred_at: `${form.date}T12:00:00`,
        },
      });
      localStorage.setItem(LAST_KEY, JSON.stringify({ ledger_id: ledger.id, account_id: account.id }));
      localStorage.removeItem(DRAFT_KEY);
      if (again) {
        set({ amount: "", note: "" });
        setPick("");
        onSaved(tx, true);
      } else finish(() => onSaved(tx, false));
    } catch (err) {
      show(err.status === 0 ? "连不上服务器，还没保存。金额已留着，连上后再存" : err.message);
    } finally {
      setSaving(false);
    }
  }

  const act = useRef(null);
  act.current = { tap, save, close };
  useEffect(() => {
    function onKey(e) {
      if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
      if (e.key === "Escape") return act.current.close();
      const typing = e.target.tagName === "INPUT";
      if (e.key === "Enter") {
        // 用 Tab 走到某个按钮上时，回车应该按下那个按钮
        if (e.target.tagName === "BUTTON" && sheet.current.contains(e.target)) return;
        e.preventDefault();
        return act.current.save(false);
      }
      if (typing) return;
      const key = e.key === "Backspace" ? "back" : /^[0-9.]$/.test(e.key) ? e.key : null;
      if (!key) return;
      e.preventDefault();
      sheet.current.focus({ preventScroll: true });
      act.current.tap(key);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /* 按住顶部往下拖可以关闭 */
  const drag = useRef(null);
  function dragStart(e) {
    if (e.target.closest("button") || window.innerWidth >= 860) return;
    drag.current = { y: e.clientY, dy: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function dragMove(e) {
    if (!drag.current) return;
    drag.current.dy = Math.max(0, e.clientY - drag.current.y);
    sheet.current.style.transition = "none";
    sheet.current.style.transform = `translateY(${drag.current.dy}px)`;
  }
  function dragEnd() {
    if (!drag.current) return;
    const far = drag.current.dy > 90;
    drag.current = null;
    sheet.current.style.transition = "";
    sheet.current.style.transform = "";
    if (far) close();
  }
  const dragProps = { onPointerDown: dragStart, onPointerMove: dragMove, onPointerUp: dragEnd, onPointerCancel: dragEnd };

  const toggle = (id) => setPick(pick === id ? "" : id);
  const chip = (id, icon, text, label) => (
    <button type="button" className="chip" aria-expanded={pick === id} aria-label={`${label}：${text}`} onClick={() => toggle(id)}>
      <Icon name={icon} size={20} />
      {text}
    </button>
  );
  const quickDays = [
    ["今天", todayIso()],
    ["昨天", todayIso(-1)],
    ["前天", todayIso(-2)],
  ];

  return (
    <div className={`layer ${closing ? "closing" : ""}`} onClick={close}>
      <section
        className="add"
        ref={sheet}
        role="dialog"
        aria-modal="true"
        aria-label={isBiz ? "记经营账" : "记一笔"}
        tabIndex={-1}
        onClick={(e) => {
          e.stopPropagation();
          // 点过按钮后把焦点还给弹层，接着按回车就是保存
          if (e.detail > 0 && e.target.closest("button")) sheet.current.focus({ preventScroll: true });
        }}
      >
        <div className="add-grab" aria-hidden="true" {...dragProps} />
        <div className="add-head" {...dragProps}>
          <button type="button" className="link" onClick={close}>
            关闭
          </button>
          <Switch
            label="类型"
            value={form.type}
            options={[
              ["expense", isBiz ? "实付" : "支出"],
              ["income", isBiz ? "实收" : "收入"],
            ]}
            onChange={(type) => set({ type, category_id: "" })}
          />
          <button
            type="button"
            className="link ledger"
            aria-expanded={pick === "ledger"}
            aria-label={`账本：${ledger?.name || ""}`}
            onClick={() => toggle("ledger")}
          >
            <span>{ledger?.name || "账本"}</span>
            <Icon name="chevron-down" size={14} />
          </button>
        </div>
        <div
          className={`add-amt num ${form.amount.length > 9 ? "long" : ""}`}
          aria-live="polite"
          aria-label={`${typeWord}金额 ${form.amount || 0} 元`}
        >
          <small>¥</small>
          {form.amount || <span className="ghost">0</span>}
          <i aria-hidden="true" />
        </div>
        <div className="add-body">
          {pick === "ledger" && (
            <div className="options" role="group" aria-label="选择账本">
              {ledgers.map((l) => (
                <Chip
                  key={l.id}
                  on={l.id === ledger?.id}
                  onClick={() => (set({ ledger_id: l.id, category_id: "" }), setPick(""), setAllCats(false))}
                >
                  <LedgerThumb ledger={l} size={24} />
                  {l.name}
                </Chip>
              ))}
            </div>
          )}
          <div className="cats" role="group" aria-label="分类">
            {shown.map((c) => (
              <button key={c.id} type="button" className="cat" aria-pressed={c.id === cat?.id} onClick={() => set({ category_id: c.id })}>
                <CatIcon name={c.name} size={24} />
                {c.name}
              </button>
            ))}
            {shown.length < options.length && (
              <button type="button" className="cat" onClick={() => setAllCats(true)}>
                <span className="tx-icon" style={{ "--h": "var(--ash)", "--hb": "var(--ash-bg)" }}>
                  <Icon name="shapes" size={24} />
                </span>
                更多分类
              </button>
            )}
          </div>
          <div className="chips">
            {chip("date", "calendar", dayName(form.date), "日期")}
            {chip("note", "pen", form.note || "备注", "备注")}
            {chip("account", "wallet", account?.name || "账户", form.type === "income" ? "收款账户" : "付款账户")}
          </div>
          {pick === "date" && (
            <div className="options" role="group" aria-label="选择日期">
              {quickDays.map(([t, d]) => (
                <Chip key={d} on={form.date === d} onClick={() => (set({ date: d }), setPick(""))}>
                  {t}
                </Chip>
              ))}
              <input
                type="date"
                aria-label="其他日期"
                value={form.date}
                onChange={(e) => e.target.value && set({ date: e.target.value })}
              />
            </div>
          )}
          {pick === "account" && (
            <div className="options" role="group" aria-label="选择账户">
              {accounts.map((a) => (
                <Chip key={a.id} on={a.id === account?.id} onClick={() => (set({ account_id: a.id }), setPick(""))}>
                  {a.name}
                  <small>{accountKindLabel(a.kind)}</small>
                </Chip>
              ))}
              {ready && !accounts.length && <p className="muted">还没有资金账户，先到“我的 → 账户资产”添加一个。</p>}
            </div>
          )}
          {pick === "note" && (
            <div className="options">
              <input
                ref={note}
                autoFocus
                value={form.note}
                maxLength={200}
                placeholder="例如：和同事吃午饭"
                aria-label="备注"
                enterKeyHint="done"
                onChange={(e) => set({ note: e.target.value })}
              />
            </div>
          )}
        </div>
        <div className="pad" role="group" aria-label="数字键盘">
          {["1", "2", "3"].map((k) => (
            <button key={k} type="button" onClick={() => tap(k)}>
              {k}
            </button>
          ))}
          <button type="button" className="soft" aria-label="删除一位" onClick={() => tap("back")}>
            <Icon name="backspace" size={24} />
          </button>
          {["4", "5", "6"].map((k) => (
            <button key={k} type="button" onClick={() => tap(k)}>
              {k}
            </button>
          ))}
          <button type="button" className="soft" disabled={saving} aria-label="保存并再记一笔" onClick={() => save(true)}>
            保存再记
          </button>
          {["7", "8", "9"].map((k) => (
            <button key={k} type="button" onClick={() => tap(k)}>
              {k}
            </button>
          ))}
          <button type="button" className="save" disabled={saving} onClick={() => save(false)}>
            <span>
              {saving ? "保存中" : "保存"}
              <kbd>回车</kbd>
            </span>
          </button>
          {[".", "0", "00"].map((k) => (
            <button key={k} type="button" onClick={() => tap(k)}>
              {k}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

export const savedText = (tx) => `已记${tx.category_name} ¥${money(tx.amount)}`;
