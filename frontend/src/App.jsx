import { useCallback, useEffect, useRef, useState } from "react";
import { api, useMeta } from "./lib.js";
import AddSheet, { savedText } from "./pages/AddSheet.jsx";
import Accounts from "./pages/Accounts.jsx";
import Ai from "./pages/Ai.jsx";
import Backup from "./pages/Backup.jsx";
import Bills from "./pages/Bills.jsx";
import Biz from "./pages/Biz.jsx";
import Books from "./pages/Books.jsx";
import Budget from "./pages/Budget.jsx";
import CalendarPage from "./pages/Calendar.jsx";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import Me from "./pages/Me.jsx";
import Settings from "./pages/Settings.jsx";
import Stats from "./pages/Stats.jsx";
import { Icon, UserAvatar } from "./ui.jsx";

const TABS = [["home", "首页", "home"], ["bills", "账单", "bills"], ["add"], ["stats", "统计", "stats"], ["me", "我的", "me"]];
const PAGES = {
  home: Home,
  bills: Bills,
  stats: Stats,
  calendar: CalendarPage,
  books: Books,
  accounts: Accounts,
  biz: Biz,
  budget: Budget,
  settings: Settings,
  family: Settings,
  backup: Backup,
  ai: Ai,
  me: Me,
};
/** 内层页归在哪个标签下 */
const TAB_OF = { home: "home", calendar: "home", accounts: "home", bills: "bills", stats: "stats" };
const ROLE = { owner: "家长", member: "成员", viewer: "只读" };
const HOME = { page: "home", params: null, depth: 0 };

function useToast() {
  const [toast, setToast] = useState(null);
  const timer = useRef();
  const hide = useCallback(() => setToast(null), []);
  /** actions: [[按钮文字, 点击后做什么]] */
  const show = useCallback((text, actions = []) => {
    clearTimeout(timer.current);
    setToast({ text, actions });
    timer.current = setTimeout(() => setToast(null), actions.length ? 6000 : 2800);
  }, []);
  return [toast, show, hide];
}

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("ln_token") || "");
  const [me, setMe] = useState(null);
  const [at, setAt] = useState(() => (PAGES[history.state?.page] ? history.state : HOME));
  const [tick, setTick] = useState(0);
  const [adding, setAdding] = useState(false);
  const [freshId, setFreshId] = useState(null);
  const [offline, setOffline] = useState(false);
  const [toast, show, hideToast] = useToast();
  const meta = useMeta(token, tick);
  const refresh = useCallback(() => setTick((t) => t + 1), []);

  const go = useCallback(
    (page, params = null) => {
      if (page === "add") {
        if (me?.user.role === "viewer") show("你是只读成员，不能记账。需要的话请家长调整权限");
        else setAdding(true);
        return;
      }
      setAt((cur) => {
        const next = { page, params, depth: cur.depth + 1 };
        if (cur.page === page && !params && !cur.params) return cur;
        return next;
      });
      window.scrollTo(0, 0);
    },
    [me, show],
  );
  /** 从哪来回哪去；直接打开的内层页没有上一页，就去它的上级 */
  const back = useCallback((parent) => (history.state?.depth > 0 ? history.back() : go(parent)), [go]);

  // 每进一页记一条浏览记录，手机的返回手势和浏览器后退才能用
  useEffect(() => {
    if (!history.state || history.state.depth === undefined) history.replaceState(at, "");
    else if (history.state.depth !== at.depth) history.pushState(at, "");
  }, [at]);
  useEffect(() => {
    history.scrollRestoration = "manual";
    const onPop = (e) => {
      setAdding(false);
      setAt(PAGES[e.state?.page] ? e.state : HOME);
      window.scrollTo(0, 0);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("ln_token");
    history.replaceState(HOME, "");
    setAt(HOME);
    setMe(null);
    setAdding(false);
    setToken("");
  }, []);

  useEffect(() => {
    if (!token || me) return;
    api("/api/v1/me", { token })
      .then(setMe)
      // 只有登录真的失效才退出；断网或服务重启时留在原处
      .catch((err) => err.status === 401 && logout());
  }, [token, me, tick, logout]);

  const wasOffline = useRef(false);
  useEffect(() => {
    const onChange = ({ detail: online }) => {
      if (online === !wasOffline.current) return;
      wasOffline.current = !online;
      setOffline(!online);
      if (online) refresh();
    };
    window.addEventListener("ln:online", onChange);
    window.addEventListener("online", refresh);
    return () => {
      window.removeEventListener("ln:online", onChange);
      window.removeEventListener("online", refresh);
    };
  }, [refresh]);

  useEffect(() => {
    if (!token) return undefined;
    const onKey = (e) => {
      if (e.key.toLowerCase() !== "n" || e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || document.querySelector(".layer")) return;
      e.preventDefault();
      go("add");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [token, go]);

  function saved(tx, again) {
    setFreshId(tx.id);
    refresh();
    const undo = async () => {
      try {
        await api(`/api/v1/transactions/${tx.id}`, { token, method: "DELETE" });
        refresh();
        show("已撤销");
      } catch (err) {
        show(err.message);
      }
    };
    const actions = [["撤销", undo]];
    if (!again) actions.push(["查看账单", () => go("bills")]);
    show(savedText(tx), actions);
  }

  const bar = toast && (
    <div className={`toast ${adding ? "up" : ""}`} role="status">
      <span>{toast.text}</span>
      {toast.actions.map(([text, run]) => (
        <button
          key={text}
          type="button"
          onClick={() => {
            hideToast();
            run();
          }}
        >
          {text}
        </button>
      ))}
    </div>
  );

  if (!token) {
    return (
      <>
        <Login
          show={show}
          onLogin={(t) => {
            localStorage.setItem("ln_token", t);
            setToken(t);
          }}
        />
        {bar}
      </>
    );
  }

  const Page = PAGES[at.page];
  const tab = TAB_OF[at.page] || "me";
  return (
    <div className="app">
      <nav className="nav" aria-label="主导航">
        <button type="button" className="nav-brand" onClick={() => go("settings", { tab: "profile" })}>
          <img src="/brand/mark.svg" alt="" />
          luckynest
        </button>
        {TABS.map(([id, label, icon]) =>
          id === "add" ? (
            <button key={id} type="button" className="nav-add" aria-label="记一笔" onClick={() => go("add")}>
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M12 5v14M5 12h14" />
              </svg>
              <span>记一笔</span>
              <kbd>N</kbd>
            </button>
          ) : (
            <button key={id} type="button" className="nav-item" aria-current={tab === id ? "page" : undefined} onClick={() => go(id)}>
              <Icon name={tab === id ? `${icon}-on` : icon} size={24} />
              {label}
            </button>
          ),
        )}
        {me && (
          <div className="nav-user">
            <UserAvatar user={me.user} size={36} />
            <p>
              <strong>{me.user.display_name}</strong>
              <small>
                {me.household?.name}，{ROLE[me.user.role] || me.user.role}
              </small>
            </p>
            <button type="button" className="link" onClick={logout}>
              退出登录
            </button>
          </div>
        )}
      </nav>
      <main className="main" key={at.depth + at.page}>
        {offline && (
          <div className="offline card" role="alert">
            <Icon name="offline" size={20} />
            <p>连不上服务器，看到的可能不是最新的</p>
            <button type="button" onClick={refresh}>
              重新连接
            </button>
          </div>
        )}
        <Page
          token={token}
          me={me}
          params={at.params}
          tick={tick}
          freshId={freshId}
          show={show}
          go={go}
          back={back}
          logout={logout}
          onChanged={refresh}
          onMeUpdate={setMe}
          initialTab={at.page === "family" ? "members" : at.params?.tab}
        />
      </main>
      {adding && <AddSheet token={token} meta={meta} show={show} onClose={() => setAdding(false)} onSaved={saved} />}
      {bar}
    </div>
  );
}
