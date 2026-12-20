import { ApiError, publicApiBase } from "@/lib/api";

export type User = {
  id: string;
  email: string;
  display_name: string;
  role: string;
};

export type Taxonomy = {
  id: string;
  name: string;
  slug: string;
  description?: string;
};

export type TimelineItem = {
  id: string;
  event_date: string;
  title: string;
  description: string;
  event_type: string;
  is_public: boolean;
  sort_order: number;
};

export type SiteLink = {
  id: string;
  name: string;
  url: string;
  description: string | null;
  status: string;
  sort_order: number;
};

export type AdminMedia = {
  id: string;
  storage_key: string;
  original_name: string;
  alt_text: string | null;
};

type AdminApiEnvelope<T> = {
  data: T;
  meta?: { total: number };
  error?: { code?: string; message?: string };
};

export const emptyPost = {
  title: "",
  slug: "",
  summary: "",
  content_md: "",
  confidentiality_checked: false,
  cover_media_id: "",
  category_id: "",
  tag_ids: "",
  seo_title: "",
  seo_description: "",
  status: "draft",
};

export const emptyProject = {
  title: "",
  slug: "",
  summary: "",
  content_md: "",
  background_md: "",
  problem_md: "",
  role_md: "",
  architecture_md: "",
  features_md: "",
  challenges_md: "",
  solutions_md: "",
  outcomes_md: "",
  next_steps_md: "",
  status: "active",
  confidentiality_note: "",
  is_public: false,
  confidentiality_checked: false,
  featured: false,
  sort_order: 0,
  started_at: "",
  ended_at: "",
  repo_url: "",
  demo_url: "",
  cover_media_id: "",
  screenshot_media_ids: "",
  related_post_ids: "",
  tag_ids: "",
};

export function parseIds(value: string): string[] {
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}

export function csrfFromCookie(): string {
  const match = document.cookie.match(/(?:^|;\s*)engineering_notes_csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : "";
}

async function adminResponse<T>(
  path: string,
  options: RequestInit = {},
  csrfToken = "",
): Promise<AdminApiEnvelope<T>> {
  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (csrfToken) headers.set("X-CSRF-Token", csrfToken);
  const response = await fetch(`${publicApiBase}${path}`, {
    ...options,
    credentials: "include",
    headers,
  }).catch(() => {
    throw new Error("无法连接内容服务，请检查网络后重试。");
  });
  if (response.status === 204) return { data: undefined as T };
  const body = await response.json().catch(() => null) as AdminApiEnvelope<T> | null;
  if (!response.ok) {
    if (body?.error?.code === "VERSION_CONFLICT") {
      throw new Error("其他编辑已更新此内容。请先复制本地修改，再刷新页面并重新选择该条目。刷新会丢弃未保存的修改。");
    }
    throw new ApiError(
      response.status, body?.error?.code ?? "ADMIN_ERROR",
      body?.error?.message ?? "请求失败，请稍后重试。",
    );
  }
  if (!body || !("data" in body)) throw new Error("服务返回了无效响应。");
  return body;
}

export async function adminRequest<T>(path: string, options: RequestInit = {}, csrfToken = "") {
  return (await adminResponse<T>(path, options, csrfToken)).data;
}

export async function adminPage<T>(collection: "posts" | "projects", page: number, includeDeleted = true) {
  const pageSize = includeDeleted ? 20 : 100;
  const { data, meta } = await adminResponse<T[]>(
    `/admin/${collection}?page=${page}&page_size=${pageSize}&include_deleted=${includeDeleted}`,
  );
  if (!Array.isArray(data)) throw new Error("列表格式无效，请重新加载。");
  return { items: data, pages: Math.max(1, Math.ceil((meta?.total ?? data.length) / pageSize)) };
}
