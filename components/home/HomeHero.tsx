import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { homeProfile } from "@/data/home";
import { defaultPublicSettings, type PublicSettings } from "@/lib/api";

export function HomeHero({ settings }: { settings: PublicSettings }) {
  const description = settings.siteDescription.trim();
  const custom = description && description !== defaultPublicSettings.siteDescription;

  return (
    <section className="cty-hero" aria-labelledby="home-title">
      <div className="cty-wrap cty-intro">
        <h1 id="home-title">{homeProfile.brand}</h1>
        <p className="cty-verse">{homeProfile.slogan}。</p>
        <p className="cty-profile">
          {custom ? description : "做嵌入式软件测试，验证网络协议，写工具，学数电。"}
        </p>
        <div className="cty-actions">
          <Link href="/articles">阅读文章 <Icon name="arrow" size={18} /></Link>
          <Link href="/projects">探索项目 <Icon name="arrow" size={18} /></Link>
        </div>
      </div>
    </section>
  );
}
