import { useState } from "react";
import { Copy, Mail } from "lucide-react";
import { btn, btnPrim, Cartao, Confirmar } from "../components/Ui";
import { cols, destinatarios, fmtData, type Dados } from "../lib/dados";
import { textoEmail } from "../lib/redator";
import type { Campanha } from "../lib/tipos";

export default function Fila({ campanha: c, dados, onFeito }: { campanha: Campanha; dados: Dados; onFeito: () => Promise<void> }) {
  const [copiado, setCopiado] = useState("");
  const [conf, setConf] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const registros = c.envios_registrados ?? [];
  const idsEnviados = new Set(registros.map((r) => r.contato_id));
  const todos = destinatarios(dados.contatos, c.segmento).filter((p) => !idsEnviados.has(p.id));
  const mesmoDia = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();
  const enviadosHoje = dados.campanhas.flatMap((campanha) => campanha.envios_registrados ?? []).filter((r) => mesmoDia(r.em)).length;
  const disponivel = Math.max(0, dados.ajustes.teto - enviadosHoje);
  const hoje = todos.slice(0, disponivel);
  const resto = todos.length - hoje.length;
  const h = new Date().getHours();
  const foraHora = h < 8 || h >= 20;
  const emails = hoje.map((x) => x.email).join(", ");
  const corpo = textoEmail(dados.ajustes, c.blocos);

  async function copiar(chave: string, texto: string) {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(chave);
    } catch {
      setErro("Não consegui copiar. Selecione e copie à mão.");
    }
  }

  async function concluir() {
    if (salvando || !hoje.length) return;
    setSalvando(true); setConf(false); setErro("");
    try {
      await cols.campanhas.atualizar(c.id, {
        exemplo: false,
        status: resto > 0 ? "agendada" : "enviada",
        enviados: c.enviados + hoje.length,
        envios_registrados: [...registros, ...hoje.map((p) => ({ contato_id: p.id, em: new Date().toISOString() }))],
      });
      await onFeito();
    } catch {
      setErro("Não deu para marcar como enviada.");
    } finally { setSalvando(false); }
  }

  return (
    <Cartao className="space-y-3">
      <div>
        <h3 className="font-semibold">Fila de envio: {c.nome}</h3>
        <p className="text-xs text-stone-500">Aprovada por {c.aprovada_por} em {fmtData(c.aprovada_em)}</p>
      </div>
      <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
        O envio automático não está ligado. Copie os destinatários e o texto e mande pela sua ferramenta de e-mail, usando cópia oculta e mantendo o rodapé com o link de descadastro. Mande só entre 8h e 20h.
        {foraHora && <b> Agora está fora desse horário.</b>}
      </div>
      {!hoje.length && <p role="status" className="text-sm text-stone-600">{todos.length ? "O teto de hoje foi usado. O restante continua na fila para o próximo dia." : "Nenhum destinatário pendente com aceite neste público."}</p>}
      <p className="text-sm">Hoje: <b>{hoje.length}</b> pessoas (teto {dados.ajustes.teto}). {resto > 0 && <span className="text-amber-700">Sobram {resto} para amanhã.</span>} Quem abriu ou clicou recentemente vem primeiro.</p>
      <div className="flex flex-wrap gap-2">
        <button className={btn} disabled={!hoje.length || salvando} onClick={() => copiar("d", emails)}><Copy size={16} /> {copiado === "d" ? "Copiado!" : "Copiar e-mails"}</button>
        <button className={btn} disabled={!hoje.length || salvando} onClick={() => copiar("t", `Assunto: ${c.assunto}\n\n${corpo}`)}><Copy size={16} /> {copiado === "t" ? "Copiado!" : "Copiar texto"}</button>
        {hoje.length > 0 && <a className={btn} href={`mailto:?bcc=${encodeURIComponent(emails)}&subject=${encodeURIComponent(c.assunto)}&body=${encodeURIComponent(corpo)}`}><Mail size={16} /> Abrir no meu e-mail</a>}
        <button className={btnPrim} disabled={!hoje.length || salvando} onClick={() => setConf(true)}>{salvando ? "Registrando..." : "Marcar como enviada"}</button>
      </div>
      {erro && <p className="text-sm text-red-600">{erro}</p>}
      {conf && <Confirmar texto={`Confirma que você já enviou para ${hoje.length} pessoas?`} onNao={() => setConf(false)} onSim={concluir} />}
    </Cartao>
  );
}
