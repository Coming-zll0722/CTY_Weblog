import { Icon, type IconName } from "@/components/ui/Icon";
import { Thumbnail } from "@/components/home/Thumbnail";
import { publicApiBase, type MediaAsset, type PostListItem, type ProjectListItem } from "@/lib/api";

function mediaVariant(cover?: MediaAsset | null) {
  const key = cover?.storage_key;
  return key ? `${publicApiBase}/media/${encodeURIComponent(key)}?width=480&format=webp` : undefined;
}

// Editorial fallbacks follow the topic, never the item's list position.
function articleArt(article: PostListItem) {
  const topic = `${article.title} ${article.category} ${article.tags?.join(" ") ?? ""}`;
  if (/TCP|UDP|以太网|网络通信|通信协议/i.test(topic)) return "/home/network-sm.webp";
  if (/FPGA|Verilog|芯片|数字电路/i.test(topic)) return "/home/chip.webp";
  if (/航空|飞行/i.test(topic)) return "/home/flight.webp";
  if (/笔记|Markdown|写作/i.test(topic)) return "/home/notebook.webp";
}

export function ArticleArt({ article, priority }: { article: PostListItem; priority: boolean }) {
  const src = mediaVariant(article.cover) || articleArt(article);
  return (
    <span className="cty-thumb" aria-hidden="true">
      {article.slug === "fastapi-react-data-boundaries" ? <Layers /> :
        article.slug === "compose-release-backup-rollback" ? <Containers /> :
        <Icon name="article" size={32} />}
      {src && <Thumbnail src={src} priority={priority} />}
    </span>
  );
}

const symbols = new Map<string, IconName>([
  ["cty-log-technical-archive", "article"],
  ["fpga-timing-verification-lab", "chip"],
  ["configurable-protocol-frame-tool", "code"],
  ["protocol-test-platform", "branch"],
]);

export function ProjectArt({ project, lead }: { project: ProjectListItem; lead: boolean }) {
  const cover = mediaVariant(project.cover);
  const protocol = project.slug === "protocol-test-platform";
  return (
    <span className="cty-case-art" aria-hidden="true">
      {lead && protocol ? <Cable /> : <Icon name={symbols.get(project.slug) ?? "project"} size={lead ? 56 : 24} />}
      {lead && cover && <Thumbnail src={cover} />}
    </span>
  );
}

function Layers() {
  return (
    <svg className="cty-illustration cty-layers" viewBox="0 0 160 114" fill="none">
      <g stroke="#a5d4ef" strokeWidth="1.5" strokeLinejoin="round">
        {[2, 1, 0].map((index) => (
          <g key={index} transform={`translate(0 ${index * 19})`}>
            <path d="M29 33v6l51 24 51-24v-6" fill="#22496d" />
            <path d="M29 33 80 9l51 24-51 24Z" fill={index === 1 ? "#c45521" : "#396890"} />
          </g>
        ))}
      </g>
      <path d="m72 28-10 5 10 5m16-10 10 5-10 5m-11 2 7-14" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

function Containers() {
  return (
    <svg className="cty-illustration" viewBox="0 0 160 114" fill="none">
      <g stroke="#234762" strokeWidth="1.5" strokeLinejoin="round">
        {[[24, 55], [80, 55], [52, 25]].map(([x, y], index) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <path d="M0 8 14 0h42v23l-14 8H0Z" fill={index === 2 ? "#ff9758" : "#afccdb"} />
            <path d="M0 8h42l14-8v23l-14 8V8" fill="#456580" />
            <path d="M7 12v15m7-15v15m7-15v15m7-15v15m7-15v15" opacity=".6" />
          </g>
        ))}
      </g>
    </svg>
  );
}
// Axonometric connector. Contacts, two layers of insulation and the outgoing cable
// identify the network project. The drawing has no wiring/pinout semantics.
function Cable() {
  return <svg className="cty-cable" aria-hidden="true" viewBox="0 0 250 154" fill="none">
    <defs>
      <linearGradient id="cty-jacket" x1="0" y1="0" x2="0.2" y2="1" gradientUnits="objectBoundingBox">
        <stop stopColor="#ef6021"/><stop offset=".38" stopColor="#ffb360"/><stop offset=".9" stopColor="#d6470f"/>
      </linearGradient>
      <linearGradient id="cty-body" x2="0.4" y2="1"><stop stopColor="#6796bd"/><stop offset="1" stopColor="#193955"/></linearGradient>
      <linearGradient id="cty-shell" x2="1" y2="1"><stop stopColor="#fff"/><stop offset="1" stopColor="#8cb6d3"/></linearGradient>
    </defs>
    <g stroke="currentColor" opacity=".21" strokeWidth=".8">
      {Array.from({length:13},(_,i)=><path key={i} d={`M${-100+i*26} 160l280-160M${-80+i*26} 0l280 160`}/>)}
    </g>
    <path d="M31 98 92 64l65 35-63 37Z" fill="#133e61" opacity=".13"/>
    <path d="M147 95C202 127 221 113 271 83" stroke="#a43f15" strokeWidth="20"/>
    <path d="M147 93C202 125 221 111 271 81" stroke="url(#cty-jacket)" strokeWidth="18"/>
    <path d="M147 89C202 121 221 107 271 77" stroke="#ffca87" strokeWidth="2.5"/>
    <g stroke="#112f4c" strokeLinejoin="round">
      <path d="m95 69 29-16 38 23v23l-25 15-42-22Z" fill="url(#cty-body)"/>
      <path d="m95 69 29-16 38 23-26 15Z" fill="#6489a6"/>
      <path d="M136 91v23l26-15V76Z" fill="#102f4c"/>
      {[0,1,2,3].map(i=><path key={i} d="m105 98 0-25 28-16" transform={`translate(${i*7} ${i*4})`} strokeWidth="3"/>)}
      <path d="M32 57 85 27l45 26v36l-53 31-45-26Z" fill="url(#cty-shell)"/>
      <path d="M77 83v37l53-31V53Z" fill="url(#cty-body)"/>
      <path d="m32 57 45 26v37L32 94Z" fill="#d7e8f1"/>
      <path d="m39 65 31 18v25L39 90Z" fill="#184367"/>
      {Array.from({length:8},(_,i)=><path key={i} d="m42 70v17l2.3 1V71Z" stroke="none" fill="#ffc074" transform={`translate(${i*3.6} ${i*2.08})`}/>)}
      <path d="M84 87l39-22v17l-39 23Z" fill="#98bdd4"/>
      <path d="m88 94 30-17" stroke="#ddf2ff" strokeWidth="3"/>
      <path d="m48 55 10-6 9 5 32-22 9 5v6L68 67Z" fill="#b6d0e0"/>
      <path d="m57 53 41-27 10 6v5L67 64l-10-6Z" fill="#8aabc6"/>
      <path d="m57 53 41-27 10 6-41 27Z" fill="#edfbff"/>
    </g>
  </svg>;
}
