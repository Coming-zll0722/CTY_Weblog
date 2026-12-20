import Link from "next/link";
import { FrameExperimentEntry } from "@/components/home/FrameExperimentEntry";
import { ArticleArt, ProjectArt } from "@/components/home/HomeArtwork";
import { HomeHero } from "@/components/home/HomeHero";
import { Icon } from "@/components/ui/Icon";
import { currentFocus, skillGroups } from "@/data/profile";
import { formatDate, type PostListItem, type ProjectListItem, type PublicSettings } from "@/lib/api";

export function SectionHeading({ title, href, linkLabel }: {
  title: string;
  href: string;
  linkLabel: string;
}) {
  return (
    <div className="cty-section-heading">
      <h2>{title}</h2>
      <Link className="cty-feed-link" href={href}>{linkLabel} <Icon name="arrow" size={16} /></Link>
    </div>
  );
}

export function ArticleMetadata({ article }: { article: PostListItem }) {
  return (
    <div className="cty-byline">
      {article.category_slug && article.category ? (
        <Link href={`/categories/${article.category_slug}`}>{article.category}</Link>
      ) : <span>{article.category || "未分类"}</span>}
      {article.published_at && <time dateTime={article.published_at}>{formatDate(article.published_at)}</time>}
    </div>
  );
}

export function ArticleSummary({ article, first = false }: { article: PostListItem; first?: boolean }) {
  return (
    <article className="cty-story">
      <ArticleArt article={article} priority={first} />
      <div>
        <ArticleMetadata article={article} />
        <h3><Link href={`/articles/${article.slug}`}>{article.title}</Link></h3>
        {article.summary && <p>{article.summary}</p>}
      </div>
    </article>
  );
}

// Reviewed case types in docs/CONTENT_REVIEW.md. The public API has a
// lifecycle status, but no separate field for the nature of a case.
const caseKinds = new Map([
  ["protocol-test-platform", "脱敏方法案例"],
  ["cty-log-technical-archive", "个人项目"],
  ["configurable-protocol-frame-tool", "模拟原型"],
  ["fpga-timing-verification-lab", "学习项目"],
]);

export function ProjectSummary({ project, lead = false }: { project: ProjectListItem; lead?: boolean }) {
  const description = project.summary || project.problem_excerpt || project.decision_excerpt;
  const kind = caseKinds.get(project.slug) || project.status;
  const tags = project.tags?.slice(0, 3).join(" · ");
  return (
    <article className={lead ? "cty-case cty-case-lead" : "cty-case"}>
      <ProjectArt project={project} lead={lead} />
      <div>
        <h3>
          <Link href={`/projects/${project.slug}`}>
            {project.title}<Icon name="arrow" size={17} />
          </Link>
        </h3>
        {description && (lead || !tags) && <p>{description}</p>}
        {(kind || tags) && <small>{kind}{kind && tags && " · "}{tags}</small>}
      </div>
    </article>
  );
}

// A topic can point to a public case beyond the three selected projects.
// Never link directly to an example missing from the public collection.
const topics = [
  {
    capability: "02", icon: "branch", title: "嵌入式通信验证",
    text: "用 TCP 模拟字节流复现拆包与合包，检查接收端能否保留半帧。",
    project: "protocol-test-platform",
  },
  {
    capability: "01", icon: "code", title: "测试自动化与工具开发",
    text: "把帧解析、字段校验和离线回放拆开，让同一组输入能反复验证。",
    project: "configurable-protocol-frame-tool",
  },
  {
    capability: "05", icon: "chip", title: "数字电路与 FPGA 学习",
    text: "用小型 Verilog 实验练习仿真，对照时序报告理解时钟约束。",
    project: "fpga-timing-verification-lab",
  },
] as const;

function Directions({ projects }: { projects: ProjectListItem[] }) {
  return (
    <section className="cty-directions" aria-label="技术方向">
      <SectionHeading title="技术方向" href="/stack" linkLabel="能力地图" />
      <ul>
        {topics.map((topic) => {
          const project = projects.find((item) => item.slug === topic.project);
          const group = skillGroups.find((item) => item.no === topic.capability);
          return (
            <li key={topic.capability}>
              <Icon name={topic.icon} size={24} />
              <h3>{topic.title}</h3>
              <p>{topic.text}</p>
              <Link
                className="cty-feed-link"
                href={project ? `/projects/${project.slug}` : `/stack#capability-${topic.capability}`}
              >
                {project?.title || group?.title || "能力地图"} <Icon name="arrow" size={16} />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Now() {
  return (
    <section className="cty-now" aria-label="最近在做">
      <div>
        <h2>近况</h2>
        <ul>
          {currentFocus.slice(0, 3).map(({ no, title, description }) => (
            <li key={no}><strong>{title}</strong>{description}</li>
          ))}
        </ul>
        <Link className="cty-feed-link" href="/timeline">成长时间轴 <Icon name="arrow" size={16} /></Link>
        <Link className="cty-feed-link" href="/about">关于我 <Icon name="arrow" size={16} /></Link>
      </div>
    </section>
  );
}

function FeedStatus({ unavailable, type }: { unavailable: boolean; type: "文章" | "项目" }) {
  return (
    <p className="cty-feed-state">
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- A retry must reload the same URL and repeat SSR. */}
      {unavailable ? <>{type}暂时无法加载。<a href="/">重试</a></> :
        type === "文章" ? "文章正在整理，发布后会在这里显示。" : "项目正在整理，公开案例发布后会出现在这里。"}
    </p>
  );
}

export function MinimalHome({ articles, projects, settings }: {
  articles: PostListItem[] | null;
  projects: ProjectListItem[] | null;
  settings: PublicSettings;
}) {
  const [first, ...rest] = articles?.slice(0, 4) ?? [];
  // The public API orders featured first, then sort_order, then creation date.
  const selected = projects?.slice(0, 3) ?? [];
  return (
    <div className="cty-home">
      <HomeHero settings={settings} />
      <div className="cty-wrap cty-feed">
        <div className="cty-balance">
          <section aria-label="近期文章">
            <SectionHeading title="近期文章" href="/articles" linkLabel="全部文章" />
            {first ? <ArticleSummary article={first} first /> :
              <FeedStatus unavailable={!articles} type="文章" />}
          </section>
          <section aria-label="代表项目" className="cty-projects">
            <SectionHeading title="代表项目" href="/projects" linkLabel="全部项目" />
            {selected.map((project, index) => (
              <ProjectSummary key={project.id} project={project} lead={index === 0} />
            ))}
            {!selected.length && <FeedStatus unavailable={!projects} type="项目" />}
            <FrameExperimentEntry projectSlug={projects?.find((item) => item.slug === "protocol-test-platform")?.slug} />
          </section>
          {rest.length > 0 && (
            <section className="cty-continued" aria-label="更多近期文章">
              <h2>继续阅读</h2>
              {rest.map((article) => <ArticleSummary article={article} key={article.id} />)}
            </section>
          )}
        </div>
        <Directions projects={projects ?? []} />
        <Now />
      </div>
    </div>
  );
}
