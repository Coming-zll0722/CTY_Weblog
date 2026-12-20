"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/api";
import { PostManager, ProjectManager } from "@/components/admin/ContentManagers";
import {
  MediaManager,
  SiteManager,
  TaxonomyManager,
} from "@/components/admin/ManagementManagers";
import {
  OperationsManager,
  SecurityManager,
} from "@/components/admin/OperationsManagers";
import {
  adminRequest,
  csrfFromCookie,
  type User,
} from "@/components/admin/shared";

type Tab =
  | "overview"
  | "posts"
  | "projects"
  | "taxonomy"
  | "site"
  | "media"
  | "security"
  | "operations";

export function AdminApp() {
  const [user, setUser] = useState<User | null>(null);
  const unsavedRef = useRef(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [checkAttempt, setCheckAttempt] = useState(0);
  const [checking, setChecking] = useState(true);
  const [csrf, setCsrf] = useState("");
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("overview");

  useEffect(() => {
    let active = true;
    adminRequest<User>("/auth/me")
      .then((current) => {
        if (!active) return;
        setUser(current);
        setCsrf(csrfFromCookie());
      })
      .catch((caught) => {
        if (!active) return;
        setUser(null);
        if (!(caught instanceof ApiError && caught.status === 401)) {
          setError("暂时无法确认登录状态，请稍后重试。");
        }
      })
      .finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, [checkAttempt]);

  if (checking) {
    return <div className="admin-loading" role="status">正在检查登录状态…</div>;
  }
  if (!user && error) {
    return (
      <div className="admin-loading">
        <p role="alert">{error}</p>
        <button className="button secondary" onClick={() => {
          setChecking(true);
          setError("");
          setCheckAttempt((previous) => previous + 1);
        }}>重新检查</button>
      </div>
    );
  }
  if (!user) {
    return (
      <AdminLogin
        onLogin={(loggedInUser, csrfToken) => {
          setUser(loggedInUser);
          setCsrf(csrfToken);
          setError("");
        }}
      />
    );
  }

  const canLeave = () => !unsavedRef.current || window.confirm("尚有未保存的修改，确定放弃并离开？");

  const logout = async () => {
    if (loggingOut || !canLeave()) return;
    setLoggingOut(true);
    setError("");
    try {
      await adminRequest<void>(
        "/auth/logout",
        { method: "POST" },
        csrf || csrfFromCookie(),
      );
      setUser(null);
      setCsrf("");
      setTab("overview");
    } catch (caught) {
      setError((caught as Error).message);
    } finally {
      setLoggingOut(false);
    }
  };

  const labels: [Tab, string][] = [
    ["overview", "概览"],
    ["posts", "文章"],
    ["projects", "项目"],
    ["taxonomy", "分类与标签"],
    ["site", "时间线与链接"],
    ["media", "媒体"],
    ["security", "账号安全"],
    ["operations", "设置与运维"],
  ];

  return (
    <div className="admin-workspace">
      <aside>
        <b>内容工作台</b>
        {labels.map(([value, label]) => (
          <button
            className={tab === value ? "active" : ""}
            disabled={loggingOut}
            onClick={() => {
              if (tab === value || !canLeave()) return;
              setError("");
              setTab(value);
            }}
            aria-current={tab === value ? "page" : undefined}
            key={value}
          >
            {label}
          </button>
        ))}
      </aside>
      <section>
        <div className="admin-head">
          <div><span>已登录为 {user.email}</span><h2>{user.display_name}</h2></div>
          <button className="admin-logout" disabled={loggingOut} onClick={logout}>
            {loggingOut ? "正在退出…" : "退出登录"}
          </button>
        </div>
        {error ? <p className="admin-error" role="alert">{error}</p> : null}
        {tab === "overview" ? <AdminOverview /> : null}
        {tab === "posts" ? <PostManager unsavedRef={unsavedRef} csrf={csrf} /> : null}
        {tab === "projects" ? <ProjectManager unsavedRef={unsavedRef} csrf={csrf} /> : null}
        {tab === "taxonomy" ? <TaxonomyManager csrf={csrf} onError={setError} /> : null}
        {tab === "site" ? <SiteManager csrf={csrf} onError={setError} /> : null}
        {tab === "media" ? <MediaManager csrf={csrf} onError={setError} /> : null}
        {tab === "security" ? (
          <SecurityManager
            csrf={csrf}
            onError={setError}
            onChanged={() => setUser(null)}
          />
        ) : null}
        {tab === "operations" ? (
          <OperationsManager csrf={csrf} onError={setError} />
        ) : null}
      </section>
    </div>
  );
}

function AdminLogin({
  onLogin,
}: {
  onLogin: (user: User, csrf: string) => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const data = await adminRequest<{ user: User; csrf_token: string }>(
        "/auth/login",
        {
          method: "POST",
          body: JSON.stringify({ email, password }),
        },
      );
      onLogin(data.user, data.csrf_token);
    } catch (caught) {
      setError((caught as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="admin-login" onSubmit={submit} aria-busy={submitting}>
      <h2>登录内容工作台</h2>
      <label>
        管理员邮箱
        <input
          type="email"
          autoComplete="username"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </label>
      <label>
        密码
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          minLength={8}
          required
        />
      </label>
      {error ? <p className="admin-error" role="alert">{error}</p> : null}
      <button className="button primary" disabled={submitting}>
        {submitting ? "登录中…" : "登录"}
      </button>
    </form>
  );
}

function AdminOverview() {
  return (
    <div className="admin-stats">
      <div><span>内容来源</span><strong>PostgreSQL</strong></div>
      <div><span>编辑保护</span><strong>版本锁</strong></div>
    </div>
  );
}
