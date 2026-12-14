import { useEffect, useMemo, useRef, useState } from "react";
import { Hash, MessageCircle, Send, Users } from "lucide-react";
import { useAuthStore } from "../stores/auth";
import { api, ApiRequestError } from "../services/api";
import { useT } from "../i18n";
import { Avatar, Card, EmptyState, cn } from "../components/ui";
import type { Member } from "../types/company";

type Chat = {
  id: string;
  type: "general" | "department" | "direct";
  name: string;
  displayName?: string;
  departmentId?: string | null;
  memberIds: string[];
  lastMessage?: { body: string; authorName: string; createdAt: string } | null;
  updatedAt?: string;
};
type Msg = { id: string; chatId: string; authorId: string; authorName: string; body: string; createdAt: string };

function fmtTime(iso: string, locale: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
}
function fmtDay(iso: string, locale: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(locale, { day: "2-digit", month: "short" });
}

export function ChatPage() {
  const { t, locale } = useT();
  const ws = useAuthStore((s) => s.workspaces.find((w) => w.isDefault) ?? s.workspaces[0]);
  const me = useAuthStore((s) => s.user);
  const [chats, setChats] = useState<Chat[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [query, setQuery] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [newMemberId, setNewMemberId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const active = chats.find((c) => c.id === activeId) ?? null;

  async function loadChats(selectFirst = false) {
    if (!ws) return;
    const list = await api.get<Chat[]>(`/api/v1/workspaces/${ws.id}/chats`);
    setChats(list);
    if (selectFirst && !activeId && list[0]) setActiveId(list[0].id);
    if (activeId && !list.some((c) => c.id === activeId) && list[0]) setActiveId(list[0].id);
  }

  async function loadMessages(chatId: string) {
    const list = await api.get<Msg[]>(`/api/v1/chats/${chatId}/messages`);
    setMessages(list);
  }

  useEffect(() => {
    if (!ws) return;
    setLoading(true);
    Promise.all([
      api.get<Chat[]>(`/api/v1/workspaces/${ws.id}/chats`),
      api.get<Member[]>(`/api/v1/workspaces/${ws.id}/members`).catch(() => [] as Member[]),
    ])
      .then(([c, m]) => {
        setChats(c);
        setMembers(m);
        if (!activeId && c[0]) setActiveId(c[0].id);
      })
      .catch((e) => setError(e instanceof ApiRequestError ? e.message : String(e)))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ws?.id]);

  useEffect(() => {
    if (!activeId) { setMessages([]); return; }
    void loadMessages(activeId).catch(() => setMessages([]));
  }, [activeId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, activeId]);

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    const body = text.trim();
    if (!body || !activeId || sending) return;
    setSending(true);
    setError(null);
    try {
      const msg = await api.post<Msg>(`/api/v1/chats/${activeId}/messages`, { body });
      setMessages((prev) => [...prev, msg]);
      setText("");
      await loadChats(false);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t("common.error"));
    } finally {
      setSending(false);
    }
  }

  async function startDirect() {
    if (!ws || !newMemberId) return;
    setError(null);
    try {
      const chat = await api.post<Chat>(`/api/v1/workspaces/${ws.id}/chats/direct`, { memberId: newMemberId });
      await loadChats(false);
      setActiveId(chat.id);
      setShowNew(false);
      setNewMemberId("");
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t("common.error"));
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return chats;
    return chats.filter((c) => (c.displayName || c.name || "").toLowerCase().includes(q));
  }, [chats, query]);

  const general = filtered.filter((c) => c.type === "general");
  const departments = filtered.filter((c) => c.type === "department");
  const directs = filtered.filter((c) => c.type === "direct");
  const directOptions = members.filter((m) => m.id !== me?.id);

  function chatLabel(c: Chat) {
    if (c.type === "general") return t("chat.general");
    return c.displayName || c.name;
  }

  function ChatRow({ c }: { c: Chat }) {
    const label = chatLabel(c);
    const activeRow = c.id === activeId;
    return (
      <button
        type="button"
        onClick={() => setActiveId(c.id)}
        className={cn(
          "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition",
          activeRow ? "bg-brand-500/15 text-white" : "text-white/70 hover:bg-white/[0.04] hover:text-white",
        )}
      >
        <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", activeRow ? "bg-brand-500/20 text-brand-200" : "bg-white/[0.05] text-white/45")}>
          {c.type === "direct" ? <Avatar name={label} size="xs" /> : c.type === "department" ? <Users size={15} /> : <Hash size={15} />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[13px] font-medium">{label}</span>
            {c.lastMessage?.createdAt && <span className="shrink-0 text-[10px] text-white/25">{fmtDay(c.lastMessage.createdAt, locale)}</span>}
          </div>
          <div className="truncate text-[11px] text-white/35">
            {c.lastMessage ? `${c.lastMessage.authorName.split(" ")[0]}: ${c.lastMessage.body}` : t("chat.noMessages")}
          </div>
        </div>
      </button>
    );
  }

  if (!ws) return null;

  return (
    <div className="space-y-5">
      <div>
        <div className="kicker">{t("chat.kicker")}</div>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white">{t("chat.title")}</h1>
        <p className="mt-1 text-[13px] text-white/45">{t("chat.subtitle")}</p>
      </div>

      {error && <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.07] px-4 py-3 text-[12.5px] text-rose-200/80">{error}</div>}

      <div className="grid min-h-[68vh] gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
        <Card className="flex min-h-0 flex-col p-3">
          <div className="px-1 pb-3">
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("chat.search")} className="input h-9 py-1.5 text-[12px]" />
          </div>
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-1 pb-1">
            {loading ? (
              <div className="space-y-2">{[0,1,2,3].map((i)=><div key={i} className="h-12 animate-pulse rounded-xl bg-white/[0.04]" />)}</div>
            ) : (
              <>
                {general.length > 0 && <div><div className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/25">{t("chat.general")}</div><div className="space-y-1">{general.map((c)=><ChatRow key={c.id} c={c} />)}</div></div>}
                {departments.length > 0 && <div><div className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/25">{t("chat.departments")}</div><div className="space-y-1">{departments.map((c)=><ChatRow key={c.id} c={c} />)}</div></div>}
                <div>
                  <div className="mb-1 flex items-center justify-between px-2">
                    <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/25">{t("chat.direct")}</div>
                    <button type="button" onClick={()=>setShowNew((v)=>!v)} className="text-[10px] font-medium text-brand-300 hover:text-brand-200">{t("chat.newDirect")}</button>
                  </div>
                  {showNew && (
                    <div className="mb-2 space-y-2 rounded-xl border border-white/[0.07] bg-white/[0.02] p-2.5">
                      <select value={newMemberId} onChange={(e)=>setNewMemberId(e.target.value)} className="select h-9 py-1.5 text-[12px]">
                        <option value="">{t("chat.selectMember")}</option>
                        {directOptions.map((m)=><option key={m.id} value={m.id}>{m.name}</option>)}
                      </select>
                      <button type="button" onClick={()=>void startDirect()} disabled={!newMemberId} className="btn-primary h-8 w-full text-[11.5px] disabled:opacity-50">{t("chat.start")}</button>
                    </div>
                  )}
                  <div className="space-y-1">
                    {directs.map((c)=><ChatRow key={c.id} c={c} />)}
                    {directs.length === 0 && !showNew && <div className="px-2 py-2 text-[11px] text-white/25">{t("chat.noMessages")}</div>}
                  </div>
                </div>
              </>
            )}
          </div>
        </Card>

        <Card className="flex min-h-[420px] min-w-0 flex-col overflow-hidden">
          {!active ? (
            <div className="flex flex-1 items-center justify-center p-8">
              <EmptyState icon={MessageCircle} title={t("chat.emptyTitle")} description={t("chat.emptyDesc")} />
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 border-b border-white/[0.06] px-5 py-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500/15 text-brand-200">
                  {active.type === "direct" ? <Avatar name={chatLabel(active)} size="xs" /> : active.type === "department" ? <Users size={16} /> : <Hash size={16} />}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-[14px] font-semibold text-white">{chatLabel(active)}</div>
                  <div className="text-[11px] text-white/35">
                    {active.type === "direct" ? t("chat.direct") : t("chat.membersCount", { n: (active.memberIds || []).length || members.length })}
                  </div>
                </div>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
                {messages.length === 0 && (
                  <div className="flex h-full min-h-[220px] flex-col items-center justify-center text-center">
                    <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-white/[0.04] text-white/30"><MessageCircle size={20} /></div>
                    <div className="text-[13px] font-medium text-white/60">{t("chat.noMessages")}</div>
                    <div className="mt-1 text-[11.5px] text-white/30">{t("chat.noMessagesDesc")}</div>
                  </div>
                )}
                {messages.map((m, i) => {
                  const mine = m.authorId === me?.id;
                  const prev = messages[i - 1];
                  const showDay = !prev || fmtDay(prev.createdAt, locale) !== fmtDay(m.createdAt, locale);
                  return (
                    <div key={m.id}>
                      {showDay && <div className="my-3 flex justify-center"><span className="rounded-full bg-white/[0.05] px-2.5 py-1 text-[10px] text-white/30">{fmtDay(m.createdAt, locale)}</span></div>}
                      <div className={cn("flex", mine ? "justify-end" : "justify-start")}>
                        <div className={cn("max-w-[78%] rounded-2xl px-3.5 py-2.5", mine ? "bg-brand-500/20 text-white" : "bg-white/[0.05] text-white/85")}>
                          {!mine && <div className="mb-1 text-[10px] font-semibold text-brand-200/80">{m.authorName}</div>}
                          <div className="whitespace-pre-wrap break-words text-[13px] leading-relaxed">{m.body}</div>
                          <div className={cn("mt-1 text-[10px]", mine ? "text-white/35" : "text-white/25")}>{fmtTime(m.createdAt, locale)}</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              <form onSubmit={send} className="border-t border-white/[0.06] p-4">
                <div className="flex items-end gap-2">
                  <textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }}
                    placeholder={t("chat.placeholder")}
                    rows={1}
                    className="input min-h-[44px] flex-1 resize-none py-2.5"
                  />
                  <button type="submit" disabled={sending || !text.trim()} className="btn-primary h-11 shrink-0 px-4 disabled:opacity-50">
                    <Send size={15} /> <span className="hidden sm:inline">{t("chat.send")}</span>
                  </button>
                </div>
              </form>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
