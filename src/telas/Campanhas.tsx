import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { btn, btnPrim, Cartao, Confirmar, Selo, Vazio } from "../components/Ui";
import { cols, fmtData, type Dados } from "../lib/dados";
import type { Campanha, StatusCampanha } from "../lib/tipos";
import Assistente from "./Assistente";
import Fila from "./Fila";

const NOME: Record<StatusCampanha, string> = { rascunho: "Rascunho", aguardando_aprovacao: "Aguardando aprovação", agendada: "Na fila de envio", enviada: "Enviada" };
const TOM: Record<StatusCampanha, "cinza" | "amarelo" | "verde"> = { rascunho: "cinza", aguardando_aprovacao: "amarelo", agendada: "amarelo", enviada: "verde" };

export default function Campanhas({ dados, recarregar, irAjustes }: { dados: Dados; recarregar: () => Promise<void>; irAjustes: () => void }) {
  const [novo, setNovo] = useState(false);
  const [aberta, setAberta] = useState<string | null>(null);
  const [apagar, setApagar] = useState<Campanha | null>(null);
  const [aprovando, setAprovando] = useState<Campanha | null>(null);
  const [nome, setNome] = useState("");
  const [erro, setErro] = useState("");
  const sel = dados.campanhas.find((c) => c.id === aberta);

  async function aprovar() {
    if (!aprovando || !nome.trim()) return setErro("Digite seu nome.");
    if (!dados.ajustes.dominio_verificado) return setErro("Confirme o domínio em Ajustes antes de aprovar.");
    try {
      await cols.campanhas.atualizar(aprovando.id, { status: "agendada", aprovada_por: nome.trim(), aprovada_em: new Date().toISOString(), exemplo: false });
      setAprovando(null);
      setErro("");
      await recarregar();
    } catch {
      setErro("Não deu para aprovar.");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-stone-600">Nada sai sem a sua aprovação. O texto vem do redator, você revisa.</p>
        <button className={btnPrim} onClick={() => setNovo(true)}><Plus size={16} /> Nova campanha</button>
      </div>

      {dados.campanhas.length === 0 ? (
        <Vazio titulo="Nenhuma campanha ainda" texto="Crie a primeira em 4 passos: objetivo, texto, prévia e aprovação." />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="min-w-0 space-y-2">
            {dados.campanhas.map((c) => (
              <Cartao key={c.id} className={aberta === c.id ? "ring-2 ring-emerald-600" : ""}>
                <div className="flex items-start justify-between gap-2">
                  <button className="min-h-11 min-w-0 flex-1 text-left" onClick={() => setAberta(c.id)}>
                    <p className="font-semibold">{c.nome}</p>
                    <p className="truncate text-xs text-stone-500">{c.assunto}</p>
                  </button>
                  <Selo tom={TOM[c.status]}>{NOME[c.status]}</Selo>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-600">
                  <span>Enviados: {c.enviados}</span>
                  <span>Aberturas*: {c.aberturas}</span>
                  <span>Cliques: {c.cliques}</span>
                  <span>Descadastros: {c.descadastros}</span>
                </div>
                <div className="mt-2 flex justify-end gap-2">
                  {(c.status === "aguardando_aprovacao" || c.status === "rascunho") && (
                    <button className={btnPrim} onClick={() => { setAprovando(c); setNome(""); setErro(""); }}>Aprovar e agendar</button>
                  )}
                  <button className={btn} aria-label="Apagar campanha" onClick={() => setApagar(c)}><Trash2 size={16} /></button>
                </div>
              </Cartao>
            ))}
            <p className="text-xs text-stone-500">*Aberturas são aproximadas: o iPhone abre e-mail sozinho.</p>
          </div>

          <div>
            {!sel ? (
              <Vazio titulo="Escolha uma campanha" texto="Toque em uma campanha para ver os detalhes ou a fila de envio." />
            ) : sel.status === "agendada" ? (
              <Fila campanha={sel} dados={dados} onFeito={recarregar} />
            ) : (
              <Cartao className="space-y-2 text-sm">
                <h3 className="font-semibold">{sel.nome}</h3>
                <p><b>Assunto:</b> {sel.assunto}</p>
                <p><b>Objetivo:</b> {sel.objetivo}</p>
                <p><b>Nota de entrega:</b> {sel.nota ?? "-"}/10</p>
                {sel.aprovada_por && <p><b>Aprovada por:</b> {sel.aprovada_por} em {fmtData(sel.aprovada_em)}</p>}
                {sel.blocos.map((b, i) => (
                  <div key={i} className="rounded-xl bg-stone-50 p-3">
                    <p className="font-medium">{b.titulo}</p>
                    <p className="text-stone-600">{b.texto}</p>
                  </div>
                ))}
              </Cartao>
            )}
          </div>
        </div>
      )}

      {novo && <Assistente dados={dados} onFechar={() => setNovo(false)} onSalvo={async () => { setNovo(false); await recarregar(); }} irAjustes={() => { setNovo(false); irAjustes(); }} />}
      {apagar && (
        <Confirmar texto={`Apagar a campanha "${apagar.nome}"?`} onNao={() => setApagar(null)} onSim={async () => {
          const c = apagar; setApagar(null);
          try { await cols.campanhas.remover(c.id); setAberta(null); await recarregar(); } catch { setErro("Não deu para apagar."); }
        }} />
      )}
      {aprovando && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[calc(100dvh-2rem)] w-full max-w-sm space-y-3 overflow-y-auto rounded-2xl bg-white p-5">
            <p className="font-semibold">Aprovar "{aprovando.nome}"</p>
            <p className="text-sm text-stone-600">Assunto: {aprovando.assunto}</p>
            <input className="min-h-11 w-full rounded-xl border border-stone-300 px-3 text-sm" placeholder="Seu nome" value={nome} onChange={(e) => setNome(e.target.value)} />
            {erro && <p className="text-sm text-red-600">{erro}</p>}
            <div className="flex justify-end gap-2">
              <button className={btn} onClick={() => setAprovando(null)}>Cancelar</button>
              <button className={btnPrim} onClick={aprovar}>Aprovar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
