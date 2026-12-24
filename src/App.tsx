import { useEffect, useState, type FormEvent } from "react";
import {
  api,
  formatBytes,
  formatDate,
  magnetUri,
  setAuthToken,
  type AuthMe,
  type AuthProviders,
  type TorrentDetail,
  type TorrentList,
  type TorrentSummary,
} from "@/lib/api";

const PAGE_SIZE = 50;

export default function App() {
  const [providers, setProviders] = useState<AuthProviders | null>(null);
  const [me, setMe] = useState<AuthMe | null>(null);
  const [bootError, setBootError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([api.providers(), api.me()])
      .then(([nextProviders, nextMe]) => {
        if (!active) return;
        setProviders(nextProviders);
        setMe(nextMe);
        setBootError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setBootError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      active = false;
    };
  }, [refreshKey]);

  if (bootError) {
    return (
      <div className="mx-auto flex min-h-screen max-w-xl items-center justify-center p-6">
        <div className="rounded-xl border bg-card p-6 text-center">
          <h1 className="mb-2 text-xl font-semibold">dhtrawl</h1>
          <p className="text-sm text-muted-foreground">无法连接后端：{bootError}</p>
          <button
            type="button"
            className="mt-4 rounded-md border px-4 py-2 text-sm"
            onClick={() => setRefreshKey((value) => value + 1)}
          >
            重试
          </button>
        </div>
      </div>
    );
  }

  if (!providers || !me) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        正在连接 dhtrawl…
      </div>
    );
  }

  const needsLogin = providers.authEnabled && !me.authenticated;

  if (needsLogin) {
    return (
      <LoginView
        providers={providers}
        onAuthenticated={() => setRefreshKey((value) => value + 1)}
      />
    );
  }

  return (
    <SearchView
      me={me}
      onLogout={async () => {
        await api.logout();
        setRefreshKey((value) => value + 1);
      }}
    />
  );
}

function LoginView({
  providers,
  onAuthenticated,
}: {
  providers: AuthProviders;
  onAuthenticated: () => void;
}) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [apiToken, setApiToken] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!username.trim() || !password) return;
    setSubmitting(true);
    setError(null);
    try {
      const session = await api.login(username.trim(), password);
      setAuthToken(session.token);
      onAuthenticated();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  };

  const submitApiToken = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await api.loginWithApiToken(apiToken);
      setApiToken("");
      onAuthenticated();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-6">
      <div className="w-full max-w-sm rounded-xl border bg-card p-6 shadow-sm">
        <h1 className="mb-1 text-2xl font-semibold">dhtrawl</h1>
        <p className="mb-6 text-sm text-muted-foreground">
          DHT 爬虫搜索与发现
        </p>

        {providers.oidcEnabled ? (
          <a
            href="/auth/oidc/login"
            className="mb-4 block w-full rounded-md bg-primary px-4 py-2.5 text-center text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            使用微服 / OIDC 账号登录
          </a>
        ) : null}

        {providers.localEnabled ? (
          <form onSubmit={submit} className="space-y-3">
            {providers.oidcEnabled ? (
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-border" />
                <span>或本地账号登录</span>
                <span className="h-px flex-1 bg-border" />
              </div>
            ) : null}
            <div className="space-y-1.5">
              <label htmlFor="username" className="text-sm font-medium">
                用户名
              </label>
              <input
                id="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                autoComplete="username"
                className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="password" className="text-sm font-medium">
                密码
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-md border px-4 py-2 text-sm font-medium disabled:opacity-50"
            >
              {submitting ? "登录中…" : "登录"}
            </button>
          </form>
        ) : null}

        {providers.apiTokenEnabled ? (
          <form onSubmit={submitApiToken} className="mt-4 space-y-3">
            <div className="space-y-1.5">
              <label htmlFor="api-token" className="text-sm font-medium">
                API Token
              </label>
              <input
                id="api-token"
                type="password"
                value={apiToken}
                onChange={(event) => setApiToken(event.target.value)}
                autoComplete="off"
                required
                className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <button
              type="submit"
              disabled={submitting || !apiToken.trim()}
              className="w-full rounded-md border px-4 py-2 text-sm font-medium disabled:opacity-50"
            >
              {submitting ? "验证中…" : "使用 API Token 登录"}
            </button>
          </form>
        ) : null}

        {error ? (
          <p role="alert" className="mt-3 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </p>
        ) : null}

        {!providers.oidcEnabled && !providers.localEnabled && !providers.apiTokenEnabled ? (
          <p className="text-sm text-muted-foreground">后端要求认证，但没有可用的登录方式。</p>
        ) : null}
      </div>
    </div>
  );
}

function SearchView({
  me,
  onLogout,
}: {
  me: AuthMe;
  onLogout: () => Promise<void>;
}) {
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [offset, setOffset] = useState(0);
  const [list, setList] = useState<TorrentList | null>(null);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [selectedHash, setSelectedHash] = useState<string | null>(null);
  const [detail, setDetail] = useState<TorrentDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [copiedHash, setCopiedHash] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setListLoading(true);
    setListError(null);
    api
      .listTorrents({ q: query, limit: PAGE_SIZE, offset }, controller.signal)
      .then((result) => {
        setList(result);
        setListLoading(false);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setListError(err instanceof Error ? err.message : String(err));
        setListLoading(false);
      });
    return () => controller.abort();
  }, [query, offset]);

  useEffect(() => {
    if (!selectedHash) {
      setDetail(null);
      setDetailError(null);
      return;
    }
    const controller = new AbortController();
    setDetailLoading(true);
    setDetailError(null);
    api
      .torrentDetail(selectedHash, controller.signal)
      .then((result) => {
        setDetail(result);
        setDetailLoading(false);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setDetailError(err instanceof Error ? err.message : String(err));
        setDetailLoading(false);
      });
    return () => controller.abort();
  }, [selectedHash]);

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    setOffset(0);
    setQuery(input.trim());
    setSelectedHash(null);
  };

  const clearSearch = () => {
    setInput("");
    setQuery("");
    setOffset(0);
    setSelectedHash(null);
  };

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 1500);
    } catch {
      // Ignore clipboard failures.
    }
  };

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div>
            <h1 className="text-xl font-semibold">dhtrawl</h1>
            <p className="text-xs text-muted-foreground">
              DHT 搜索 / 发现
            </p>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-muted-foreground">
              {me.username || "匿名"}
              {me.role ? ` · ${me.role}` : ""}
            </span>
            <button
              type="button"
              onClick={() => void onLogout()}
              className="rounded-md border px-3 py-1.5 text-xs"
            >
              退出登录
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-4 p-4 sm:p-6">
        <form onSubmit={submitSearch} className="flex flex-wrap gap-2">
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="搜索种子名称或文件路径…"
            className="min-w-0 flex-1 rounded-md border bg-card px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
          <button
            type="submit"
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            搜索
          </button>
          {query ? (
            <button
              type="button"
              onClick={clearSearch}
              className="rounded-md border bg-card px-3 py-2 text-sm"
            >
              清除
            </button>
          ) : null}
        </form>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_420px]">
          <section className="overflow-hidden rounded-xl border bg-card">
            <div className="flex items-center justify-between border-b px-4 py-3 text-sm">
              <span className="font-medium">
                {query ? `搜索：${query}` : "最新发现"}
              </span>
              <span className="text-muted-foreground">
                {list ? `共 ${list.totalCount.toLocaleString()} 条` : "加载中…"}
              </span>
            </div>

            {listError ? (
              <div className="p-4 text-sm text-destructive">{listError}</div>
            ) : null}

            {listLoading && !list ? (
              <div className="p-6 text-sm text-muted-foreground">加载中…</div>
            ) : null}

            {list && list.items.length === 0 ? (
              <div className="p-6 text-sm text-muted-foreground">
                没有找到匹配的种子。
              </div>
            ) : null}

            {list && list.items.length > 0 ? (
              <div className="divide-y">
                {list.items.map((item) => (
                  <TorrentRow
                    key={item.infoHash}
                    item={item}
                    active={item.infoHash === selectedHash}
                    onClick={() => setSelectedHash(item.infoHash)}
                  />
                ))}
              </div>
            ) : null}

            <div className="flex items-center justify-between border-t px-4 py-3 text-sm">
              <button
                type="button"
                disabled={offset === 0 || listLoading}
                onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
                className="rounded-md border px-3 py-1.5 disabled:opacity-40"
              >
                上一页
              </button>
              <span className="text-xs text-muted-foreground">
                第 {Math.floor(offset / PAGE_SIZE) + 1} 页
              </span>
              <button
                type="button"
                disabled={!list?.hasNextPage || listLoading}
                onClick={() => setOffset(offset + PAGE_SIZE)}
                className="rounded-md border px-3 py-1.5 disabled:opacity-40"
              >
                下一页
              </button>
            </div>
          </section>

          <aside className="lg:sticky lg:top-4 lg:self-start">
            <div className="rounded-xl border bg-card">
              <div className="border-b px-4 py-3 text-sm font-medium">
                文件内容
              </div>
              {!selectedHash ? (
                <div className="p-6 text-sm text-muted-foreground">
                  点击左侧种子查看文件列表。
                </div>
              ) : null}
              {selectedHash && detailLoading && !detail ? (
                <div className="p-6 text-sm text-muted-foreground">
                  加载详情中…
                </div>
              ) : null}
              {detailError ? (
                <div className="p-4 text-sm text-destructive">
                  {detailError}
                </div>
              ) : null}
              {detail ? (
                <TorrentDetailPanel
                  detail={detail}
                  copiedHash={copiedHash}
                  onCopyHash={() => void copyText(detail.infoHash)}
                />
              ) : null}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

function TorrentRow({
  item,
  active,
  onClick,
}: {
  item: TorrentSummary;
  active: boolean;
  onClick: () => void;
}) {
  const peers = [
    item.seeders !== null ? `S ${item.seeders}` : null,
    item.leechers !== null ? `L ${item.leechers}` : null,
  ]
    .filter(Boolean)
    .join(" / ");
  return (
    <button
      type="button"
      onClick={onClick}
      className={`block w-full px-4 py-3 text-left transition-colors hover:bg-muted/60 ${
        active ? "bg-muted" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="line-clamp-2 text-sm font-medium">{item.name}</span>
        <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
          {formatBytes(item.size)}
        </span>
      </div>
      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span className="font-mono">{item.infoHash.slice(0, 12)}…</span>
        <span>{formatDate(item.createdAt)}</span>
        {item.filesCount !== null ? <span>{item.filesCount} 个文件</span> : null}
        {peers ? <span>{peers}</span> : null}
        {item.extension ? <span>{item.extension}</span> : null}
      </div>
    </button>
  );
}

function TorrentDetailPanel({
  detail,
  copiedHash,
  onCopyHash,
}: {
  detail: TorrentDetail;
  copiedHash: boolean;
  onCopyHash: () => void;
}) {
  return (
    <div>
      <div className="space-y-2 border-b p-4">
        <h2 className="text-base font-semibold">{detail.name}</h2>
        <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <div>
            <dt>大小</dt>
            <dd className="text-foreground">{formatBytes(detail.size)}</dd>
          </div>
          <div>
            <dt>发现时间</dt>
            <dd className="text-foreground">{formatDate(detail.createdAt)}</dd>
          </div>
          <div>
            <dt>Seeders / Leechers</dt>
            <dd className="text-foreground">
              {detail.seeders ?? "?"} / {detail.leechers ?? "?"}
            </dd>
          </div>
          <div>
            <dt>文件数</dt>
            <dd className="text-foreground">{detail.filesCount ?? detail.files.length}</dd>
          </div>
        </dl>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCopyHash}
            className="rounded-md border px-2.5 py-1 text-xs"
          >
            {copiedHash ? "已复制" : "复制 Hash"}
          </button>
          <a
            href={magnetUri(detail.infoHash, detail.name)}
            className="rounded-md border px-2.5 py-1 text-xs"
          >
            打开 Magnet
          </a>
        </div>
        <p className="break-all font-mono text-[11px] text-muted-foreground">
          {detail.infoHash}
        </p>
      </div>

      <div className="max-h-[60vh] overflow-auto">
        {detail.files.length === 0 ? (
          <div className="p-4 text-sm text-muted-foreground">
            该种子没有保存文件列表（可能超过保存阈值或为单文件）。
          </div>
        ) : (
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-muted/80">
              <tr className="border-b">
                <th className="px-3 py-2 text-left font-medium">文件路径</th>
                <th className="px-3 py-2 text-right font-medium">大小</th>
              </tr>
            </thead>
            <tbody>
              {detail.files.map((file) => (
                <tr key={file.index} className="border-b last:border-b-0">
                  <td className="max-w-[280px] break-all px-3 py-2 font-mono">
                    {file.path}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums text-muted-foreground">
                    {formatBytes(file.size)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
