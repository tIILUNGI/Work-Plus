import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Megaphone,
  Pin,
  PinOff,
  Plus,
  Send,
  Trash2,
  Users,
} from "lucide-react";
import { useAuthStore } from "../stores/auth";
import { useT } from "../i18n";
import { api, ApiRequestError } from "../services/api";
import { Avatar, Badge, Card, EmptyState, Modal, PageHeader, SectionHeading, cn } from "../components/ui";
import type { Announcement, AnnouncementComment, Department, Member } from "../types/company";

export function CommunicationPage() {
  const { t, locale } = useT();
  const ws = useAuthStore((s) => s.workspaces.find((w) => w.isDefault) ?? s.workspaces[0]);
  const [items, setItems] = useState<Announcement[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [comments, setComments] = useState<Record<string, AnnouncementComment[]>>({});
  const [commentDraft, setCommentDraft] = useState<Record<string, string>>({});
  const [sendingComment, setSendingComment] = useState<string | null>(null);

  const isOrg = ws?.type === "ORGANIZATION";
  const canPublish = ["OWNER", "ADMIN", "MANAGER"].includes(ws?.role ?? "");
  const canManage = ["OWNER", "ADMIN"].includes(ws?.role ?? "");

  async function load() {
    if (!ws) return;
    setLoading(true);
    setError(null);
    try {
      const [feed, deps, team] = await Promise.all([
        api.get<Announcement[]>(`/api/v1/workspaces/${ws.id}/announcements`),
        api.get<Department[]>(`/api/v1/workspaces/${ws.id}/departments`),
        api.get<Member[]>(`/api/v1/workspaces/${ws.id}/members`),
      ]);
      setItems(feed);
      setDepartments(deps);
      setMembers(team);
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : t("comms.errorLoad"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [ws?.id]);

  async function togglePin(item: Announcement) {
    if (!ws) return;
    setError(null);
    try {
      await api.patch(`/api/v1/workspaces/${ws.id}/announcements/${item.id}`, { pinned: !item.pinned });
      setNotice(item.pinned ? t("comms.unpinnedNotice") : t("comms.pinnedNotice"));
      await load();
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : t("comms.errorSave"));
    }
  }

  async function remove(item: Announcement) {
    if (!ws) return;
    if (!window.confirm(t("comms.deleteConfirm"))) return;
    setError(null);
    try {
      await api.delete(`/api/v1/workspaces/${ws.id}/announcements/${item.id}`);
      setNotice(t("comms.deleted"));
      await load();
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : t("comms.errorDelete"));
    }
  }

  async function openComments(item: Announcement) {
    if (!ws) return;
    if (expanded === item.id) {
      setExpanded(null);
      return;
    }
    setExpanded(item.id);
    try {
      const list = await api.get<AnnouncementComment[]>(`/api/v1/workspaces/${ws.id}/announcements/${item.id}/comments`);
      setComments((prev) => ({ ...prev, [item.id]: list }));
    } catch {
      setComments((prev) => ({ ...prev, [item.id]: [] }));
    }
  }

  async function sendComment(item: Announcement) {
    if (!ws) return;
    const body = (commentDraft[item.id] ?? "").trim();
    if (!body) return;
    setSendingComment(item.id);
    setError(null);
    try {
      const created = await api.post<AnnouncementComment>(`/api/v1/workspaces/${ws.id}/announcements/${item.id}/comments`, { body });
      setComments((prev) => ({ ...prev, [item.id]: [...(prev[item.id] ?? []), created] }));
      setCommentDraft((prev) => ({ ...prev, [item.id]: "" }));
      setItems((prev) => prev.map((a) => (a.id === item.id ? { ...a, commentCount: (a.commentCount ?? 0) + 1 } : a)));
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : t("comms.errorComment"));
    } finally {
      setSendingComment(null);
    }
  }

  const pinned = useMemo(() => items.filter((a) => a.pinned), [items]);
  const directory = useMemo(() => members.slice(0, 6), [members]);

  function formatTime(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    const diff = Date.now() - date.getTime();
    const minutes = Math.round(diff / 60000);
    if (minutes < 60) return locale.startsWith("pt") ? `há ${Math.max(1, minutes)} min` : `${Math.max(1, minutes)} min ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return locale.startsWith("pt") ? `há ${hours} h` : `${hours} h ago`;
    return date.toLocaleDateString(locale, { day: "2-digit", month: "short" });
  }

  if (!ws) return null;

  if (!isOrg) {
    return (
      <div className="space-y-6">
        <PageHeader kicker={t("comms.kicker")} title={t("comms.title")} subtitle={t("comms.subtitle")} />
        <EmptyState title={t("comms.empty")} description={t("comms.emptyDesc")} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        kicker={t("comms.kicker")}
        title={t("comms.title")}
        subtitle={t("comms.subtitle")}
        actions={
          canPublish ? (
            <button type="button" onClick={() => setCreateOpen(true)} className="btn-primary">
              <Plus size={15} /> {t("comms.new")}
            </button>
          ) : undefined
        }
      />

      {error && <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.07] px-4 py-3 text-[12.5px] text-rose-200/85">{error}</div>}
      {notice && <div className="rounded-xl border border-mint-400/20 bg-mint-500/[0.07] px-4 py-3 text-[12.5px] text-mint-200/90">{notice}</div>}

      <div className="grid gap-4 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-8">
          <div className="flex items-center justify-between">
            <SectionHeading title={t("comms.feed")} hint={t("comms.feedHint")} />
            <span className="text-[11px] text-white/30">{items.length === 1 ? t("comms.countOne") : t("comms.count", { n: items.length })}</span>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => <div key={i} className="h-40 animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.02]" />)}
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              title={t("comms.empty")}
              description={t("comms.emptyDesc")}
              action={canPublish ? (
                <button type="button" onClick={() => setCreateOpen(true)} className="btn-primary">
                  <Plus size={14} /> {t("comms.new")}
                </button>
              ) : undefined}
            />
          ) : (
            <div className="space-y-3">
              {items.map((item) => {
                const open = expanded === item.id;
                const list = comments[item.id] ?? [];
                return (
                  <Card key={item.id} className={cn("overflow-hidden transition", item.pinned && "border-amber-400/20")}>
                    <div className="p-5">
                      <div className="flex items-start gap-3">
                        <Avatar name={item.authorName ?? "WORK+"} size="md" />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="text-[12.5px] font-semibold text-white/85">{item.authorName}</span>
                            {item.authorJobTitle && <span className="text-[10.5px] text-white/30">{item.authorJobTitle}</span>}
                            <span className="text-white/15">·</span>
                            <span className="text-[10.5px] text-white/30">{formatTime(item.createdAt)}</span>
                            {item.pinned && (
                              <Badge tone="amber">
                                <Pin size={9} /> {t("comms.pinned")}
                              </Badge>
                            )}
                          </div>
                          <div className="mt-0.5 text-[10.5px] text-white/30">
                            {t("comms.audienceBadge", { name: item.audienceName ?? t("comms.audienceAll") })}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          {(item.canManage || canManage) && (
                            <>
                              <button
                                type="button"
                                onClick={() => void togglePin(item)}
                                className="flex h-7 w-7 items-center justify-center rounded-lg text-white/35 transition hover:bg-white/[0.06] hover:text-white"
                                title={item.pinned ? t("comms.unpin") : t("comms.pin")}
                                aria-label={item.pinned ? t("comms.unpin") : t("comms.pin")}
                              >
                                {item.pinned ? <PinOff size={13} /> : <Pin size={13} />}
                              </button>
                              <button
                                type="button"
                                onClick={() => void remove(item)}
                                className="flex h-7 w-7 items-center justify-center rounded-lg text-white/35 transition hover:bg-rose-500/10 hover:text-rose-300"
                                title={t("comms.delete")}
                                aria-label={t("comms.delete")}
                              >
                                <Trash2 size={13} />
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      <h3 className="mt-4 text-[15.5px] font-semibold leading-snug text-white">{item.title}</h3>
                      <p className="mt-2 whitespace-pre-wrap text-[12.5px] leading-relaxed text-white/55">{item.body}</p>

                      <button
                        type="button"
                        onClick={() => void openComments(item)}
                        className="mt-4 inline-flex items-center gap-1.5 rounded-lg text-[11.5px] font-medium text-white/40 transition hover:text-brand-200"
                      >
                        <MessageSquare size={13} />
                        {item.commentCount === 1 ? t("comms.commentOne") : t("comms.comments", { n: item.commentCount ?? 0 })}
                        {open ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                      </button>
                    </div>

                    {open && (
                      <div className="border-t border-white/[0.06] bg-white/[0.015] px-5 py-4">
                        <div className="space-y-3">
                          {list.length === 0 && <div className="text-[11.5px] text-white/30">{t("comms.commentEmpty")}</div>}
                          {list.map((comment) => (
                            <div key={comment.id} className="flex items-start gap-2.5">
                              <Avatar name={comment.userName ?? "WORK+"} size="xs" />
                              <div className="min-w-0 flex-1 rounded-xl border border-white/[0.05] bg-white/[0.02] px-3 py-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-[11.5px] font-medium text-white/80">{comment.userName}</span>
                                  {comment.userJobTitle && <span className="text-[9.5px] text-white/30">{comment.userJobTitle}</span>}
                                  <span className="text-[9.5px] text-white/25">{formatTime(comment.createdAt)}</span>
                                </div>
                                <p className="mt-1 text-[12px] leading-relaxed text-white/55">{comment.body}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            void sendComment(item);
                          }}
                          className="mt-3 flex items-center gap-2"
                        >
                          <input
                            className="input h-9 py-0 text-[12px]"
                            value={commentDraft[item.id] ?? ""}
                            onChange={(e) => setCommentDraft((prev) => ({ ...prev, [item.id]: e.target.value }))}
                            placeholder={t("comms.commentPlaceholder")}
                          />
                          <button type="submit" disabled={sendingComment === item.id || !(commentDraft[item.id] ?? "").trim()} className="btn-primary btn-sm shrink-0">
                            <Send size={12} /> {t("comms.commentSend")}
                          </button>
                        </form>
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-4 xl:col-span-4">
          <Card className="p-5">
            <SectionHeading title={t("comms.departments")} hint={t("comms.departmentsHint")} />
            <div className="mt-4 space-y-2">
              {departments.length === 0 && <div className="rounded-xl border border-dashed border-white/10 px-3 py-5 text-center text-[11.5px] text-white/30">{t("comms.noDepartments")}</div>}
              {departments.map((dep) => (
                <div key={dep.id} className="flex items-center gap-2.5 rounded-xl border border-white/[0.05] bg-white/[0.02] px-3 py-2.5">
                  <span className="h-7 w-1 rounded-full" style={{ backgroundColor: dep.color }} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12px] font-medium text-white/80">{dep.name}</div>
                    <div className="truncate text-[10px] text-white/35">{dep.headName || t("company.noHead")}</div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] text-white/30">
                    <Users size={10} /> {dep.memberCount ?? 0}
                  </span>
                </div>
              ))}
            </div>
            <Link to="/app/company?tab=departments" className="btn-soft mt-4 w-full">
              {t("company.manageDepartments")}
            </Link>
          </Card>

          {pinned.length > 0 && (
            <Card className="p-5">
              <SectionHeading title={t("comms.pinnedTitle")} />
              <div className="mt-3 space-y-2">
                {pinned.map((item) => (
                  <div key={item.id} className="flex items-start gap-2.5 rounded-xl border border-amber-400/15 bg-amber-500/[0.05] px-3 py-2.5">
                    <Pin size={12} className="mt-0.5 shrink-0 text-amber-300" />
                    <div className="min-w-0">
                      <div className="truncate text-[11.5px] font-medium text-white/80">{item.title}</div>
                      <div className="truncate text-[10px] text-white/35">{item.authorName}</div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          <Card className="p-5">
            <SectionHeading
              title={t("comms.quickDirectory")}
              action={<Link to="/app/members" className="text-[11px] font-medium text-brand-300 hover:text-brand-200">{t("comms.viewAll")}</Link>}
            />
            <div className="mt-4 space-y-2">
              {directory.map((member) => (
                <div key={member.id} className="flex items-center gap-2.5">
                  <Avatar name={member.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[11.5px] font-medium text-white/75">{member.name}</div>
                    <div className="truncate text-[10px] text-white/30">{member.jobTitle || member.role}</div>
                  </div>
                  {member.departmentName && (
                    <span className="truncate rounded-full bg-white/[0.05] px-2 py-0.5 text-[9px] text-white/45">{member.departmentName}</span>
                  )}
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <CreateAnnouncementModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        workspaceId={ws.id}
        departments={departments}
        onCreated={async () => {
          setCreateOpen(false);
          setNotice(t("comms.created"));
          await load();
        }}
      />
    </div>
  );
}

function CreateAnnouncementModal({
  open,
  onClose,
  workspaceId,
  departments,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  workspaceId: string;
  departments: Department[];
  onCreated: () => Promise<void>;
}) {
  const { t } = useT();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState("ALL");
  const [pinned, setPinned] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setTitle("");
    setBody("");
    setAudience("ALL");
    setPinned(false);
    setError(null);
  }, [open]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.post(`/api/v1/workspaces/${workspaceId}/announcements`, { title, body, audience, pinned });
      await onCreated();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t("comms.errorSave"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t("comms.new")}
      description={t("comms.subtitle")}
      wide
      footer={
        <>
          <button type="button" onClick={onClose} className="btn-ghost">{t("common.cancel")}</button>
          <button type="submit" form="announcement-form" disabled={saving} className="btn-primary">
            <Megaphone size={14} /> {saving ? t("comms.form.publishing") : t("comms.form.publish")}
          </button>
        </>
      }
    >
      <form id="announcement-form" onSubmit={submit} className="space-y-4">
        {error && <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.08] px-3.5 py-2.5 text-[12px] text-rose-200/90">{error}</div>}
        <label className="block">
          <span className="label">{t("comms.form.title")} *</span>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t("comms.form.titlePh")} required autoFocus />
        </label>
        <label className="block">
          <span className="label">{t("comms.form.body")} *</span>
          <textarea className="input min-h-[130px] resize-none" value={body} onChange={(e) => setBody(e.target.value)} placeholder={t("comms.form.bodyPh")} required />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="label">{t("comms.audience")}</span>
            <select className="select" value={audience} onChange={(e) => setAudience(e.target.value)}>
              <option value="ALL">{t("comms.audienceAll")}</option>
              {departments.map((dep) => <option key={dep.id} value={dep.id}>{dep.name}</option>)}
            </select>
          </label>
          <label className="flex items-end gap-2.5 pb-2.5">
            <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} className="h-4 w-4 rounded border-white/20 bg-white/[0.04]" />
            <span className="text-[12px] text-white/60">{t("comms.form.pinned")}</span>
          </label>
        </div>
      </form>
    </Modal>
  );
}
