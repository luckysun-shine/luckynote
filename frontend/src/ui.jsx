import { useEffect, useRef, useState } from "react";
import { ICONS } from "./icons.js";
import { categoryStyle, useBodyScrollLock, whole } from "./lib.js";

export function Icon({ name, size = 22 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 256 256"
      fill="currentColor"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: ICONS[name] || ICONS.ellipsis }}
    />
  );
}

export const hueVars = (hue) => ({ "--h": `var(--${hue})`, "--hb": `var(--${hue}-bg)` });

export function CatIcon({ name, size = 22 }) {
  const { icon, hue } = categoryStyle(name);
  return (
    <span className="tx-icon" style={hueVars(hue)}>
      <Icon name={icon} size={size} />
    </span>
  );
}

/** 头像底色由家人自选，深色底配白字，浅色底配深字 */
function inkOn(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.18 ? "#17211e" : "#ffffff";
}

export function UserAvatar({ user, size = 40 }) {
  const name = user?.display_name || user?.username || "?";
  if (user?.avatar_url) {
    return <img className="face" src={user.avatar_url} alt="" style={{ width: size, height: size }} />;
  }
  const color = user?.avatar_color || "#81B29A";
  return (
    <span
      className="face"
      aria-hidden="true"
      style={{ background: color, color: inkOn(color), width: size, height: size, fontSize: size * 0.4 }}
    >
      {name.slice(-1)}
    </span>
  );
}

export const LEDGER_ICONS = [
  "notebook",
  "house",
  "user",
  "briefcase",
  "sparkles",
  "utensils",
  "train-front",
  "gift",
  "wallet",
  "book",
  "coffee",
  "package",
];
const LEDGER_EMOJI = {
  "🏠": "house",
  "🏡": "house",
  "👤": "user",
  "💼": "briefcase",
  "🎨": "briefcase",
  "🍜": "utensils",
  "🚗": "train-front",
  "🎁": "gift",
  "💰": "wallet",
  "📚": "book",
  "🐾": "sparkles",
  "🌿": "sparkles",
};
export const resolveLedgerIcon = (icon = "") =>
  LEDGER_ICONS.includes(icon) ? icon : LEDGER_EMOJI[icon] || "notebook";
const LEDGER_HUE = { personal: "violet", family: "mint", business: "blue" };

export function LedgerThumb({ ledger, size = 42 }) {
  if (ledger?.cover_url) {
    return <img className="ledger-thumb" src={ledger.cover_url} alt="" style={{ width: size, height: size }} />;
  }
  return (
    <span
      className="tx-icon"
      aria-hidden="true"
      style={{ ...hueVars(LEDGER_HUE[ledger?.type] || "mint"), width: size, height: size, borderRadius: size * 0.33 }}
    >
      <Icon name={resolveLedgerIcon(ledger?.icon)} size={Math.round(size * 0.52)} />
    </span>
  );
}

/** 分段选择。选中项是黑底，和加号按钮一致 */
export function Switch({ value, options, onChange, label, wide = false }) {
  return (
    <div className={`switch ${wide ? "wide" : ""}`} role="group" aria-label={label}>
      {options.map(([id, text]) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>
          {text}
        </button>
      ))}
    </div>
  );
}

export function Chip({ on, onClick, children, ...rest }) {
  return (
    <button type="button" className={`chip ${on ? "on" : ""}`} aria-pressed={!!on} onClick={onClick} {...rest}>
      {children}
    </button>
  );
}

export function Stepper({ label, prev, next, onPrev, onNext, nextDisabled = false }) {
  return (
    <div className="stepper">
      <button type="button" aria-label={prev} onClick={onPrev}>
        <Icon name="chevron-left" size={16} />
      </button>
      <strong className="num" aria-live="polite">
        {label}
      </strong>
      <button type="button" aria-label={next} onClick={onNext} disabled={nextDisabled}>
        <Icon name="chevron-right" size={16} />
      </button>
    </div>
  );
}

/** 内层页的返回标题 */
export function SubPageHead({ title, sub, onBack, right }) {
  return (
    <header className="sub-head">
      <div className="sub-head-row">
        <button type="button" className="back" onClick={onBack} aria-label="返回">
          <Icon name="chevron-left" size={20} />
        </button>
        <h1>{title}</h1>
        {right}
      </div>
      {sub ? <p>{sub}</p> : null}
    </header>
  );
}

export const CardHead = ({ title, children }) => (
  <div className="card-head">
    <h2>{title}</h2>
    {children}
  </div>
);

export function Facts({ items }) {
  return (
    <dl className={`facts n${items.length}`}>
      {items.map(({ label, value, hue, bad }) => (
        <div key={label} style={{ background: `var(--${hue}-bg)` }}>
          <dt>{label}</dt>
          <dd className={`num ${bad ? "alert" : ""} ${value.length > 11 ? "long" : ""}`}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const SLICES = 5;
/** 环形图：前五类各一段，其余合成灰色一段。选中的分类保持原色，其他变淡 */
export function Ring({ cats, total, label, active, onPick }) {
  const parts = cats.slice(0, SLICES).map((c) => ({ ...c, hue: `${categoryStyle(c.name).hue}-soft` }));
  const rest = cats.slice(SLICES).reduce((s, c) => s + c.value, 0);
  if (rest > 0) parts.push({ name: null, value: rest, hue: "rest" });
  const gap = parts.length > 1 ? 1.2 : 0;
  const picked = cats.find((c) => c.name === active);
  let at = 0;
  return (
    <div className="ring">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        {parts.map((p) => {
          const pct = (p.value / total) * 100;
          const from = at;
          at += pct;
          return (
            <circle
              key={p.name || "rest"}
              cx="60"
              cy="60"
              r="52"
              pathLength="100"
              strokeDasharray={`${Math.max(0.4, pct - gap)} 100`}
              strokeDashoffset={-from - gap / 2}
              className={onPick && p.name ? "tap" : ""}
              style={{ stroke: `var(--${p.hue})`, opacity: picked && picked.name !== p.name ? 0.28 : 1 }}
              onClick={onPick && p.name ? () => onPick(p.name) : undefined}
            />
          );
        })}
      </svg>
      <div>
        <span>{picked ? `${picked.name} ${((picked.value / total) * 100).toFixed(1)}%` : label}</span>
        <b className="num">¥{whole(picked ? picked.value : total)}</b>
      </div>
    </div>
  );
}

/**
 * 折线图。series: [{ values, color, fill, thin }]，values 可以比 n 短（本月还没过完）。
 * 按住或移动时回报最近的下标，读数由外面的图例显示。
 */
export function LineChart({ n, series, ticks, marks = [], guide, label, hover, onHover, reach = n }) {
  const box = useRef(null);
  const [size, setSize] = useState({ w: 320, h: 180 });
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);
  const { w, h } = size;
  const bottom = h - 24;
  const max = Math.max(1, guide?.value || 0, ...series.flatMap((s) => s.values)) * 1.08;
  const x = (i) => (n > 1 ? (i / (n - 1)) * (w - 16) + 8 : w / 2);
  const y = (v) => bottom - (v / max) * (bottom - 18);
  const path = (vs) => vs.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join("");
  const anchor = (i) => (x(i) < 28 ? "start" : x(i) > w - 28 ? "end" : "middle");

  function track(e) {
    const r = box.current.getBoundingClientRect();
    const i = Math.round(((e.clientX - r.left - 8) / (r.width - 16)) * (n - 1));
    onHover?.(Math.max(0, Math.min(reach - 1, i)));
  }

  return (
    <div
      className="chart"
      ref={box}
      onPointerMove={track}
      onPointerDown={track}
      onPointerLeave={() => onHover?.(null)}
      onPointerCancel={() => onHover?.(null)}
    >
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label}>
        <line x1="0" x2={w} y1={bottom} y2={bottom} style={{ stroke: "var(--line)" }} />
        {guide && (
          <>
            <line x1="0" x2={w} y1={y(guide.value)} y2={y(guide.value)} style={{ stroke: "var(--orange-soft)" }} strokeWidth="1.5" />
            <text x="0" y={y(guide.value) + 16}>
              {guide.text}
            </text>
          </>
        )}
        {series.map((s) => (
          <g key={s.color}>
            {s.fill && s.values.length > 1 && (
              <path
                d={`${path(s.values)}L${x(s.values.length - 1)} ${bottom}L${x(0)} ${bottom}Z`}
                style={{ fill: s.color }}
                opacity="0.1"
              />
            )}
            <path
              d={path(s.values)}
              fill="none"
              style={{ stroke: s.color }}
              strokeWidth={s.thin ? 2 : 2.5}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </g>
        ))}
        {hover != null && (
          <line x1={x(hover)} x2={x(hover)} y1="10" y2={bottom} style={{ stroke: "var(--ink)" }} opacity="0.4" />
        )}
        {series.map((s) => {
          const i = hover ?? (s.thin ? -1 : s.values.length - 1);
          return s.values[i] == null ? null : (
            <circle key={s.color} cx={x(i)} cy={y(s.values[i])} r={s.thin ? 4 : 5} strokeWidth="2" style={{ fill: s.color, stroke: "var(--card)" }} />
          );
        })}
        {hover == null &&
          marks.map((m) => (
            <text key={m.i} x={x(m.i)} y={y(m.value) - 12} textAnchor={anchor(m.i)}>
              {m.text}
            </text>
          ))}
        {ticks.map(([i, t]) => (
          <text key={i} x={x(i)} y={h - 4} textAnchor={anchor(i)}>
            {t}
          </text>
        ))}
      </svg>
    </div>
  );
}

/** 点遮罩或按 Esc 关闭的弹窗 */
export function Modal({ onClose, onSubmit, title, children }) {
  useBodyScrollLock();
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="layer" onClick={onClose}>
      <form className="sheet" role="dialog" aria-modal="true" aria-label={title} onSubmit={onSubmit} onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        {children}
      </form>
    </div>
  );
}
