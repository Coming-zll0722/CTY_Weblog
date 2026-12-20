"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PublicSettings } from "@/lib/api";
import type { LayoutMode } from "@/components/layout/LayoutChoice";
import {
  MobileNavigation, DisplaySettings, TopNavigation, type Panel, type ThemeMode,
} from "@/components/layout/Navigation";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { ActionDialog } from "@/components/ui/ActionDialog";

function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Keep the page fully usable in a storage-restricted browser.
  }
}

function applyTheme(mode: ThemeMode) {
  const root = document.documentElement;
  const dark = mode === "dark" || (mode === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  root.dataset.theme = dark ? "dark" : "light";
  root.style.colorScheme = root.dataset.theme;
}

function useAppearance() {
  // The bootstrap script has already resolved both preferences before first paint.
  // The mode only affects React markup when a visitor opens the settings dialog.
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const mode = typeof document !== "undefined" && document.documentElement.dataset.mode;
    return mode === "dark" || mode === "light" ? mode : "auto";
  });
  const transition = useRef<ViewTransition | null>(null);
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const updateSystem = () => {
      if (document.documentElement.dataset.mode === "auto") applyTheme("auto");
    };
    updateSystem();
    media.addEventListener("change", updateSystem);
    return () => media.removeEventListener("change", updateSystem);
  }, []);

  function changeTheme(mode: ThemeMode) {
    const root = document.documentElement;
    if (root.dataset.mode === mode) return;
    setTheme(mode);
    root.dataset.mode = mode;
    save("theme", mode);
    transition.current?.skipTransition();
    if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      transition.current = document.startViewTransition(() => {
        // A skipped transition still invokes its callback. Ignore an outdated selection.
        if (root.dataset.mode === mode) applyTheme(mode);
      });
    } else {
      applyTheme(mode);
    }
  }
  return { theme, changeTheme };
}

function useDesktopRecovery(layout: LayoutMode) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (layout !== "desktop") return;
    const viewport = window.visualViewport;
    const button = ref.current;
    if (!viewport || !button) return;
    const position = () => {
      button.style.top = `${Math.max(12, viewport.offsetTop + viewport.height - button.offsetHeight - 12)}px`;
      button.style.left = `${viewport.offsetLeft + 12}px`;
      button.style.maxWidth = `${Math.max(0, viewport.width - 24)}px`;
    };
    position();
    viewport.addEventListener("resize", position);
    viewport.addEventListener("scroll", position);
    window.addEventListener("resize", position);
    return () => {
      viewport.removeEventListener("resize", position);
      viewport.removeEventListener("scroll", position);
      window.removeEventListener("resize", position);
    };
  }, [layout]);
  return ref;
}

export function SiteFrame({ children, settings }: { children: React.ReactNode; settings: PublicSettings }) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const [layout, setLayout] = useState<LayoutMode>(() =>
    typeof document !== "undefined" && document.documentElement.dataset.layout === "desktop" ? "desktop" : "auto",
  );
  const { theme, changeTheme } = useAppearance();
  const menuButton = useRef<HTMLButtonElement>(null);
  const settingsButton = useRef<HTMLButtonElement>(null);
  const recovery = useDesktopRecovery(layout);
  const dismiss = useCallback(() => setPanel(null), []);
  const menu = panel === "navigation";

  useEffect(() => {
    if (!panel) return;
    const trigger = menu ? menuButton.current : settingsButton.current;
    const fallback = settingsButton.current;
    const observer = menu && trigger && typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(() => {
        if (getComputedStyle(trigger).display === "none") dismiss();
      })
      : null;
    if (trigger) observer?.observe(trigger);
    return () => {
      observer?.disconnect();
      const target = trigger && getComputedStyle(trigger).display !== "none" ? trigger : fallback;
      target?.focus({ preventScroll: true });
    };
  }, [panel, menu, dismiss]);

  function changeLayout(next: LayoutMode) {
    setLayout(next);
    document.documentElement.dataset.layout = next;
    save("site-layout", next);
    dismiss();
    window.scrollTo({ left: 0, behavior: "instant" });
    if (next === "auto" && !panel) settingsButton.current?.focus({ preventScroll: true });
  }

  return (
    <>
      <TopNavigation panel={panel} open={setPanel} menuButton={menuButton} settingsButton={settingsButton} />
      <div className="site-layout">
        <div className="personal-site">
          <div className="personal-body">
            <div className="personal-main">
              <main id="main-content" tabIndex={-1}>{children}</main>
            </div>
          </div>
        </div>
        <SiteFooter settings={settings} />
      </div>
      <button className="cty-recovery" type="button" ref={recovery} onClick={() => changeLayout("auto")}>
        恢复自动布局
      </button>
      {panel && (
        <ActionDialog
          id={menu ? "mobile-navigation" : "display-settings"}
          title={menu ? "导航菜单" : "显示设置"}
          closeLabel={menu ? "关闭导航" : "关闭显示设置"}
          onDismiss={dismiss}
        >
          {menu ? <MobileNavigation onNavigate={dismiss} /> : (
            <DisplaySettings layout={layout} onLayoutChange={changeLayout} theme={theme} onThemeChange={changeTheme} />
          )}
        </ActionDialog>
      )}
    </>
  );
}
