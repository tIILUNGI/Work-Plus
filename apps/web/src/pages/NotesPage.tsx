import { useEffect, useMemo, useState } from "react";
import { Download, FileText, Plus, Trash2, Upload, Wand2, BarChart3 } from "lucide-react";
import { useT } from "../i18n";
import { Badge, Card, EmptyState, Modal, PageHeader, cn } from "../components/ui";

type Note = { id: string; title: string; content: string; createdAt: string; updatedAt: string };
type Report = {
  wordCount: number;
  lineCount: number;
  actionItems: string[];
  dates: string[];
  people: string[];
  numbers: string[];
  topWords: { word: string; count: number }[];
  summary: string;
};

const KEY = "workplus_notes_v1";
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
const now = () => new Date().toISOString();
function load(): Note[] { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } }
function save(items: Note[]) { localStorage.setItem(KEY, JSON.stringify(items)); }

function analyze(text: string): Report {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const words = text.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}'-]*/gu) || [];
  const stop = new Set(["de","da","do","das","dos","e","a","o","os","as","em","para","com","um","uma","que","no","na","nos","nas","por","se","ao","à","às","aos","the","and","to","of","in","for","on","is","it","with","at","by","an","be","this","that"]);
  const freq = new Map<string, number>();
  for (const w of words) { if (w.length < 3 || stop.has(w)) continue; freq.set(w, (freq.get(w) || 0) + 1); }
  const topWords = [...freq.entries()].sort((a,b)=>b[1]-a[1]).slice(0,8).map(([word,count])=>({word,count}));
  const actionItems = lines.filter((l) => /^(?:[-*]|\d+[.)]|acao:|ação:|action:|todo:|task:)/i.test(l) || /\b(fazer|enviar|rever|agendar|confirmar|criar|definir|follow ?up|send|review|schedule|prepare)\b/i.test(l)).slice(0, 12);
  const dateRe = /\b(\d{1,2}[\/.-]\d{1,2}(?:[\/.-]\d{2,4})?|\d{4}-\d{2}-\d{2}|(?:jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)[a-z]*\s+\d{1,2})\b/gi;
  const dates = Array.from(new Set((text.match(dateRe) || []).map((d)=>d.trim()))).slice(0, 10);
  const people = Array.from(new Set(lines.flatMap((l) => {
    const m = l.match(/\b([A-ZÁÀÂÃÉÊÍÓÔÕÚÇ][a-záàâãéêíóôõúç]+(?:\s+[A-ZÁÀÂÃÉÊÍÓÔÕÚÇ][a-záàâãéêíóôõúç]+){0,2})\b/g);
    return m || [];
  }))).slice(0, 10);
  const numbers = Array.from(new Set((text.match(/\b\d+(?:[.,]\d+)?%?\b/g) || []))).slice(0, 12);
  const summary = lines.slice(0, 3).join(" ").slice(0, 320) || "Sem conteúdo suficiente para resumo.";
  return { wordCount: words.length, lineCount: lines.length, actionItems, dates, people, numbers, topWords, summary };
}

function download(name: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

function exportCsv(note: Note, report: Report) {
  const rows = [
    ["Nota", note.title],
    ["Criada em", note.createdAt],
    ["Palavras", String(report.wordCount)],
    ["Linhas", String(report.lineCount)],
    ["Resumo", report.summary],
    [],
    ["Itens de ação"],
    ...report.actionItems.map((i) => [i]),
    [],
    ["Datas"],
    ...report.dates.map((d) => [d]),
    [],
    ["Pessoas mencionadas"],
    ...report.people.map((p) => [p]),
    [],
    ["Métricas/Números"],
    ...report.numbers.map((n) => [n]),
  ];
  const csv = rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g,'""')}"`).join(",")).join("\n");
  download(`${slug(note.title)}.csv`, "\uFEFF" + csv, "text/csv;charset=utf-8;");
}

function slug(s: string) { return (s || "nota").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "nota"; }

function escapeHtml(s: string) { return s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }

function exportPdf(note: Note, report: Report) {
  // Simple printable report (user can Save as PDF). Also works as a real download flow.
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(note.title)}</title>
  <style>body{font-family:Arial,sans-serif;margin:40px;color:#111;line-height:1.45}h1{margin:0 0 6px 0} .muted{color:#555;font-size:12px} .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:20px 0} .card{border:1px solid #ddd;border-radius:10px;padding:12px} .k{font-size:11px;color:#666} .v{font-size:22px;font-weight:700} h2{font-size:15px;margin:20px 0 8px} ul{margin:6px 0 0 18px} .tag{display:inline-block;border:1px solid #ddd;border-radius:999px;padding:3px 8px;margin:3px 6px 0 0;font-size:12px}</style></head>
  <body>
    <h1>${escapeHtml(note.title)}</h1>
    <div class="muted">WORK+ • Relatório de anotação • ${new Date(note.createdAt).toLocaleString()}</div>
    <div class="grid">
      <div class="card"><div class="k">Palavras</div><div class="v">${report.wordCount}</div></div>
      <div class="card"><div class="k">Linhas</div><div class="v">${report.lineCount}</div></div>
      <div class="card"><div class="k">Ações</div><div class="v">${report.actionItems.length}</div></div>
      <div class="card"><div class="k">Datas</div><div class="v">${report.dates.length}</div></div>
    </div>
    <h2>Resumo</h2><p>${escapeHtml(report.summary)}</p>
    <h2>Itens de ação</h2>${report.actionItems.length ? `<ul>${report.actionItems.map(i=>`<li>${escapeHtml(i)}</li>`).join("")}</ul>` : "<p class='muted'>Nenhum item de ação identificado.</p>"}
    <h2>Datas / Prazos</h2>${report.dates.length ? `<p>${report.dates.map(d=>`<span class="tag">${escapeHtml(d)}</span>`).join("")}</p>` : "<p class='muted'>Nenhuma data identificada.</p>"}
    <h2>Pessoas mencionadas</h2>${report.people.length ? `<p>${report.people.map(p=>`<span class="tag">${escapeHtml(p)}</span>`).join("")}</p>` : "<p class='muted'>Nenhuma pessoa identificada.</p>"}
    <h2>Palavras-chave</h2>${report.topWords.length ? `<p>${report.topWords.map(w=>`<span class="tag">${escapeHtml(w.word)} (${w.count})</span>`).join("")}</p>` : "<p class='muted'>Sem palavras-chave.</p>"}
    <h2>Conteúdo da anotação</h2><pre style="white-space:pre-wrap;border:1px solid #eee;border-radius:10px;padding:14px;background:#fafafa">${escapeHtml(note.content)}</pre>
    <script>window.onload=()=>{window.print();}</script>
  </body></html>`;
  const w = window.open("", "_blank");
  if (w) { w.document.write(html); w.document.close(); }
  else { download(`${slug(note.title)}.html`, html, "text/html;charset=utf-8;"); }
}

export function NotesPage() {
  const { t } = useT();
  const [notes, setNotes] = useState<Note[]>(() => load());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => { save(notes); }, [notes]);
  useEffect(() => { if (!selectedId && notes[0]) setSelectedId(notes[0].id); }, [notes, selectedId]);

  const selected = notes.find((n) => n.id === selectedId) || null;
  const report = useMemo(() => (selected ? analyze(selected.content) : null), [selected?.content, selected?.id]);
  const filtered = notes.filter((n) => !query.trim() || (n.title + " " + n.content).toLowerCase().includes(query.toLowerCase()));

  function createNote() {
    if (!title.trim()) return;
    const note: Note = { id: uid(), title: title.trim(), content: content.trim(), createdAt: now(), updatedAt: now() };
    setNotes((prev) => [note, ...prev]);
    setSelectedId(note.id);
    setTitle(""); setContent(""); setOpen(false);
  }

  async function importFile(file: File | null) {
    if (!file) return;
    const text = await file.text();
    const note: Note = { id: uid(), title: file.name.replace(/\.[^.]+$/, ""), content: text, createdAt: now(), updatedAt: now() };
    setNotes((prev) => [note, ...prev]);
    setSelectedId(note.id);
  }

  function removeNote(id: string) {
    setNotes((prev) => prev.filter((n) => n.id !== id));
    if (selectedId === id) setSelectedId(null);
  }

  function updateSelected(patch: Partial<Note>) {
    if (!selected) return;
    setNotes((prev) => prev.map((n) => n.id === selected.id ? { ...n, ...patch, updatedAt: now() } : n));
  }

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Insights"
        title="Anotações & Relatórios"
        subtitle="Transforme anotações de reuniões em relatórios, métricas e itens de ação. Importe texto/documentos e exporte em CSV ou PDF."
        actions={
          <div className="flex items-center gap-2">
            <label className="btn-outline cursor-pointer">
              <Upload size={15} /> Importar
              <input type="file" accept=".txt,.md,.csv,.log" className="hidden" onChange={(e)=>{ void importFile(e.target.files?.[0]||null); e.currentTarget.value=""; }} />
            </label>
            <button onClick={() => setOpen(true)} className="btn-primary"><Plus size={15} /> Nova anotação</button>
          </div>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
        <Card className="p-4 min-w-0">
          <div className="mb-3">
            <input className="input" placeholder="Pesquisar anotações..." value={query} onChange={(e)=>setQuery(e.target.value)} />
          </div>
          <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
            {filtered.length === 0 ? <div className="text-[12px] text-white/35 py-6 text-center">Sem anotações.</div> : filtered.map((n) => (
              <button key={n.id} onClick={()=>setSelectedId(n.id)} className={cn("w-full text-left rounded-xl border px-3 py-3 transition", selectedId===n.id ? "border-brand-400/30 bg-brand-500/[0.08]" : "border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.04]")}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-medium text-white/85">{n.title}</div>
                    <div className="mt-1 text-[10px] text-white/30">{new Date(n.updatedAt).toLocaleString()}</div>
                  </div>
                  <FileText size={14} className="mt-0.5 shrink-0 text-white/25" />
                </div>
              </button>
            ))}
          </div>
        </Card>

        <div className="space-y-4 min-w-0">
          {!selected || !report ? (
            <EmptyState title="Sem anotação selecionada" description="Crie uma anotação ou importe um documento para gerar relatório e métricas." action={<button onClick={()=>setOpen(true)} className="btn-primary"><Plus size={15}/>Nova anotação</button>} />
          ) : (
            <>
              <Card className="p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="kicker">Anotação</div>
                    <input className="mt-2 w-full bg-transparent text-xl font-semibold text-white outline-none" value={selected.title} onChange={(e)=>updateSelected({title:e.target.value})} />
                    <div className="mt-1 text-[11px] text-white/30">Atualizado {new Date(selected.updatedAt).toLocaleString()}</div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button onClick={()=>exportCsv(selected, report)} className="btn-outline btn-sm"><Download size={14}/>CSV</button>
                    <button onClick={()=>exportPdf(selected, report)} className="btn-outline btn-sm"><Download size={14}/>PDF</button>
                    <button onClick={()=>removeNote(selected.id)} className="btn-ghost btn-sm text-rose-300"><Trash2 size={14}/>Remover</button>
                  </div>
                </div>
                <textarea className="input mt-4 min-h-[180px]" value={selected.content} onChange={(e)=>updateSelected({content:e.target.value})} placeholder="Escreva ou cole aqui as anotações da reunião..." />
              </Card>

              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  { label: "Palavras", value: report.wordCount },
                  { label: "Linhas", value: report.lineCount },
                  { label: "Itens de ação", value: report.actionItems.length },
                  { label: "Datas encontradas", value: report.dates.length },
                ].map((m) => (
                  <Card key={m.label} className="p-4">
                    <div className="text-[11px] text-white/40">{m.label}</div>
                    <div className="mt-1 text-2xl font-semibold text-white">{m.value}</div>
                  </Card>
                ))}
              </div>

              <div className="grid gap-4 xl:grid-cols-2">
                <Card className="p-5">
                  <div className="flex items-center gap-2 text-[13px] font-semibold text-white"><BarChart3 size={15} className="text-brand-300"/>Resumo & métricas</div>
                  <p className="mt-3 text-[13px] leading-relaxed text-white/60">{report.summary}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {report.topWords.map((w) => <Badge key={w.word} tone="blue">{w.word} · {w.count}</Badge>)}
                    {report.topWords.length === 0 && <span className="text-[12px] text-white/30">Sem palavras-chave ainda.</span>}
                  </div>
                </Card>

                <Card className="p-5">
                  <div className="flex items-center gap-2 text-[13px] font-semibold text-white"><Wand2 size={15} className="text-brand-300"/>Itens de ação</div>
                  <div className="mt-3 space-y-2">
                    {report.actionItems.length === 0 ? <p className="text-[12px] text-white/35">Nenhum item de ação identificado.</p> : report.actionItems.map((it, i) => (
                      <div key={i} className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-[12px] text-white/70">{it}</div>
                    ))}
                  </div>
                </Card>
              </div>

              <div className="grid gap-4 xl:grid-cols-2">
                <Card className="p-5">
                  <div className="text-[13px] font-semibold text-white">Datas / prazos</div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {report.dates.length ? report.dates.map((d)=><Badge key={d} tone="amber">{d}</Badge>) : <span className="text-[12px] text-white/35">Nenhuma data identificada.</span>}
                  </div>
                </Card>
                <Card className="p-5">
                  <div className="text-[13px] font-semibold text-white">Pessoas mencionadas</div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {report.people.length ? report.people.map((p)=><Badge key={p} tone="violet">{p}</Badge>) : <span className="text-[12px] text-white/35">Nenhuma pessoa identificada.</span>}
                  </div>
                </Card>
              </div>
            </>
          )}
        </div>
      </div>

      <Modal open={open} onClose={()=>setOpen(false)} title="Nova anotação" description="Cole anotações de reunião ou escreva um resumo. Depois o WORK+ gera métricas e relatório." footer={<><button className="btn-ghost" onClick={()=>setOpen(false)}>Cancelar</button><button className="btn-primary" onClick={createNote}>Guardar anotação</button></>}>
        <div className="space-y-4">
          <label className="block"><span className="label">Título</span><input className="input" value={title} onChange={(e)=>setTitle(e.target.value)} placeholder="Ex.: Reunião semanal de produto" /></label>
          <label className="block"><span className="label">Conteúdo</span><textarea className="input min-h-[180px]" value={content} onChange={(e)=>setContent(e.target.value)} placeholder="Cole aqui as notas..." /></label>
        </div>
      </Modal>
    </div>
  );
}
