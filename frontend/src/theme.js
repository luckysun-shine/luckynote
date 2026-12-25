import { useEffect, useState } from "react";

const KEY = "ln_theme";
const system = matchMedia("(prefers-color-scheme: dark)");

function paint(mode) {
  const dark = mode === "dark" || (mode === "auto" && system.matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.querySelector('meta[name="theme-color"]').content = dark ? "#123029" : "#d9f2ec";
}

/** 外观：跟随系统 / 浅色 / 深色，记在本机 */
export function useTheme() {
  const [mode, setMode] = useState(() => localStorage.getItem(KEY) || "auto");
  useEffect(() => {
    localStorage.setItem(KEY, mode);
    paint(mode);
    const onChange = () => paint(mode);
    system.addEventListener("change", onChange);
    return () => system.removeEventListener("change", onChange);
  }, [mode]);
  return [mode, setMode];
}
