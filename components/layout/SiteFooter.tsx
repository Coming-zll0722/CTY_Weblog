/* eslint-disable @next/next/no-img-element -- use the required, unmodified official badge. */
import Link from "next/link";
import type { PublicSettings } from "@/lib/api";
import { Icon } from "@/components/ui/Icon";
import { BrandMark } from "./Navigation";

function returnToTop() {
  document.querySelector<HTMLElement>(".cty-header .cty-brand")?.focus({ preventScroll: true });
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, left: 0, behavior: reduced ? "instant" : "smooth" });
}

export function SiteFooter({ settings }: { settings: PublicSettings }) {
  const github = /^https:\/\/(?:www\.)?github\.com\/[\w-]+(?:\/|$)/i.test(settings.githubUrl);
  return (
    <footer className="cty-footer">
      <div className="cty-footer-primary">
        <BrandMark />
        <span>© {new Date().getFullYear()} {settings.authorName} · {settings.siteName}</span>
        <div className="cty-footer-links">
          <Link href="/contact">联系与订阅</Link>
          <a href="/rss.xml">RSS</a>
          {github && <a href={settings.githubUrl} target="_blank" rel="noreferrer">GitHub</a>}
          <Link href="/admin" aria-label="管理员入口">管理</Link>
        </div>
        <button type="button" aria-label="返回顶部" className="cty-tool" onClick={returnToTop}>
          <Icon name="arrow" style={{ transform: "rotate(-90deg)" }} />
        </button>
      </div>
      <div className="cty-footer-filings">
        <a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer">
          鲁ICP备2026044690号
        </a>
        <a
          href="https://beian.mps.gov.cn/#/query/webSearch?code=37088102000564"
          target="_blank"
          rel="noreferrer"
        >
          <img src="/beian-gongan.png" alt="" width={16} height={16} />
          鲁公网安备37088102000564号
        </a>
      </div>
    </footer>
  );
}
