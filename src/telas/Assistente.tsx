import { useRef, useState } from "react";
import { Check, Sparkles, TriangleAlert } from "lucide-react";
import { btn, btnPrim, campo, Cartao, Modal, Selo } from "../components/Ui";
import { cols, destinatarios, type Dados } from "../lib/dados";
import { escrever, notaEntrega, rodape, textoEmail } from "../lib/redator";
import { SEGMENTOS, type Bloco } from "../lib/tipos";
import { redigirEmail } from "../lib/ia";

function Previa({ nome, assunto, pre, blocos, rod, celular }: { nome: string; assunto: string; pre: string; blocos: Bloco[]; rod: string; celular: boolean }) {
  return (
    <div className={`mx-auto overflow-hidden border-4 border-stone-800 bg-white ${celular ? "w-64 max-w-full rounded-[2rem]" : "w-full rounded-lg"}`}>
      <div className="bg-stone-100 px-3 py-2 text-xs">
        <p className="font-semibold">{nome}</p>
        <p className="truncate">{assunto}</p>
        <p className="truncate text-stone-500">{pre}</p>
      </div>
      <div className="max-h-80 space-y-3 overflow-auto p-3 text-xs">
        {blocos.map((b, i) => (
          <div key={i}>
            <p className="font-semibold">{b.titulo.replace("{{nome}}", "Maria")}</p>
            <p className="text-stone-600">{b.texto}</p>
            {b.botao && <span className="mt-1 inline-block rounded bg-emerald-700 px-3 py-1.5 text-white">{b.botao}</span>}
          </div>
        ))}
        <p className="border-t pt-2 text-[10px] text-stone-400">{rod}</p>
      </div>
    </div>
  );
}

export default function Assistente({ dados, onFechar, onSalvo, irAjustes }: { dados: Dados; onFechar: () => void; onSalvo: () => void; irAjustes: () => void }) {
  const { ajustes, ofertas, contatos } = dados;
  const [passo, setPasso] = useState(1);
  const [nome, setNome] = useState("");
  const [objetivo, setObjetivo] = useState("");
  const [ofertaId, setOfertaId] = useState(ofertas[0]?.id ?? "");
  const [segmento, setSegmento] = useState("todos");
  const [assuntos, setAssuntos] = useState<string[]>([]);
  const [assunto, setAssunto] = useState("");
  const [pre, setPre] = useState("");
  const [blocos, setBlocos] = useState<Bloco[]>([]);
  const [celular, setCelular] = useState(true);
  const [aprovador, setAprovador] = useState("");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [gerando, setGerando] = useState(false);
  const salvoId = useRef("");

  const dest = destinatarios(contatos, segmento);
  const nota = notaEntrega(assunto, blocos, ajustes.palavras_proibidas);
  const rod = rodape(ajustes);
  const dentroTeto = dest.length <= ajustes.teto;

  function gerar() {
    const r = escrever(ajustes, ofertas.find((o) => o.id === ofertaId), objetivo.trim());
    setAssuntos(r.assuntos);
    setAssunto(r.assuntos[0]);
    setPre(r.pre);
    setBlocos(r.blocos);
  }

  async function gerarIA() {
    if (gerando) return;
    setGerando(true); setErro("");
    try { const r = await redigirEmail(ajustes, ofertas.find(o => o.id === ofertaId), objetivo); setAssuntos(r.assuntos); setAssunto(r.assuntos[0]); setPre(r.pre); setBlocos(r.blocos); }
    catch (e) { setErro(e instanceof Error ? e.message : "Não consegui gerar. Seu texto foi mantido."); }
    finally { setGerando(false); }
  }

  function avancar() {
    setErro("");
    if (passo === 1) {
      if (!nome.trim() || !objetivo.trim()) return setErro("Dê um nome e escreva o objetivo da campanha.");
      if (!blocos.length) gerar();
    }
    if (passo === 2 && (!assunto.trim() || !blocos.length)) return setErro("Escreva o assunto e o conteúdo.");
    setPasso(passo + 1);
  }

  async function salvar(aprovar: boolean) {
    if (aprovar && !aprovador.trim()) return setErro("Digite seu nome para registrar quem aprovou.");
    setSalvando(true);
    try {
      const dadosCampanha = {
        nome: nome.trim(), objetivo, oferta_id: ofertaId || undefined, segmento, assunto, pre_cabecalho: pre, blocos,
        status: aprovar ? "agendada" as const : "rascunho" as const,
        aprovada_por: aprovar ? aprovador.trim() : undefined,
        aprovada_em: aprovar ? new Date().toISOString() : undefined,
        nota: nota.nota, enviados: 0, aberturas: 0, cliques: 0, descadastros: 0,
        exemplo: false,
      };
      if (salvoId.current) await cols.campanhas.atualizar(salvoId.current, dadosCampanha);
      else salvoId.current = (await cols.campanhas.criar(dadosCampanha)).id;
      await onSalvo();
    } catch {
      setErro("Não deu para salvar. Tente de novo.");
      setSalvando(false);
    }
  }

  const setBloco = (i: number, k: keyof Bloco, v: string) => setBlocos(blocos.map((b, j) => (j === i ? { ...b, [k]: v } : b)));
  const teste = `mailto:${ajustes.contato}?subject=${encodeURIComponent("[TESTE] " + assunto)}&body=${encodeURIComponent(textoEmail(ajustes, blocos))}`;
  const check: [string, boolean][] = [
    ["Domínio de envio verificado", ajustes.dominio_verificado],
    ["Rodapé fixo com descadastro incluído", true],
    [`Só quem aceitou receber (${dest.length} pessoas)`, dest.length > 0],
    [`Dentro do teto de hoje (${ajustes.teto})`, dentroTeto],
  ];

  return (
    <Modal titulo={`Nova campanha · passo ${passo} de 4`} onFechar={onFechar}>
      <div className="space-y-4">
        {passo === 1 && (
          <>
            <input className={campo} placeholder="Nome da campanha" value={nome} onChange={(e) => setNome(e.target.value)} />
            <textarea className={`${campo} py-2`} rows={3} placeholder="Qual é o objetivo? Ex.: Apresentar o kit para quem ainda não comprou" value={objetivo} onChange={(e) => setObjetivo(e.target.value)} />
            <select className={campo} value={ofertaId} onChange={(e) => setOfertaId(e.target.value)}>
              <option value="">Sem oferta específica</option>
              {ofertas.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
            </select>
            <select className={campo} value={segmento} onChange={(e) => setSegmento(e.target.value)}>
              {SEGMENTOS.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}
            </select>
            <p className="text-xs text-stone-500">Público: {destinatarios(contatos, segmento).length} pessoas com aceite.</p>
          </>
        )}

        {passo === 2 && (
          <>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-stone-500">Use a geração local ou peça uma redação pela API configurada. Revise preços, prazos e promessas antes de aprovar.</p>
              <button className={btn} onClick={gerar}><Sparkles size={16} /> Reescrever</button>
            </div>
            <div className="flex flex-wrap gap-2">
              <button className={btn} disabled={gerando} onClick={gerarIA}>{gerando ? "Gerando..." : "Gerar com IA"}</button>
              <button className={btn} onClick={irAjustes}>Configurar API</button>
            </div>
            <div className="space-y-1">
              {assuntos.map((a) => (
                <label key={a} className="flex min-h-11 items-center gap-2 rounded-xl border border-stone-300 bg-white px-3 text-sm">
                  <input type="radio" checked={assunto === a} onChange={() => setAssunto(a)} /> {a}
                </label>
              ))}
            </div>
            <input className={campo} value={assunto} onChange={(e) => setAssunto(e.target.value)} placeholder="Assunto" />
            <input className={campo} value={pre} onChange={(e) => setPre(e.target.value)} placeholder="Pré-cabeçalho" />
            {blocos.map((b, i) => (
              <Cartao key={i} className="space-y-2">
                <input className={campo} value={b.titulo} onChange={(e) => setBloco(i, "titulo", e.target.value)} />
                <textarea className={`${campo} py-2`} rows={3} value={b.texto} onChange={(e) => setBloco(i, "texto", e.target.value)} />
                <input className={campo} placeholder="Texto do botão (opcional)" value={b.botao ?? ""} onChange={(e) => setBloco(i, "botao", e.target.value)} />
              </Cartao>
            ))}
          </>
        )}

        {passo === 3 && (
          <>
            <div className="flex flex-wrap gap-2">
              <button className={celular ? btnPrim : btn} onClick={() => setCelular(true)}>Celular</button>
              <button className={!celular ? btnPrim : btn} onClick={() => setCelular(false)}>Computador</button>
              <a className={`${btn} ml-auto`} href={teste}>Mandar teste pra mim</a>
            </div>
            <Previa nome={ajustes.nome} assunto={assunto} pre={pre} blocos={blocos} rod={rod} celular={celular} />
            <Cartao>
              <div className="flex items-center gap-2">
                <p className="font-semibold">Nota de entrega: {nota.nota}/10</p>
                <Selo tom={nota.nota >= 8 ? "verde" : nota.nota >= 5 ? "amarelo" : "vermelho"}>{nota.nota >= 8 ? "Boa" : "Revise"}</Selo>
              </div>
              {nota.avisos.length === 0 ? <p className="mt-1 text-sm text-stone-600">Nada que chame atenção do spam.</p> : (
                <ul className="mt-1 list-disc pl-5 text-sm text-amber-800">{nota.avisos.map((a) => <li key={a}>{a}</li>)}</ul>
              )}
            </Cartao>
          </>
        )}

        {passo === 4 && (
          <>
            <ul className="space-y-2">
              {check.map(([t, ok]) => (
                <li key={t} className="flex items-center gap-2 text-sm">
                  {ok ? <Check size={18} className="text-emerald-700" /> : <TriangleAlert size={18} className="text-red-600" />} {t}
                </li>
              ))}
            </ul>
            {!ajustes.dominio_verificado && <p className="text-sm text-red-600">Aprovação travada: confirme o domínio em Ajustes.</p>}
            {!dentroTeto && <p className="text-sm text-amber-700">Passa do teto: hoje vão {ajustes.teto} e o restante fica para o dia seguinte.</p>}
            <input className={campo} placeholder="Seu nome (quem aprova)" value={aprovador} onChange={(e) => setAprovador(e.target.value)} />
            <p className="text-xs text-stone-500">Ao aprovar, a campanha entra na fila de envio. O disparo é feito por você, pela sua ferramenta de e-mail.</p>
          </>
        )}

        {erro && <p className="text-sm text-red-600">{erro}</p>}
        <div className="flex flex-wrap justify-between gap-2">
          <button className={btn} onClick={() => (passo === 1 ? onFechar() : setPasso(passo - 1))}>{passo === 1 ? "Cancelar" : "Voltar"}</button>
          <div className="flex flex-wrap gap-2">
            {passo >= 3 && <button className={btn} disabled={salvando} onClick={() => salvar(false)}>Salvar rascunho</button>}
            {passo < 4 ? (
              <button className={btnPrim} onClick={avancar}>Continuar</button>
            ) : (
              <button className={btnPrim} disabled={salvando || !ajustes.dominio_verificado || dest.length === 0} onClick={() => salvar(true)}>Aprovar e agendar</button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
