"use client";

import { lazy, memo, Suspense, useCallback, useDeferredValue, useEffect, useRef, useState, type RefObject } from "react";
import type { Post, Project } from "@/lib/api";
import {
  type AdminMedia,
  adminPage,
  adminRequest,
  emptyPost,
  emptyProject,
  parseIds,
  type Taxonomy,
} from "@/components/admin/shared";

const MarkdownPreview = memo(lazy(() =>
  import("@/components/MarkdownContent").then((module) => ({
    default: module.MarkdownContent,
  })),
));

type ManagerProps = {
  csrf: string;
  unsavedRef: RefObject<boolean>;
};

function useEditor(unsavedRef: RefObject<boolean>, dirty: boolean) {
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const [inList, setInList] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [revision, setRevision] = useState(0);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    unsavedRef.current = dirty;
    return () => { unsavedRef.current = false; };
  }, [dirty, unsavedRef]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const run = useCallback(async (
    action: string, task: () => Promise<void>, success: string, listAction = false,
  ) => {
    setInList(listAction);
    setBusy(action);
    setError("");
    setNotice("");
    try {
      await task();
      setNotice(success);
      setLoading(true);
      setRevision((value) => value + 1);
    } catch (caught) {
      setError((caught as Error).message);
    } finally {
      setBusy("");
    }
  }, []);

  const loaded = useCallback((failure?: Error, pageCount?: number) => {
    if (pageCount !== undefined) setPages(pageCount);
    setLoading(false);
    setLoadError(failure?.message ?? "");
  }, []);

  const discard = () => !dirty || window.confirm("确定放弃尚未保存的修改？");
  const resetFeedback = () => {
    setNotice("");
    setError("");
  };
  const loadFailed = Boolean(loadError);
  const changePage = (value: number) => {
    setLoading(true);
    setLoadError("");
    setPage(value);
  };
  const listFeedback = (
    <>
      {pages > 1 || page > 1 ? (
        <nav className="admin-pagination" aria-label="管理列表分页">
          <button disabled={Boolean(busy || loading || page === 1)} onClick={() => changePage(page - 1)}>上一页</button>
          <span role="status">第 {page} 页</span>
          <button disabled={Boolean(busy || loading || page >= pages)} onClick={() => changePage(page + 1)}>下一页</button>
        </nav>
      ) : null}
      {inList && error ? <div className="admin-error" role="alert">{error}</div> : null}
      {inList ? <span role="status">{busy || notice}</span> : null}
      {loadError ? <div className="admin-error" role="alert">{loadError}</div> : null}
      {loadFailed ? (
        <button className="button secondary" disabled={loading} onClick={() => {
          setLoadError("");
          setLoading(true);
          setRevision((value) => value + 1);
        }}>重新加载列表</button>
      ) : null}
    </>
  );
  const feedback = (
    <>
      {!inList && error ? <div className="admin-error" role="alert">{error}</div> : null}
      <span role="status">{dirty || inList ? "" : notice}</span>
    </>
  );
  return { busy, inList, loading, page, revision, loadFailed, loaded, run, discard, resetFeedback, listFeedback, feedback };
}

function postValues(post: Post) {
  return {
    title: post.title,
    slug: post.slug,
    summary: post.summary,
    content_md: post.content_md,
    confidentiality_checked: post.confidentiality_checked,
    cover_media_id: post.cover_media_id ?? "",
    category_id: post.category_id ?? "",
    tag_ids: post.tag_ids.join(", "),
    seo_title: post.seo_title ?? "",
    seo_description: post.seo_description ?? "",
    status: post.status,
  };
}

export function PostManager({ csrf, unsavedRef }: ManagerProps) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [editing, setEditing] = useState<Post | null>(null);
  const [draft, setDraft] = useState(emptyPost);
  const preview = useDeferredValue(draft.content_md);
  const failedSnapshot = useRef("");
  const [lastSaved, setLastSaved] = useState(JSON.stringify(emptyPost));
  const [publishAt, setPublishAt] = useState("");
  const [categories, setCategories] = useState<Taxonomy[]>([]);
  const [tags, setTags] = useState<Taxonomy[]>([]);
  const [media, setMedia] = useState<AdminMedia[]>([]);
  const optionsLoaded = useRef(false);
  const dirty = JSON.stringify(draft) !== lastSaved;
  const {
    busy, inList, loading, page, revision, loadFailed, loaded, run, discard, resetFeedback, listFeedback, feedback,
  } = useEditor(unsavedRef, dirty);

  useEffect(() => {
    let active = true;
    const list = adminPage<Post>("posts", page);
    if (optionsLoaded.current) {
      list.then((result) => {
        if (!active) return;
        setPosts(result.items);
        loaded(undefined, result.pages);
      }).catch((caught) => { if (active) loaded(caught); });
      return () => { active = false; };
    }
    Promise.all([
      list,
      adminRequest<Taxonomy[]>("/categories"),
      adminRequest<Taxonomy[]>("/tags"),
      adminRequest<AdminMedia[]>("/admin/media"),
    ])
      .then(([data, categoryItems, tagItems, mediaItems]) => {
        if (active) {
          setPosts(data.items);
          setCategories(categoryItems);
          setTags(tagItems);
          setMedia(mediaItems);
          optionsLoaded.current = true;
          loaded(undefined, data.pages);
        }
      })
      .catch((caught) => {
        if (active) loaded(caught);
      });
    return () => {
      active = false;
    };
  }, [loaded, page, revision]);

  const reset = () => {
    setEditing(null);
    setDraft(emptyPost);
    setLastSaved(JSON.stringify(emptyPost));
    setPublishAt("");
    failedSnapshot.current = "";
  };

  const edit = (item: Post) => {
    resetFeedback();
    setEditing(item);
    setPublishAt("");
    failedSnapshot.current = "";
    const values = postValues(item);
    setDraft(values);
    setLastSaved(JSON.stringify(values));
  };

  const save = useCallback(async () => {
    if (busy) return;
    const snapshot = JSON.stringify(draft);
    await run("正在保存…", async () => {
      // Do not retry a rejected version or validation error on every render.
      failedSnapshot.current = snapshot;
      const payload = {
        ...draft,
        cover_media_id: draft.cover_media_id || null,
        category_id: draft.category_id || null,
        tag_ids: parseIds(draft.tag_ids),
        seo_title: draft.seo_title || null,
        seo_description: draft.seo_description || null,
        ...(editing ? { version: editing.version } : {}),
      };
      const saved = editing
        ? await adminRequest<Post>(
            `/admin/posts/${editing.id}`,
            { method: "PATCH", body: JSON.stringify(payload) },
            csrf,
          )
        : await adminRequest<Post>(
            "/admin/posts",
            { method: "POST", body: JSON.stringify(payload) },
            csrf,
          );
      setEditing(saved);
      const savedDraft = postValues(saved);
      setDraft((current) => current === draft ? savedDraft : current);
      setLastSaved(JSON.stringify(savedDraft));
      failedSnapshot.current = "";
    }, "文章已保存");
  }, [busy, csrf, draft, editing, run]);

  useEffect(() => {
    if (!editing || !dirty || busy || failedSnapshot.current === JSON.stringify(draft)) return;
    const timer = window.setTimeout(() => { void save(); }, 1500);
    return () => window.clearTimeout(timer);
  }, [busy, dirty, draft, editing, save]);

  const publish = async () => {
    if (!editing || busy || dirty) return;
    await run("正在提交发布…", async () => {
      const published = await adminRequest<Post>(
        `/admin/posts/${editing.id}/publish`,
        {
          method: "POST",
          body: JSON.stringify({
            version: editing.version,
            publish_at: publishAt ? new Date(publishAt).toISOString() : null,
          }),
        },
        csrf,
      );
      const values = postValues(published);
      setEditing(published);
      setDraft((current) => current === draft ? values : { ...current, status: values.status });
      setLastSaved(JSON.stringify(values));
      setPublishAt("");
    }, publishAt ? "已提交定时发布" : "文章已发布");
  };

  const remove = async (post: Post) => {
    if (!window.confirm(`将“${post.title}”移入回收站？之后可以恢复。${dirty && editing?.id === post.id ? "未保存的修改将丢失。" : ""}`)) return;
    await run("正在移入回收站…", async () => {
      await adminRequest<void>(
        `/admin/posts/${post.id}`,
        { method: "DELETE" },
        csrf,
      );
      if (editing?.id === post.id) reset();
    }, "已移入回收站，可从列表恢复", true);
  };

  const restore = async (post: Post) => {
    await run("正在恢复…", async () => {
      await adminRequest<Post>(
        `/admin/posts/${post.id}/restore`,
        { method: "POST" },
        csrf,
      );
    }, "文章已恢复", true);
  };

  return (
    <div className="admin-manager">
      <div className="admin-list">
        <div className="admin-list-head">
          <h3>文章</h3>
          <button disabled={Boolean(busy)} onClick={() => {
            if (!discard()) return;
            resetFeedback();
            reset();
          }}>
            新建
          </button>
        </div>
        {listFeedback}
        {loading ? <p role="status">正在加载列表…</p> : null}
        {!loading && !loadFailed && !posts.length ? <p>暂无文章。</p> : null}
        {posts.map((post) => (
          <div className={editing?.id === post.id ? "selected" : ""} key={post.id}>
            <button
              disabled={Boolean(busy || loading || loadFailed || post.deleted_at)}
              aria-pressed={editing?.id === post.id}
              onClick={() => { if (discard()) edit(post); }}
            >
              <b>{post.title}</b>
              <span>{post.deleted_at ? "回收站" : post.status} · v{post.version}</span>
            </button>
            {post.deleted_at ? (
              <button disabled={Boolean(busy || loading || loadFailed)} aria-label={`恢复 ${post.title}`} onClick={() => restore(post)}>恢复</button>
            ) : (
              <button disabled={Boolean(busy || loading || loadFailed)} aria-label={`删除 ${post.title}`} onClick={() => remove(post)}>删除</button>
            )}
          </div>
        ))}
      </div>
      <div className="admin-editor">
        <p className="admin-save-state" role="status">
          {(!inList && busy) || (dirty ? "有尚未保存的修改" : editing ? "全部修改已保存" : "新建草稿")}
        </p>
        <label>标题<input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} /></label>
        <label>Slug<input value={draft.slug} onChange={(event) => setDraft({ ...draft, slug: event.target.value })} /></label>
        <label>摘要<textarea rows={3} value={draft.summary} onChange={(event) => setDraft({ ...draft, summary: event.target.value })} /></label>
        <label>封面图片<select value={draft.cover_media_id} onChange={(event) => setDraft({ ...draft, cover_media_id: event.target.value })}><option value="">不使用封面</option>{media.map((item) => <option value={item.id} key={item.id}>{item.alt_text || item.original_name}</option>)}</select></label>
        <label>分类<select value={draft.category_id} onChange={(event) => setDraft({ ...draft, category_id: event.target.value })}><option value="">未分类</option>{categories.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
        <label>标签（可多选）<select multiple value={parseIds(draft.tag_ids)} onChange={(event) => setDraft({ ...draft, tag_ids: [...event.target.selectedOptions].map((option) => option.value).join(", ") })}>{tags.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
        <label>SEO 标题<input value={draft.seo_title} onChange={(event) => setDraft({ ...draft, seo_title: event.target.value })} /></label>
        <label>SEO 描述<textarea rows={2} value={draft.seo_description} onChange={(event) => setDraft({ ...draft, seo_description: event.target.value })} /></label>
        <label>状态<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value })}><option value="draft">草稿</option><option value="archived">归档</option><option value="published">已发布</option></select></label>
        <label>Markdown<textarea className="markdown-editor" rows={18} value={draft.content_md} onChange={(event) => setDraft({ ...draft, content_md: event.target.value })} /></label>
        <label className="check-row">
          <input type="checkbox" checked={draft.confidentiality_checked} onChange={(event) => setDraft({ ...draft, confidentiality_checked: event.target.checked })} />
          已完成发布前保密检查
        </label>
        <div className="admin-actions">
          <button className="button primary" onClick={save} disabled={Boolean(busy)}>{editing ? "保存修改" : "保存草稿"}</button>
          {editing ? <input aria-label="计划发布时间" type="datetime-local" value={publishAt} onChange={(event) => setPublishAt(event.target.value)} /> : null}
          {editing ? <button className="button secondary" onClick={publish} disabled={Boolean(busy || dirty)} title={dirty ? "请先保存修改" : undefined}>发布</button> : null}
          {dirty ? (
            <button className="button secondary" disabled={Boolean(busy)} onClick={() => {
              if (!discard()) return;
              resetFeedback();
              if (editing) edit(editing);
              else reset();
            }}>取消修改</button>
          ) : null}
        </div>
        {feedback}
        <div className="admin-preview" aria-busy={preview !== draft.content_md}>
          <h3>实时预览</h3>
          <div className="prose">
            <Suspense fallback={<p>正在生成预览…</p>}>
              <MarkdownPreview source={preview || "开始编写 Markdown…"} />
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  );
}

function projectValues(project: Project) {
  return {
    title: project.title,
    slug: project.slug,
    summary: project.summary,
    content_md: project.content_md,
    background_md: project.background_md,
    problem_md: project.problem_md,
    role_md: project.role_md,
    architecture_md: project.architecture_md,
    features_md: project.features_md,
    challenges_md: project.challenges_md,
    solutions_md: project.solutions_md,
    outcomes_md: project.outcomes_md,
    next_steps_md: project.next_steps_md,
    confidentiality_note: project.confidentiality_note,
    status: project.status,
    is_public: project.is_public,
    confidentiality_checked: project.confidentiality_checked,
    featured: project.featured,
    sort_order: project.sort_order,
    started_at: project.started_at ?? "",
    ended_at: project.ended_at ?? "",
    repo_url: project.repo_url ?? "",
    demo_url: project.demo_url ?? "",
    cover_media_id: project.cover_media_id ?? "",
    screenshot_media_ids: project.screenshot_media_ids.join(", "),
    related_post_ids: project.related_post_ids.join(", "),
    tag_ids: project.tag_ids.join(", "),
  };
}

export function ProjectManager({ csrf, unsavedRef }: ManagerProps) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [editing, setEditing] = useState<Project | null>(null);
  const [draft, setDraft] = useState(emptyProject);
  const [tags, setTags] = useState<Taxonomy[]>([]);
  const [media, setMedia] = useState<AdminMedia[]>([]);
  const optionsLoaded = useRef(false);
  const [posts, setPosts] = useState<Pick<Post, "id" | "title">[]>([]);
  const [nextOptions, setNextOptions] = useState<number | null>(null);
  const [fetchingOptions, setFetchingOptions] = useState(false);
  const [optionError, setOptionError] = useState("");
  const [lastSaved, setLastSaved] = useState(JSON.stringify(emptyProject));
  const dirty = JSON.stringify(draft) !== lastSaved;
  const {
    busy, inList, loading, page, revision, loadFailed, loaded, run, discard, resetFeedback, listFeedback, feedback,
  } = useEditor(unsavedRef, dirty);

  useEffect(() => {
    let active = true;
    const list = adminPage<Project>("projects", page);
    if (optionsLoaded.current) {
      list.then((result) => {
        if (!active) return;
        setProjects(result.items);
        loaded(undefined, result.pages);
      }).catch((caught) => { if (active) loaded(caught); });
      return () => { active = false; };
    }
    Promise.all([
      list,
      adminRequest<Taxonomy[]>("/tags"),
      adminRequest<AdminMedia[]>("/admin/media"),
      adminPage<Post>("posts", 1, false),
    ])
      .then(([data, tagItems, mediaItems, postItems]) => {
        if (active) {
          setProjects(data.items);
          setTags(tagItems);
          setMedia(mediaItems);
          optionsLoaded.current = true;
          loaded(undefined, data.pages);
          setPosts(postItems.items.map(({ id, title }) => ({ id, title })));
          setNextOptions(postItems.pages > 1 ? 2 : null);
        }
      })
      .catch((caught) => {
        if (active) loaded(caught);
      });
    return () => {
      active = false;
    };
  }, [loaded, page, revision]);

  const reset = () => {
    setEditing(null);
    setDraft(emptyProject);
    setLastSaved(JSON.stringify(emptyProject));
  };

  const morePosts = async () => {
    if (!nextOptions || fetchingOptions) return;
    setFetchingOptions(true);
    setOptionError("");
    try {
      const { items, pages } = await adminPage<Post>("posts", nextOptions, false);
      setPosts((previous) => {
        const choices = new Map(previous.map((item) => [item.id, item]));
        for (const { id, title } of items) choices.set(id, { id, title });
        return [...choices.values()];
      });
      setNextOptions(nextOptions < pages ? nextOptions + 1 : null);
    } catch (caught) {
      setOptionError((caught as Error).message);
    } finally {
      setFetchingOptions(false);
    }
  };
  const selectedIds = parseIds(draft.related_post_ids);
  const edit = (item: Project) => {
    resetFeedback();
    setEditing(item);
    const values = projectValues(item);
    setDraft(values);
    setLastSaved(JSON.stringify(values));
  };

  const save = async () => {
    if (busy) return;
    await run("正在保存…", async () => {
      const payload = {
        ...draft,
        started_at: draft.started_at || null,
        ended_at: draft.ended_at || null,
        repo_url: draft.repo_url || null,
        demo_url: draft.demo_url || null,
        cover_media_id: draft.cover_media_id || null,
        screenshot_media_ids: parseIds(draft.screenshot_media_ids),
        related_post_ids: parseIds(draft.related_post_ids),
        tag_ids: parseIds(draft.tag_ids),
        ...(editing ? { version: editing.version } : {}),
      };
      const saved = editing
        ? await adminRequest<Project>(
            `/admin/projects/${editing.id}`,
            { method: "PATCH", body: JSON.stringify(payload) },
            csrf,
          )
        : await adminRequest<Project>(
            "/admin/projects",
            { method: "POST", body: JSON.stringify(payload) },
            csrf,
          );
      const values = projectValues(saved);
      setEditing(saved);
      setDraft((current) => current === draft ? values : current);
      setLastSaved(JSON.stringify(values));
    }, "项目已保存");
  };

  const remove = async (project: Project) => {
    if (!window.confirm(`将“${project.title}”移入回收站？之后可以恢复。${dirty && editing?.id === project.id ? "未保存的修改将丢失。" : ""}`)) return;
    await run("正在移入回收站…", async () => {
      await adminRequest<void>(
        `/admin/projects/${project.id}`,
        { method: "DELETE" },
        csrf,
      );
      if (editing?.id === project.id) reset();
    }, "已移入回收站，可从列表恢复", true);
  };

  const restore = async (project: Project) => {
    await run("正在恢复…", async () => {
      await adminRequest<Project>(
        `/admin/projects/${project.id}/restore`,
        { method: "POST" },
        csrf,
      );
    }, "项目已恢复", true);
  };

  return (
    <div className="admin-manager">
      <div className="admin-list">
        <div className="admin-list-head">
          <h3>项目</h3>
          <button disabled={Boolean(busy)} onClick={() => {
            if (!discard()) return;
            resetFeedback();
            reset();
          }}>
            新建
          </button>
        </div>
        {listFeedback}
        {loading ? <p role="status">正在加载列表…</p> : null}
        {!loading && !loadFailed && !projects.length ? <p>暂无项目。</p> : null}
        {projects.map((project) => (
          <div className={editing?.id === project.id ? "selected" : ""} key={project.id}>
            <button
              disabled={Boolean(busy || loading || loadFailed || project.deleted_at)}
              aria-pressed={editing?.id === project.id}
              onClick={() => { if (discard()) edit(project); }}
            >
              <b>{project.title}</b>
              <span>{project.deleted_at ? "回收站" : project.status} · v{project.version}</span>
            </button>
            {project.deleted_at ? (
              <button disabled={Boolean(busy || loading || loadFailed)} aria-label={`恢复 ${project.title}`} onClick={() => restore(project)}>恢复</button>
            ) : (
              <button disabled={Boolean(busy || loading || loadFailed)} aria-label={`删除 ${project.title}`} onClick={() => remove(project)}>删除</button>
            )}
          </div>
        ))}
      </div>
      <div className="admin-editor">
        <p className="admin-save-state" role="status">
          {(!inList && busy) || (dirty ? "有尚未保存的修改" : editing ? "全部修改已保存" : "新建项目")}
        </p>
        <h3>{editing ? "编辑项目" : "新建项目"}</h3>
        <label>名称<input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} /></label>
        <label>Slug<input value={draft.slug} onChange={(event) => setDraft({ ...draft, slug: event.target.value })} /></label>
        <label>摘要<textarea rows={3} value={draft.summary} onChange={(event) => setDraft({ ...draft, summary: event.target.value })} /></label>
        <label>概览 Markdown<textarea rows={6} value={draft.content_md} onChange={(event) => setDraft({ ...draft, content_md: event.target.value })} /></label>
        {([
          ["background_md", "背景"],
          ["problem_md", "解决的问题"],
          ["role_md", "我的职责"],
          ["architecture_md", "系统架构"],
          ["features_md", "核心功能"],
          ["challenges_md", "技术难点"],
          ["solutions_md", "解决方案"],
          ["outcomes_md", "项目成果"],
          ["next_steps_md", "后续计划"],
        ] as const).map(([field, label]) => (
          <label key={field}>{label}<textarea rows={3} value={draft[field]} onChange={(event) => setDraft({ ...draft, [field]: event.target.value })} /></label>
        ))}
        <label>状态<input value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value })} /></label>
        <label>开始日期<input type="date" value={draft.started_at} onChange={(event) => setDraft({ ...draft, started_at: event.target.value })} /></label>
        <label>结束日期<input type="date" value={draft.ended_at} onChange={(event) => setDraft({ ...draft, ended_at: event.target.value })} /></label>
        <label>代码仓库<input type="url" value={draft.repo_url} onChange={(event) => setDraft({ ...draft, repo_url: event.target.value })} /></label>
        <label>演示地址<input type="url" value={draft.demo_url} onChange={(event) => setDraft({ ...draft, demo_url: event.target.value })} /></label>
        <label>封面图片<select value={draft.cover_media_id} onChange={(event) => setDraft({ ...draft, cover_media_id: event.target.value })}><option value="">不使用封面</option>{media.map((item) => <option value={item.id} key={item.id}>{item.alt_text || item.original_name}</option>)}</select></label>
        <label>项目截图（可多选）<select multiple value={parseIds(draft.screenshot_media_ids)} onChange={(event) => setDraft({ ...draft, screenshot_media_ids: [...event.target.selectedOptions].map((option) => option.value).join(", ") })}>{media.map((item) => <option value={item.id} key={item.id}>{item.alt_text || item.original_name}</option>)}</select></label>
        <label>关联文章（可多选）
          <select multiple value={selectedIds} onChange={(event) => setDraft({
            ...draft, related_post_ids: [...event.target.selectedOptions].map((option) => option.value).join(", "),
          })}>
            {selectedIds.filter((id) => !posts.some((item) => item.id === id)).map((id) => (
              <option key={id} value={id}>已关联 · {id}</option>
            ))}
            {posts.map((item) => <option value={item.id} key={item.id}>{item.title}</option>)}
          </select>
        </label>
        {optionError ? <p role="alert" className="admin-error">{optionError}</p> : null}
        {nextOptions ? (
          <button className="button secondary" disabled={fetchingOptions} onClick={morePosts}>
            {fetchingOptions ? "加载中…" : "加载更多关联文章"}
          </button>
        ) : null}
        <label>标签（可多选）<select multiple value={parseIds(draft.tag_ids)} onChange={(event) => setDraft({ ...draft, tag_ids: [...event.target.selectedOptions].map((option) => option.value).join(", ") })}>{tags.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
        <label>排序<input type="number" value={draft.sort_order} onChange={(event) => setDraft({ ...draft, sort_order: Number(event.target.value) })} /></label>
        <label>保密说明<textarea rows={2} value={draft.confidentiality_note} onChange={(event) => setDraft({ ...draft, confidentiality_note: event.target.value })} /></label>
        <label className="check-row">
          <input type="checkbox" checked={draft.confidentiality_checked} onChange={(event) => setDraft({ ...draft, confidentiality_checked: event.target.checked })} />
          已完成项目公开前保密检查
        </label>
        <label className="check-row">
          <input type="checkbox" checked={draft.is_public} onChange={(event) => setDraft({ ...draft, is_public: event.target.checked })} />
          允许在公开项目页展示
        </label>
        <label className="check-row">
          <input type="checkbox" checked={draft.featured} onChange={(event) => setDraft({ ...draft, featured: event.target.checked })} />
          首页精选项目
        </label>
        <div className="admin-actions">
          <button className="button primary" disabled={Boolean(busy)} onClick={save}>
            {editing ? "保存项目" : "创建项目"}
          </button>
          {dirty ? (
            <button className="button secondary" disabled={Boolean(busy)} onClick={() => {
              if (!discard()) return;
              resetFeedback();
              if (editing) edit(editing);
              else reset();
            }}>取消修改</button>
          ) : null}
        </div>
        {feedback}
      </div>
    </div>
  );
}
