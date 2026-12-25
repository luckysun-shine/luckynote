import { useCallback, useEffect, useRef, useState } from "react";

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

/** 连接状态变化时通知外壳：连不上时显示提示条，恢复后自动收起 */
function reportOnline(online) {
  window.dispatchEvent(new CustomEvent("ln:online", { detail: online }));
}

async function request(path, init, fallback) {
  let res;
  try {
    res = await fetch(path, init);
  } catch {
    reportOnline(false);
    throw new ApiError("连不上服务器，请检查网络", 0);
  }
  // 隧道或反向代理还在、但后面的服务没起来时，返回的是网关错误
  const online = res.status < 502 || res.status > 504;
  reportOnline(online);
  if (!online) throw new ApiError("连不上服务器，请稍后再试", 0);
  if (!res.ok) {
    let msg = fallback;
    try {
      msg = (await res.json()).detail || msg;
    } catch {
      /* 错误内容不是 JSON，用默认文案 */
    }
    throw new ApiError(typeof msg === "string" ? msg : JSON.stringify(msg), res.status);
  }
  return res.json();
}

const auth = (token) => (token ? { Authorization: `Bearer ${token}` } : {});

export function api(path, { method = "GET", token, body } = {}) {
  return request(
    path,
    {
      method,
      headers: { "Content-Type": "application/json", ...auth(token) },
      body: body ? JSON.stringify(body) : undefined,
    },
    "请求失败"
  );
}

export function apiUpload(path, token, file) {
  const form = new FormData();
  form.append("file", file);
  return request(path, { method: "POST", headers: auth(token), body: form }, "上传失败");
}

export async function downloadFile(path, token, filename) {
  const res = await fetch(path, { headers: auth(token) });
  if (!res.ok) throw new Error("下载失败");
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * 读接口数据。path 为空时不请求；换 path 时先保留旧数据，避免界面闪空。
 * tick 变化会重新读取（记了新账、重新连上服务器）。
 */
export function useApi(path, token, { tick = 0, onError } = {}) {
  const [state, setState] = useState({ data: null, path: null });
  const latest = useRef(0);
  const report = useRef(onError);
  report.current = onError;

  const reload = useCallback(() => {
    if (!path) return undefined;
    const id = ++latest.current;
    return api(path, { token })
      .then((data) => id === latest.current && setState({ data, path }))
      .catch((err) => id === latest.current && err.status !== 0 && report.current?.(err.message));
  }, [path, token]);

  useEffect(() => {
    reload();
    return () => {
      latest.current += 1;
    };
  }, [reload, tick]);

  return { data: path ? state.data : null, fresh: state.path === path, reload };
}

/** 账本、账户、分类：记账和编辑账单都要用 */
export function useMeta(token, tick = 0) {
  const [meta, setMeta] = useState({ ledgers: [], accounts: [], cats: [], ready: false });
  useEffect(() => {
    if (!token) return undefined;
    let alive = true;
    Promise.all([
      api("/api/v1/ledgers", { token }),
      api("/api/v1/accounts", { token }),
      api("/api/v1/categories", { token }),
    ])
      .then(([ledgers, accounts, cats]) => alive && setMeta({ ledgers, accounts, cats, ready: true }))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [token, tick]);
  return meta;
}

/** 弹层打开时锁住页面滚动（iOS 上只设 overflow 不够） */
export function useBodyScrollLock() {
  useEffect(() => {
    const { style } = document.body;
    const prev = [style.position, style.top, style.width];
    const y = window.scrollY;
    style.position = "fixed";
    style.top = `-${y}px`;
    style.width = "100%";
    return () => {
      [style.position, style.top, style.width] = prev;
      window.scrollTo(0, y);
    };
  }, []);
}

/* ---------- 金额 ---------- */
export const money = (n) =>
  Number(n || 0).toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const whole = (n) => Math.round(Number(n || 0)).toLocaleString("zh-CN");
/** 负数写成 −¥12.00，而不是 ¥-12.00 */
export const signed = (n) => `${n < 0 ? "−" : ""}¥${money(Math.abs(n))}`;

/** 日历格子里的紧凑金额 */
export function moneyCell(n) {
  const v = Math.abs(Number(n || 0));
  if (!v) return "";
  if (v >= 1e8) return `${(v / 1e8).toFixed(1)}亿`;
  if (v >= 1e4) return `${(v / 1e4).toFixed(v >= 1e6 || v % 1e4 === 0 ? 0 : 1)}万`;
  return whole(v);
}

/* ---------- 日期 ---------- */
export const pad2 = (n) => String(n).padStart(2, "0");
export const iso = (y, m, d) => `${y}-${pad2(m)}-${pad2(d)}`;
export const daysInMonth = (y, m) => new Date(y, m, 0).getDate();
/** 以周一为一周的开始，当月 1 号前要空几格 */
export const leadingBlanks = (y, m) => (new Date(y, m - 1, 1).getDay() + 6) % 7;
export function shiftMonth(y, m, delta) {
  const i = y * 12 + m - 1 + delta;
  return [Math.floor(i / 12), (i % 12) + 1];
}
export function today() {
  const n = new Date();
  return { y: n.getFullYear(), m: n.getMonth() + 1, d: n.getDate() };
}
export function todayIso(offset = 0) {
  const n = new Date();
  n.setDate(n.getDate() + offset);
  return iso(n.getFullYear(), n.getMonth() + 1, n.getDate());
}
const WEEK = "日一二三四五六";
/** 今天 / 昨天 / 12月5日 周六；不是今年时带上年份 */
export function dayName(date = "", { short = true } = {}) {
  const key = date.slice(0, 10);
  if (!key) return "";
  if (short && key === todayIso()) return "今天";
  if (short && key === todayIso(-1)) return "昨天";
  const [y, m, d] = key.split("-").map(Number);
  const year = y === today().y ? "" : `${y}年`;
  return `${year}${m}月${d}日 周${WEEK[new Date(y, m - 1, d).getDay()]}`;
}
export const byDate = (days = []) => Object.fromEntries(days.map((d) => [d.date, d]));

/* ---------- 分类与名称 ---------- */
/** 每个分类固定一个图标和一种颜色，全应用一致 */
const CATEGORY = {
  餐饮: ["utensils", "orange"],
  交通: ["train-front", "cyan"],
  居住: ["house", "mint"],
  日用: ["shopping-basket", "violet"],
  购物: ["bag", "blue"],
  娱乐: ["film", "plum"],
  医疗: ["first-aid", "red"],
  教育: ["graduation-cap", "amber"],
  人情: ["gift", "pink"],
  工资: ["briefcase", "mint"],
  奖金: ["coins", "amber"],
  报销: ["receipt", "blue"],
  项目款: ["briefcase", "violet"],
  "带货/销售": ["store", "mint"],
  进货成本: ["package", "orange"],
  平台扣点: ["percent", "pink"],
  工具订阅: ["wrench", "blue"],
};
const GUESS = [
  [/餐|饭|美食|外卖|咖啡/, "餐饮"],
  [/交通|出行|车|地铁/, "交通"],
  [/房|住|水电|物业/, "居住"],
  [/日用|超市/, "日用"],
  [/购物|衣|淘宝/, "购物"],
  [/娱乐|游戏|电影|休闲/, "娱乐"],
  [/医|药|健康/, "医疗"],
  [/学|教育|书|课/, "教育"],
  [/人情|礼|红包/, "人情"],
  [/工资|薪/, "工资"],
  [/进货|材料|包装/, "进货成本"],
];
export function categoryStyle(name = "") {
  const hit = CATEGORY[name] || CATEGORY[GUESS.find(([re]) => re.test(name))?.[1]];
  const [icon, hue] = hit || ["ellipsis", "ash"];
  return { icon, hue };
}

/** 个人账本和家庭账本各有一套同名分类，统计时合成一项 */
export function mergeCats(list = []) {
  const map = new Map();
  for (const c of list) {
    const cur = map.get(c.name) || { name: c.name, value: 0, count: 0 };
    cur.value += c.value || 0;
    cur.count += c.count || 0;
    map.set(c.name, cur);
  }
  return [...map.values()].filter((c) => c.value > 0).sort((a, b) => b.value - a.value);
}

/** 有「家庭总支出」预算就用它；分类预算包含在里面，不能再加一遍 */
export function totalBudget(budgets = []) {
  const all = budgets.find((b) => b.category_name === "家庭总支出");
  if (all) return { amount: all.amount, spent: all.spent };
  return budgets.reduce((s, b) => ({ amount: s.amount + b.amount, spent: s.spent + b.spent }), { amount: 0, spent: 0 });
}

export const ACCOUNT_KIND_LABELS = {
  cash: "现金",
  bank: "银行卡",
  ewallet: "微信/支付宝",
  credit: "信用卡",
  business: "经营收款",
};
export const accountKindLabel = (kind) => ACCOUNT_KIND_LABELS[kind] || kind;

export const words = (isLife) =>
  isLife
    ? { expense: "支出", income: "收入", left: "结余", spent: "花了", earned: "收入" }
    : { expense: "实付", income: "实收", left: "净利润", spent: "实付", earned: "实收" };

export function canEditLedger(me, ledger) {
  if (!me?.user || !ledger) return false;
  if (me.user.role === "viewer") return false;
  if (me.user.role === "owner") return true;
  if (ledger.type === "personal" && ledger.owner_user_id === me.user.id) return true;
  return (ledger.type === "family" || ledger.type === "business") && me.user.role === "member";
}

export function canEditTx(me, t) {
  if (!me?.user || !t) return false;
  if (me.user.role === "viewer") return false;
  if (me.user.role === "owner") return true;
  return t.user_id === me.user.id;
}
