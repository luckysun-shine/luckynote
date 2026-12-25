/* 示例数据。页面上的合计、预算、对比都由这里的流水算出，不单独写死。 */
const TODAY = 25;
const DAYS = 31;
const PREV_DAYS = 30;
const YEAR = 2026;
const MONTH = 12;
const BUDGET = 8000;

const CATS = {
  food: { name: "餐饮", icon: "utensils", color: "var(--k1)" },
  home: { name: "居住", icon: "house", color: "var(--k2)" },
  shop: { name: "购物", icon: "bag", color: "var(--k3)" },
  daily: { name: "日用", icon: "basket", color: "var(--k4)" },
  traffic: { name: "交通", icon: "train", color: "var(--k5)" },
  fun: { name: "娱乐", icon: "coffee", color: "var(--k6)" },
  health: { name: "医疗", icon: "heart", color: "var(--k7)" },
  learn: { name: "学习", icon: "cap", color: "var(--k8)" },
  gift: { name: "人情", icon: "gift", color: "var(--k9)" },
  salary: { name: "工资", icon: "briefcase", color: "var(--k5)" },
  bonus: { name: "奖金", icon: "gift", color: "var(--k8)" },
  refund: { name: "报销", icon: "receipt", color: "var(--k2)" },
  project: { name: "项目款", icon: "briefcase", color: "var(--k5)" },
  sale: { name: "销售", icon: "bag", color: "var(--k8)" },
  stock: { name: "进货", icon: "box", color: "var(--k6)" },
  fee: { name: "平台费", icon: "receipt", color: "var(--k7)" },
  tool: { name: "工具订阅", icon: "box", color: "var(--k1)" },
};

const PICKS = {
  life: {
    expense: ["food", "traffic", "daily", "shop", "home", "fun", "health", "learn", "gift"],
    income: ["salary", "bonus", "refund"],
  },
  biz: { expense: ["stock", "fee", "tool"], income: ["project", "sale"] },
};

const LEDGERS = [
  { id: "mine", name: "我的日常", scope: "life" },
  { id: "family", name: "家庭公共", scope: "life" },
  { id: "design", name: "设计副业", scope: "biz" },
];
const ACCOUNTS = [
  { id: "wx", name: "微信零钱" },
  { id: "bank", name: "招商银行卡" },
  { id: "cash", name: "家庭备用金" },
  { id: "biz", name: "经营收款码" },
];

let nextId = 1;
const row = (day, time, cat, amount, note, who = "小林", ledger = "mine", account = "wx") => {
  const l = LEDGERS.find((x) => x.id === ledger);
  const type = PICKS[l.scope].income.includes(cat) ? "income" : "expense";
  return { id: nextId++, day, time, cat, amount, note, who, ledger, account, type, scope: l.scope };
};

const SAMPLE = [
  row(1, "12:20", "food", 38, "午饭"),
  row(1, "18:40", "traffic", 6.5, "地铁"),
  row(1, "21:05", "tool", 68, "设计软件订阅", "小林", "design", "biz"),
  row(2, "12:31", "food", 42, "公司楼下拉面"),
  row(2, "20:10", "daily", 63.9, "纸巾和洗衣液", "小圆"),
  row(3, "08:52", "traffic", 100, "公交卡充值"),
  row(3, "19:12", "food", 56, "牛肉粉", "小圆"),
  row(4, "18:33", "food", 86, "买菜", "小圆"),
  row(5, "09:00", "salary", 18000, "月薪", "小林", "mine", "bank"),
  row(5, "10:15", "home", 2600, "房租", "小林", "family", "bank"),
  row(5, "19:40", "food", 128, "火锅", "小圆"),
  row(6, "09:00", "salary", 12000, "月薪", "小圆", "family", "bank"),
  row(6, "15:22", "food", 28, "手冲咖啡"),
  row(6, "19:30", "fun", 118, "电影两张"),
  row(7, "18:15", "food", 74.5, "买菜", "小圆"),
  row(8, "11:02", "home", 220, "水电燃气", "小林", "family", "cash"),
  row(9, "12:25", "food", 35, "午饭"),
  row(9, "16:48", "project", 2800, "品牌海报尾款", "小林", "design", "biz"),
  row(10, "10:30", "stock", 260, "印刷耗材", "小林", "design", "biz"),
  row(11, "12:18", "food", 31, "午饭"),
  row(11, "21:14", "shop", 159, "厨房置物架", "小圆"),
  row(12, "11:20", "food", 132, "周末超市", "小圆", "family", "cash"),
  row(12, "22:08", "traffic", 48, "打车回家"),
  row(13, "18:30", "food", 216, "和爸妈吃饭", "小林", "family", "cash"),
  row(14, "19:05", "food", 36, "晚餐外卖", "小圆"),
  row(15, "12:12", "food", 29, "午饭"),
  row(15, "20:41", "health", 85.6, "感冒药", "小圆"),
  row(16, "14:00", "project", 960, "小程序图标", "小林", "design", "biz"),
  row(16, "19:00", "learn", 99, "水彩课", "小圆"),
  row(17, "19:22", "food", 68, "烤鱼"),
  row(19, "10:50", "food", 143, "周末超市", "小圆", "family", "cash"),
  row(19, "15:36", "shop", 239, "保暖外套", "小圆"),
  row(20, "11:05", "traffic", 62, "周末打车"),
  row(20, "18:20", "food", 54, "饺子和凉菜"),
  row(21, "12:22", "food", 33, "午饭"),
  row(22, "12:30", "food", 40, "午饭"),
  row(22, "20:35", "daily", 47.8, "垃圾袋和洗洁精", "小圆"),
  row(23, "18:10", "food", 91, "买菜", "小圆"),
  row(23, "21:30", "fee", 42, "平台服务费", "小林", "design", "biz"),
  row(24, "16:20", "gift", 168, "圣诞礼物"),
  row(24, "19:45", "food", 188, "平安夜晚餐", "小圆", "family", "cash"),
  row(25, "08:42", "food", 26, "早餐和咖啡"),
  row(25, "09:10", "traffic", 5, "地铁"),
];

/* 上月流水：[日, 分类, 金额] */
const PREV = [
  [1, "food", 112], [2, "food", 39], [2, "traffic", 6.5], [3, "food", 44], [4, "traffic", 100],
  [5, "home", 2600], [5, "salary", 18000], [6, "salary", 12000], [6, "food", 72], [7, "food", 138],
  [8, "home", 238], [9, "food", 41], [10, "daily", 96], [11, "shop", 899], [11, "food", 36],
  [12, "food", 33], [13, "food", 65], [14, "food", 124], [15, "fun", 156], [16, "food", 37],
  [17, "traffic", 43], [18, "food", 58], [19, "learn", 99], [20, "food", 46], [21, "food", 131],
  [22, "gift", 300], [23, "food", 35], [24, "daily", 52], [25, "food", 47], [26, "food", 38],
  [27, "traffic", 39], [28, "food", 146], [29, "fun", 88], [30, "food", 52],
  [3, "tool", 68], [8, "project", 1800], [12, "stock", 410], [20, "fee", 30], [26, "sale", 520],
].map(([day, cat, amount]) => ({
  day,
  cat,
  amount,
  scope: cat in { project: 1, sale: 1, stock: 1, fee: 1, tool: 1 } ? "biz" : "life",
  type: ["salary", "bonus", "refund", "project", "sale"].includes(cat) ? "income" : "expense",
}));

/* 1 至 10 月按分类的月度基数与浮动，用来生成年度视图 */
const YEAR_BASE = {
  life: {
    expense: { food: 1650, home: 2830, shop: 420, daily: 130, traffic: 210, fun: 170, health: 60, learn: 99, gift: 150 },
    income: { salary: 30000, bonus: 0, refund: 120 },
  },
  biz: { expense: { stock: 320, fee: 45, tool: 68 }, income: { project: 1900, sale: 380 } },
};
const YEAR_WAVE = [1.12, 1.3, 0.94, 0.98, 1.05, 1.08, 0.96, 1.02, 0.99, 1.1];
const STEADY = ["home", "salary", "tool", "learn"];
