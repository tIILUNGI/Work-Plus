import { useEffect, useMemo, useState } from "react";
import { Outlet, NavLink, Navigate, useLocation, useNavigate, Link } from "react-router-dom";
import {
  BarChart3,
  Bell,
  Building2,
  ChevronRight,
  Command,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Search,
  Settings,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { useAuthStore } from "../stores/auth";
import { api, isDemoMode } from "../services/api";
import { WorkPlusLogo } from "../components/Logo";
import { Avatar, Badge, StatusPill, cn } from "../components/ui";
import { usePrefs } from "../stores/prefs";
import { useT } from "../i18n";

type Project = { id: string; name: string; type: string };

const sectionDefs = [
  { labelKey: "nav.main", items: [
    { to: "/app/dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard },
    { to: "/app/projects", labelKey: "nav.projects", icon: FolderKanban },
    { to: "/app/my-tasks", labelKey: "nav.myTasks", icon: ListChecks },
  ]},
  { labelKey: "nav.collab", items: [
    { to: "/app/members", labelKey: "nav.members", icon: Users },
    { to: "/app/notifications", labelKey: "nav.notifications", icon: Bell },
  ]},
  { labelKey: "nav.insights", items: [
    { to: "/app/reports", labelKey: "nav.reports", icon: BarChart3 },
    { to: "/app/ai", labelKey: "nav.ai", icon: Sparkles },
  ]},
];

export function AppShell() {
  const { user, workspaces, loading, fetchMe, logout } = useAuthStore();
  const { t } = useT();
  const lang = usePrefs((st) => st.lang);
  const setLang = usePrefs((st) => st.setLang);
  const theme = usePrefs((st) => st.theme);
  const toggleTheme = usePrefs((st) => st.toggleTheme);
  const sections = sectionDefs.map((sec) => ({ label: t(sec.labelKey), items: sec.items.map((it) => ({ ...it, label: t(it.labelKey) })) }));
  const flatNav = sections.flatMap((sec) => sec.items);
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [projects, setProjects] = useState<Project[]>([]);
  const [unread, setUnread] = useState(0);
  const [bannerOpen, setBannerOpen] = useState(true);

  const ws = workspaces.find((w) => w.isDefault) ?? workspaces[0];
  const activeLabel =
    flatNav.find(
      (n) => location.pathname === n.to || (n.to !== "/app/dashboard" && location.pathname.startsWith(`${n.to}/`)),
    )?.label ?? t("nav.dashboard");

  useEffect(() => {
    void fetchMe();
  }, [fetchMe]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!ws) return;
    api
      .get<{ id: string; readAt: string | null }[]>("/api/v1/notifications")
      .then((items) => setUnread(items.filter((n) => !n.readAt).length))
      .catch(() => setUnread(0));
  }, [ws?.id, location.pathname]);

  useEffect(() => {
    if (!searchOpen) return;
    if (!ws) return;
    api
      .get<Project[]>(`/api/v1/workspaces/${ws.id}/projects`)
      .then(setProjects)
      .catch(() => setProjects([]));
  }, [searchOpen, ws?.id]);

  useEffect(() => {
    if (!searchOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setSearchOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [searchOpen]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const navResults = flatNav
      .filter((n) => !q || n.label.toLowerCase().includes(q))
      .map((n) => ({ kind: "nav" as const, id: n.to, label: n.label, to: n.to, icon: n.icon }));
    const projectResults = projects
      .filter((p) => !q || p.name.toLowerCase().includes(q))
      .map((p) => ({
        kind: "project" as const,
        id: p.id,
        label: p.name,
        to: `/app/projects/${p.id}`,
        type: p.type,
      }));
    return { navResults, projectResults };
  }, [query, projects]);

  async function onLogout() {
    await logout();
    navigate("/login");
  }

  function openResult(to: string) {
    setSearchOpen(false);
    setQuery("");
    navigate(to);
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-[var(--bg)]">
        <div className="animate-pulse">
          <WorkPlusLogo size="md" />
        </div>
        <div className="text-[12px] text-white/35">{t("shell.loading")}</div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  const activeWorkspace = workspaces.find((w) => w.isDefault) ?? workspaces[0];
  const showDemo = isDemoMode() || !(window as unknown as { __WORKPLUS_API_OK__?: boolean }).__WORKPLUS_API_OK__;

  return (
    <div className="app-shell min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <div className="flex">
        {/* Mobile overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-ink-950/70 backdrop-blur-sm lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* Sidebar */}
        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-50 flex w-[256px] flex-col border-r border-white/[0.06] bg-ink-950 transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0",
            sidebarOpen ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <div className="flex h-16 shrink-0 items-center justify-between px-5">
            <Link to="/app/dashboard" aria-label="WORK+ início">
              <WorkPlusLogo size="sm" showTagline />
            </Link>
            <button
              onClick={() => setSidebarOpen(false)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-white/40 hover:bg-white/[0.06] hover:text-white lg:hidden"
              aria-label={t("common.closeMenu")}
            >
              <X size={17} />
            </button>
          </div>

          <div className="px-3 pb-1">
            <div className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.028] px-3 py-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500/25 to-brand-700/20 text-brand-300">
                <Building2 size={16} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[12.5px] font-semibold text-white/85">
                  {activeWorkspace?.name ?? t("shell.workspace")}
                </div>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <span className="text-[10px] text-white/35">
                    {activeWorkspace?.type === "ORGANIZATION" ? t("common.organization") : t("common.personal")}
                  </span>
                  <span className="text-white/15">·</span>
                  <span className="text-[10px] font-medium uppercase tracking-wide text-brand-300/80">
                    {activeWorkspace?.role ?? ""}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <nav className="no-scrollbar flex-1 overflow-y-auto px-3 py-3">
            {sections.map((section) => (
              <div key={section.label} className="mb-5">
                <div className="px-3 pb-2 text-[9.5px] font-semibold uppercase tracking-[0.2em] text-white/25">
                  {section.label}
                </div>
                <div className="space-y-0.5">
                  {section.items.map(({ to, label, icon: Icon }) => (
                    <NavLink
                      key={to}
                      to={to}
                      className={({ isActive }) => cn("nav-item", isActive && "nav-item-active")}
                    >
                      <Icon size={17} className="shrink-0" />
                      <span className="flex-1">{label}</span>
                      {label === "Notificações" && unread > 0 && (
                        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-500 px-1.5 text-[10px] font-bold text-white">
                          {unread}
                        </span>
                      )}
                    </NavLink>
                  ))}
                </div>
              </div>
            ))}
          </nav>

          <div className="shrink-0 border-t border-white/[0.06] p-3">
            <NavLink
              to="/app/settings"
              className={({ isActive }) => cn("nav-item", isActive && "nav-item-active")}
            >
              <Settings size={17} />
              <span className="flex-1">{t("nav.settings")}</span>
            </NavLink>
            <button
              onClick={() => void onLogout()}
              className="nav-item w-full text-left hover:text-rose-200"
            >
              <LogOut size={17} />
              <span className="flex-1">{t("nav.logout")}</span>
            </button>

            <div className="mt-2 flex items-center gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.025] p-2.5">
              <Avatar name={user.name} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[12px] font-semibold text-white/85">{user.name}</div>
                <div className="truncate text-[10px] text-white/35">{user.email}</div>
              </div>
            </div>
          </div>
        </aside>

        {/* Main */}
        <div className="flex min-h-screen min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#060b16]/85 backdrop-blur-xl">
            <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
              <button
                onClick={() => setSidebarOpen(true)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 text-white/60 hover:bg-white/[0.06] hover:text-white lg:hidden"
                aria-label={t("common.openMenu")}
              >
                <Menu size={17} />
              </button>

              <div className="hidden items-center gap-1.5 text-[12px] text-white/35 md:flex">
                <span className="max-w-[170px] truncate">{activeWorkspace?.name}</span>
                <ChevronRight size={13} className="text-white/20" />
                <span className="font-medium text-white/70">{activeLabel}</span>
              </div>

              <button
                onClick={() => setSearchOpen(true)}
                className="group flex h-9 flex-1 items-center gap-2.5 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 text-left text-[12.5px] text-white/35 transition hover:border-white/15 hover:bg-white/[0.05] sm:max-w-md"
              >
                <Search size={15} className="shrink-0 text-white/30" />
                <span className="flex-1 truncate">
                  {t("shell.search")} <span className="hidden sm:inline">{t("shell.searchHint")}</span>...
                </span>
                <kbd className="hidden items-center gap-0.5 rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[9px] font-medium text-white/30 sm:inline-flex">
                  <Command size={9} /> K
                </kbd>
              </button>

              <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => setLang(lang === "pt" ? "en" : "pt")}
                  className="hidden h-9 items-center rounded-lg border border-white/[0.08] bg-white/[0.025] px-2.5 text-[10px] font-semibold tracking-wide text-white/55 transition hover:bg-white/[0.07] hover:text-white sm:inline-flex"
                  aria-label={t("shell.language")}
                  title={t("shell.language")}
                >
                  {lang.toUpperCase()}
                </button>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="hidden h-9 items-center rounded-lg border border-white/[0.08] bg-white/[0.025] px-2.5 text-[10px] font-semibold tracking-wide text-white/55 transition hover:bg-white/[0.07] hover:text-white sm:inline-flex"
                  aria-label={t("shell.theme")}
                  title={t("shell.theme")}
                >
                  {theme === "dark" ? t("shell.light") : t("shell.dark")}
                </button>
                {showDemo && (
                  <span
                    className="hidden items-center gap-1.5 rounded-full border border-amber-400/20 bg-amber-400/[0.07] px-2.5 py-1 text-[10px] font-medium text-amber-200/80 md:inline-flex"
                    title={t("shell.demoTitle")}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
                    {t("shell.demo")}
                  </span>
                )}
                <Link
                  to="/app/notifications"
                  className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.025] text-white/50 transition hover:bg-white/[0.07] hover:text-white"
                  aria-label={t("nav.notifications")}
                >
                  <Bell size={16} />
                  {unread > 0 && (
                    <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-mint-400 ring-2 ring-[var(--bg)]" />
                  )}
                </Link>
                <div className="hidden h-6 w-px bg-white/10 sm:block" />
                <Link to="/app/settings" className="flex items-center gap-2.5 rounded-lg p-1 pr-2 transition hover:bg-white/[0.05]">
                  <Avatar name={user.name} size="sm" />
                  <div className="hidden text-left lg:block">
                    <div className="max-w-[130px] truncate text-[11.5px] font-semibold leading-tight text-white/85">
                      {user.name}
                    </div>
                    <div className="text-[9.5px] leading-tight text-white/35">{activeWorkspace?.role ?? t("common.member")}</div>
                  </div>
                </Link>
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            {showDemo && bannerOpen && (
              <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-400/15 bg-amber-400/[0.055] px-3.5 py-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-400/15 text-[10px] font-bold text-amber-200">
                  !
                </span>
                <p className="flex-1 text-[11.5px] leading-relaxed text-amber-100/70">
                  <span className="font-semibold text-amber-100/90">{t("shell.demoBannerTitle")}</span> {t("shell.demoBannerBody")}
                </p>
                <button
                  onClick={() => setBannerOpen(false)}
                  className="mt-0.5 text-amber-200/40 transition hover:text-amber-100"
                  aria-label={t("common.close")}
                >
                  <X size={14} />
                </button>
              </div>
            )}
            <Outlet />
          </main>
        </div>
      </div>

      {/* Search command palette */}
      {searchOpen && (
        <div className="fixed inset-0 z-[90] flex items-start justify-center p-4 pt-[12vh]">
          <div
            className="absolute inset-0 bg-ink-950/80 backdrop-blur-sm"
            onClick={() => setSearchOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-full max-w-lg animate-rise overflow-hidden rounded-2xl border border-white/10 bg-[var(--surface-2)] shadow-glow">
            <div className="flex items-center gap-3 border-b border-white/[0.07] px-4">
              <Search size={17} className="shrink-0 text-white/35" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    const first = results.navResults[0] ?? results.projectResults[0];
                    if (first) openResult(first.to);
                  }
                }}
                placeholder={t("shell.searchPlaceholder")}
                className="h-14 flex-1 bg-transparent text-sm text-white placeholder:text-white/30 focus:outline-none"
              />
              <kbd className="rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[9px] text-white/30">
                ESC
              </kbd>
            </div>

            <div className="max-h-[46vh] overflow-y-auto p-2">
              {results.navResults.length > 0 && (
                <div className="mb-1">
                  <div className="px-2.5 py-1.5 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-white/25">
                    {t("shell.navigate")}
                  </div>
                  {results.navResults.map((r) => (
                    <button
                      key={r.id}
                      onClick={() => openResult(r.to)}
                      className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-[13px] text-white/70 transition hover:bg-white/[0.06] hover:text-white"
                    >
                      <r.icon size={15} className="text-brand-300/70" />
                      {r.label}
                    </button>
                  ))}
                </div>
              )}

              {results.projectResults.length > 0 && (
                <div>
                  <div className="px-2.5 py-1.5 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-white/25">
                    {t("nav.projects")}
                  </div>
                  {results.projectResults.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => openResult(p.to)}
                      className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition hover:bg-white/[0.06]"
                    >
                      <FolderKanban size={15} className="text-mint-300/70" />
                      <span className="flex-1 truncate text-[13px] text-white/70">{p.label}</span>
                      <StatusPill status={p.type === "SHARED" ? "IN_PROGRESS" : "BACKLOG"} />
                    </button>
                  ))}
                </div>
              )}

              {results.navResults.length === 0 && results.projectResults.length === 0 && (
                <div className="px-3 py-8 text-center text-[12.5px] text-white/35">
                  {t("shell.noResults", { query })}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-white/[0.07] px-4 py-2 text-[10px] text-white/25">
              <span className="inline-flex items-center gap-1.5">
                <Badge tone="neutral">↵</Badge> {t("shell.open")}
              </span>
              <span>WORK+ · {t("shell.quickSearch")}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
