"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, type RefObject } from "react";
import { homeProfile, navigation } from "@/data/home";
import { Icon } from "@/components/ui/Icon";
import { SearchEntry } from "@/components/QuickSearch";
import { LayoutChoice, type LayoutMode } from "./LayoutChoice";

export type ThemeMode = "auto" | "light" | "dark";
export type Panel = "navigation" | "settings";

export function BrandMark() {
  return (
    <Link href="/" className="cty-brand" aria-label={`${homeProfile.brand}首页 ${homeProfile.domain.toLowerCase()}`}>
      <svg aria-hidden="true" width="41" height="32" viewBox="0 0 44 32" fill="currentColor">
        <path d="M1 27 17 6l7 9 4-5 15 17h-7L28 18l-7 9h-7l6.6-8.2-3.6-4.6L7.4 27Z" />
        <circle cx="31" cy="5.3" r="4.4" fill="var(--sun)" />
      </svg>
      <span>{homeProfile.domain.toLowerCase()}</span>
    </Link>
  );
}

function NavigationLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const section = /^\/(categories|tags)(\/|$)/.test(pathname) ? "/articles" : pathname;
  return navigation.map(({ href, label }) => {
    const active = section === href || section.startsWith(`${href}/`);
    return (
      <Link key={href} href={href} aria-current={active ? "page" : undefined} onClick={onNavigate}>
        {label}
      </Link>
    );
  });
}

// Keep geometry and opacity on the header only. Neither animation needs React state.
function useHeaderSurface() {
  const header = useRef<HTMLElement>(null);
  const pathname = usePathname();
  useLayoutEffect(() => {
    const bar = header.current!;
    if (pathname !== "/") return;
    let frame = 0;
    let previous = -1;
    function paint() {
      frame = 0;
      const t = Math.max(0, Math.min(window.scrollY / (window.innerWidth < 700 ? 92 : 144), 1));
      if (t === previous) return;
      previous = t;
      bar.style.setProperty("--scroll-lift", String(t * t * (3 - 2 * t)));
      bar.style.setProperty("--scroll-veil", String(1 - (1 - t) ** 3));
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(paint);
    }
    paint();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("pageshow", schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("pageshow", schedule);
      bar.style.removeProperty("--scroll-lift");
      bar.style.removeProperty("--scroll-veil");
    };
  }, [pathname]);
  return header;
}

export function TopNavigation({
  panel, open, menuButton, settingsButton,
}: {
  panel: Panel | null;
  open: (panel: Panel) => void;
  menuButton: RefObject<HTMLButtonElement | null>;
  settingsButton: RefObject<HTMLButtonElement | null>;
}) {
  const header = useHeaderSurface();
  return (
    <header ref={header} className="cty-header">
      <div className="cty-bar">
        <BrandMark />
        <nav aria-label="顶部导航"><NavigationLinks /></nav>
        <div className="cty-tools">
          <SearchEntry />
          <button
            type="button"
            className="cty-tool"
            ref={settingsButton}
            onClick={() => open("settings")}
            aria-label="显示设置"
            title="显示设置"
            aria-haspopup="dialog"
            aria-expanded={panel === "settings"}
            aria-controls={panel === "settings" ? "display-settings" : undefined}
          >
            <Icon name="settings" size={21} />
          </button>
          <button
            type="button"
            ref={menuButton}
            className="cty-tool cty-menu-trigger"
            onClick={() => open("navigation")}
            aria-label="打开导航菜单"
            aria-expanded={panel === "navigation"}
            aria-haspopup="dialog"
            aria-controls={panel === "navigation" ? "mobile-navigation" : undefined}
          >
            <Icon name="menu" size={22} />
          </button>
        </div>
      </div>
    </header>
  );
}

export function MobileNavigation({ onNavigate }: { onNavigate: () => void }) {
  return (
    <nav aria-label="移动导航">
      <NavigationLinks onNavigate={onNavigate} />
      <Link href="/contact" onClick={onNavigate}>联系</Link>
    </nav>
  );
}

export function DisplaySettings({
  layout, onLayoutChange, theme, onThemeChange,
}: {
  layout: LayoutMode;
  onLayoutChange: (mode: LayoutMode) => void;
  theme: ThemeMode;
  onThemeChange: (mode: ThemeMode) => void;
}) {
  return (
    <>
      <h3>外观颜色</h3>
      <div className="cty-options" role="group" aria-label="外观颜色">
        {(["auto", "light", "dark"] as const).map((mode) => (
          <button key={mode} type="button" aria-pressed={theme === mode} onClick={() => onThemeChange(mode)}>
            {mode === "auto" ? (
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <rect x="3" y="4" width="18" height="13" rx="2" />
                <path d="M12 17v3m-4 0h8" />
              </svg>
            ) : <Icon name={mode === "light" ? "sun" : "moon"} size={18} />}
            {mode === "auto" ? "跟随系统" : mode === "light" ? "浅色" : "深色"}
          </button>
        ))}
      </div>
      <LayoutChoice mode={layout} onChange={onLayoutChange} />
    </>
  );
}
