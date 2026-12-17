"use client";

import { Moon, Sun } from "@phosphor-icons/react";
import { useEffect, useState } from "react";

type Mode = "light" | "dark";

function effectiveMode(): Mode {
  const set = document.documentElement.dataset.theme;
  if (set === "light" || set === "dark") return set;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export default function ThemeToggle() {
  const [mode, setMode] = useState<Mode | null>(null);

  useEffect(() => {
    setMode(effectiveMode());
  }, []);

  function toggle() {
    const next: Mode = (mode ?? effectiveMode()) === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    setMode(next);
    try {
      window.localStorage.setItem("rebill.theme", next);
    } catch {
      // The choice still applies for this visit.
    }
  }

  const label = mode === "dark" ? "Switch to light theme" : "Switch to dark theme";

  return (
    <button type="button" className="icon-btn" onClick={toggle} aria-label={label} title={label}>
      {mode === "dark" ? <Sun size={22} aria-hidden="true" /> : <Moon size={22} aria-hidden="true" />}
    </button>
  );
}
