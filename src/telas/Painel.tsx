import { useState } from "react";
import { SEGMENTOS } from "../lib/tipos";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { MessageCircle } from "lucide-react";
import { Cartao, Selo, Vazio } from "../components/Ui";
import { fmtData, recente, destinatarios, type Dados } from "../lib/dados";

const zap = (tel: string, nome: string, loja: string) =>
  `https://wa.me/55${tel.replace(/\D/g, "")}?text=${encodeURIComponent(`Oi ${nome.split(" ")[0]}, aqui é da ${loja}. Vi que você gostou do nosso e-mail. Posso te ajudar?`)}`;

export default function Painel({ dados, ir }: { dados: Dados; ir: (aba: string) => void }) {
  const [segmento, setSegmento] = useState("todos");
  const { contatos, campanhas, ajustes } = dados;
  const enviadas = campanhas.filter((c) => c.status === "enviada");
  const enviados = enviadas.reduce((s, c) => s + c.enviados, 0);
  const cliques = enviadas.reduce((s, c) => s + c.cliques, 0);
  const desc = contatos.filter((c) => c.status === "descadastrado").length;
  const ativos = contatos.filter((c) => c.status === "ativo" && c.consentiu_em).length;
  const quentes = contatos.filter((c) => recente(c.ultimo_clique, 7) && c.status === "ativo");
  const taxa = enviados ? ((cliques / enviados) * 100).toFixed(1).replace(".", ",") : "0";
  const grafico = enviadas.map((c) => ({ nome: c.nome.slice(0, 16), Aberturas: c.aberturas, Cliques: c.cliques }));

  const publico = destinatarios(contatos, segmento);
  const aguardando = campanhas.filter((c) => ["rascunho", "aguardando_aprovacao"].includes(c.status));
  const naFila = campanhas.filter((c) => c.status === "agendada");
  const cards = [
    ["Contatos ativos", String(ativos)],
    ["Envios registrados", String(enviados)],
    ["Teto de hoje", `${ajustes.teto} e-mails`],
    ["Taxa de clique", `${taxa}%`],
    ["Descadastros", String(desc)],
  ];

  return (
    <div className="space-y-4">
      <section className="grid gap-5 border-y border-stone-200 py-5 md:grid-cols-2">
        <div>
          <h2 className="text-lg font-semibold">Sua próxima campanha</h2>
          <p className="mt-1 text-sm text-stone-600">Confira o público e as revisões antes de enviar.</p>
          <label className="mt-4 block text-sm" htmlFor="publico-email">Público com aceite registrado</label>
          <select id="publico-email" className="mt-1 min-h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-base" value={segmento} onChange={(e) => setSegmento(e.target.value)}>{SEGMENTOS.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}</select>
          <p className="mt-3 text-sm"><b className="text-2xl text-emerald-800">{publico.length}</b> contatos elegíveis · até {Math.min(publico.length, Math.max(0, ajustes.teto))} no teto configurado.</p>
          {!publico.length && <button className="mt-2 min-h-11 text-sm font-medium text-emerald-800 underline" onClick={() => ir("contatos")}>Revisar contatos e aceites</button>}
        </div>
        <div className="divide-y divide-stone-200">
          <button className="flex min-h-14 w-full items-center justify-between gap-3 py-3 text-left text-sm" onClick={() => ir("campanhas")}><span>Texto e aprovação</span><b>{aguardando.length} para revisar →</b></button>
          <button className="flex min-h-14 w-full items-center justify-between gap-3 py-3 text-left text-sm" onClick={() => ir("campanhas")}><span>Campanhas aprovadas</span><b>{naFila.length} na fila →</b></button>
          <button className="flex min-h-14 w-full items-center justify-between gap-3 py-3 text-left text-sm" onClick={() => ir("ajustes")}><span>Domínio do remetente</span><b>{ajustes.dominio_verificado ? "Confirmado por você" : "Confirmar nos ajustes"} →</b></button>
          <p className="pt-3 text-xs leading-relaxed text-stone-500">O disparo das campanhas aprovadas é manual: copie os destinatários ou abra seu cliente de e-mail na fila de envio.</p>
        </div>
      </section>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        {cards.map(([t, v]) => (
          <Cartao key={t}>
            <p className="text-xs text-stone-500">{t}</p>
            <p className="mt-1 text-xl font-semibold">{v}</p>
          </Cartao>
        ))}
        <Cartao>
          <p className="text-xs text-stone-500">Confirmação do domínio</p>
          <div className="mt-2">
            {ajustes.dominio_verificado ? <Selo tom="verde">Confirmado por você</Selo> : <Selo tom="vermelho">Pendente</Selo>}
          </div>
        </Cartao>
      </div>

      <section className="border-b border-stone-200 pb-4">
        <p className="text-sm text-stone-600">Esta versão prepara segmentos, redação e fila respeitando teto diário e consentimento. Não há conector automático de envio ou webhook de leitura nesta versão; o disparo e o acompanhamento são feitos na ferramenta de e-mail externa.</p>
      </section>
      <div className="grid gap-4 lg:grid-cols-2">
        <Cartao>
          <h2 className="mb-3 font-semibold">Campanhas enviadas</h2>
          {grafico.length === 0 ? (
            <Vazio titulo="Nada enviado ainda" texto="Crie sua primeira campanha na aba Campanhas." />
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={grafico}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="nome" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="Aberturas" fill="#a8a29e" radius={4} />
                  <Bar dataKey="Cliques" fill="#047857" radius={4} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          <p className="mt-2 text-xs text-stone-500">Aberturas são aproximadas: o iPhone abre e-mail sozinho. O clique é o número que vale.</p>
        </Cartao>

        <Cartao>
          <h2 className="mb-1 font-semibold">Quentes: clicaram nos últimos 7 dias</h2>
          <p className="mb-3 text-xs text-stone-500">Bom momento para chamar no WhatsApp.</p>
          {quentes.length === 0 ? (
            <Vazio titulo="Ninguém clicou esta semana" texto="Os contatos com clique registrado nos dados aparecem aqui." />
          ) : (
            <ul className="divide-y divide-stone-100">
              {quentes.slice(0, 8).map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-2 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{c.nome}</p>
                    <p className="text-xs text-stone-500">Clicou em {fmtData(c.ultimo_clique)}</p>
                  </div>
                  {c.telefone ? (
                    <a href={zap(c.telefone, c.nome, ajustes.nome)} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-emerald-700 px-3 text-sm font-medium text-white">
                      <MessageCircle size={16} /> WhatsApp
                    </a>
                  ) : (
                    <span className="text-xs text-stone-400">sem telefone</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Cartao>
      </div>
    </div>
  );
}
