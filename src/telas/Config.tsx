import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { btn, btnPrim, campo, Cartao, Confirmar, Selo } from "../components/Ui";
import { cols, type Dados } from "../lib/dados";
import type { Oferta } from "../lib/tipos";
import { carregarConfigApi, salvarConfigApi, type ConfiguracaoApi } from "../nucleo";

const REGRAS = [
  "Só recebe quem aceitou: o aceite fica guardado com data, origem e texto.",
  "Todo e-mail leva rodapé com o nome da empresa, o motivo do envio e o descadastro.",
  "Quem descadastrou, rejeitou ou marcou como spam nunca mais entra nas listas.",
  "Nada sai sem a sua aprovação, e fica registrado quem aprovou e quando.",
  "O redator só usa o que está em Marca e Ofertas: não inventa desconto, prazo nem garantia.",
  "O teto diário começa em 50 e só sobe com a entrega saudável. Envie entre 8h e 20h.",
];

export default function Config({ dados, recarregar }: { dados: Dados; recarregar: () => Promise<void> }) {
  const [a, setA] = useState(dados.ajustes);
  const [of, setOf] = useState({ nome: "", descricao: "", preco_texto: "", link: "", valida_ate: "" });
  const [apagar, setApagar] = useState<Oferta | null>(null);
  const [msg, setMsg] = useState("");
  const [api, setApi] = useState<ConfiguracaoApi>({ apiKey: "", baseUrl: "https://api.openai.com/v1", model: "gpt-4.1-mini" });
  const [msgApi, setMsgApi] = useState<{ texto: string; erro?: boolean } | null>(null);
  const set = (k: string, v: string | number | boolean) => setA({ ...a, [k]: v });

  useEffect(() => {
    try { setApi(carregarConfigApi()); }
    catch (falha) { setMsgApi({ texto: falha instanceof Error ? falha.message : "Não foi possível carregar a configuração da API.", erro: true }); }
  }, []);

  const salvarApi = () => {
    try {
      salvarConfigApi(api);
      setApi(carregarConfigApi());
      setMsgApi({ texto: "Configuração de API salva neste navegador." });
    } catch (falha) {
      setMsgApi({ texto: falha instanceof Error ? falha.message : "Não foi possível salvar a configuração da API.", erro: true });
    }
  };

  async function tentar(fn: () => Promise<unknown>, ok = "") {
    try {
      await fn();
      await recarregar();
      setMsg(ok);
    } catch {
      setMsg("Não deu para salvar. Tente de novo.");
    }
  }

  const salvar = () => {
    if (!a.nome.trim()) return setMsg("Escreva o nome da empresa.");
    const { id, criado_em, atualizado_em, ...resto } = a;
    tentar(() => cols.ajustes.atualizar(id, { ...resto, teto: Math.max(1, Number(a.teto) || 50) }), "Salvo.");
  };

  const addOferta = () => {
    if (!of.nome.trim() || !of.descricao.trim()) return setMsg("A oferta precisa de nome e descrição.");
    tentar(async () => { await cols.ofertas.criar({ ...of }); setOf({ nome: "", descricao: "", preco_texto: "", link: "", valida_ate: "" }); }, "Oferta salva.");
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-4">
        <Cartao className="space-y-3">
          <h2 className="font-semibold">Marca</h2>
          <p className="text-xs text-stone-500">É só isso que o redator pode usar nos textos.</p>
          <input className={campo} placeholder="Nome da empresa" value={a.nome} onChange={(e) => set("nome", e.target.value)} />
          <input className={campo} placeholder="O que vende" value={a.o_que_vende} onChange={(e) => set("o_que_vende", e.target.value)} />
          <input className={campo} placeholder="Tom de voz" value={a.tom_de_voz} onChange={(e) => set("tom_de_voz", e.target.value)} />
          <input className={campo} placeholder="Palavras proibidas (vírgula)" value={a.palavras_proibidas} onChange={(e) => set("palavras_proibidas", e.target.value)} />
          <input className={campo} placeholder="E-mail de contato" value={a.contato} onChange={(e) => set("contato", e.target.value)} />
        </Cartao>
        <Cartao className="space-y-3">
          <h2 className="font-semibold">Domínio e teto diário</h2>
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input type="checkbox" className="h-5 w-5" checked={a.dominio_verificado} onChange={(e) => set("dominio_verificado", e.target.checked)} />
            Meu domínio já tem SPF, DKIM e DMARC configurados
          </label>
          <p className="text-xs text-stone-500">Esta marcação é sua: o sistema não consegue consultar o DNS. Sem ela, a aprovação de campanhas fica travada.</p>
          <label className="block text-sm">Teto de e-mails por dia
            <input type="number" min={1} className={`${campo} mt-1`} value={a.teto} onChange={(e) => set("teto", Number(e.target.value))} />
          </label>
          <p className="text-xs text-stone-500">Comece em 50 e suba aos poucos (100, 250, 500) enquanto poucos e-mails voltarem e ninguém marcar como spam. Você controla o aumento.</p>
          <button className={btnPrim} onClick={salvar}>Salvar ajustes</button>
          {msg && <p className="text-sm text-emerald-700">{msg}</p>}
        </Cartao>
        <Cartao className="space-y-3">
          <div>
            <h2 className="font-semibold">Integrações / API</h2>
            <p className="mt-1 text-xs text-stone-500">Configure um provedor compatível com `/v1/chat/completions` (OpenAI, Groq, OpenRouter ou Ollama local) para redação opcional de e-mails.</p>
          </div>
          <label className="block text-sm">Chave de API
            <input className={`${campo} mt-1`} type="password" autoComplete="new-password" placeholder="sk-... ou chave do provedor" value={api.apiKey} onChange={(e) => setApi({ ...api, apiKey: e.target.value })} />
          </label>
          <label className="block text-sm">URL base
            <input className={`${campo} mt-1`} type="url" placeholder="https://api.openai.com/v1" value={api.baseUrl} onChange={(e) => setApi({ ...api, baseUrl: e.target.value })} />
          </label>
          <label className="block text-sm">Modelo
            <input className={`${campo} mt-1`} placeholder="gpt-4.1-mini" value={api.model} onChange={(e) => setApi({ ...api, model: e.target.value })} />
          </label>
          <p className="text-xs text-stone-500">As credenciais são salvas no localStorage deste navegador. Não publique builds distribuídos contendo chaves privadas em variáveis VITE_*.</p>
          <button className={btn} onClick={salvarApi}>Salvar integração</button>
          {msgApi && <p role="status" className={`text-sm ${msgApi.erro ? "text-red-600" : "text-emerald-700"}`}>{msgApi.texto}</p>}
        </Cartao>
      </div>

      <div className="space-y-4">
        <Cartao className="space-y-3">
          <h2 className="font-semibold">Ofertas</h2>
          {dados.ofertas.length === 0 && <p className="text-sm text-stone-500">Nenhuma oferta ainda. Cadastre abaixo para usar nas campanhas.</p>}
          {dados.ofertas.map((o) => (
            <div key={o.id} className="flex items-start justify-between gap-2 rounded-xl bg-stone-50 p-3">
              <div className="min-w-0 text-sm">
                <p className="font-medium">{o.nome} {o.preco_texto && <Selo tom="verde">{o.preco_texto}</Selo>}</p>
                <p className="text-stone-600">{o.descricao}</p>
              </div>
              <button className={btn} aria-label="Apagar oferta" onClick={() => setApagar(o)}><Trash2 size={16} /></button>
            </div>
          ))}
          <div className="space-y-2 border-t pt-3">
            <input className={campo} placeholder="Nome da oferta" value={of.nome} onChange={(e) => setOf({ ...of, nome: e.target.value })} />
            <textarea className={`${campo} py-2`} rows={2} placeholder="Descrição" value={of.descricao} onChange={(e) => setOf({ ...of, descricao: e.target.value })} />
            <div className="grid gap-2 sm:grid-cols-2">
              <input className={campo} placeholder="Preço (ex.: R$ 89,90)" value={of.preco_texto} onChange={(e) => setOf({ ...of, preco_texto: e.target.value })} />
              <input className={campo} type="date" value={of.valida_ate} onChange={(e) => setOf({ ...of, valida_ate: e.target.value })} />
            </div>
            <input className={campo} placeholder="Link da oferta" value={of.link} onChange={(e) => setOf({ ...of, link: e.target.value })} />
            <button className={btnPrim} onClick={addOferta}>Adicionar oferta</button>
          </div>
        </Cartao>
        <Cartao>
          <h2 className="mb-2 font-semibold">Regras que não se quebram</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm text-stone-600">{REGRAS.map((r) => <li key={r}>{r}</li>)}</ul>
        </Cartao>
      </div>
      {apagar && <Confirmar texto={`Apagar a oferta "${apagar.nome}"?`} onNao={() => setApagar(null)} onSim={() => { const o = apagar; setApagar(null); tentar(() => cols.ofertas.remover(o.id)); }} />}
    </div>
  );
}
