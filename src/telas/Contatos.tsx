import { useState } from "react";
import { Download, Plus, Trash2, UserX } from "lucide-react";
import { btn, btnPrim, campo, Cartao, Confirmar, Selo, Vazio } from "../components/Ui";
import { cols, fmtData, type Dados } from "../lib/dados";
import { STATUS_NOME, type Contato, type StatusContato } from "../lib/tipos";
import FormContato from "./FormContato";

const tom = (s: StatusContato) => (s === "ativo" ? "verde" : s === "pendente_confirmacao" || s === "adormecido" ? "amarelo" : "vermelho");

export default function Contatos({ dados, recarregar }: { dados: Dados; recarregar: () => Promise<void> }) {
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState("todos");
  const [novo, setNovo] = useState(false);
  const [apagar, setApagar] = useState<Contato | null>(null);
  const [msg, setMsg] = useState("");

  const lista = dados.contatos.filter((c) => {
    const b = busca.toLowerCase();
    return (filtro === "todos" || c.status === filtro) && (!b || c.nome.toLowerCase().includes(b) || c.email.includes(b));
  });

  async function acao(fn: () => Promise<unknown>) {
    try {
      await fn();
      await recarregar();
    } catch {
      setMsg("Não deu para concluir. Tente de novo.");
    }
  }

  function exportar() {
    const linhas = [["nome", "email", "telefone", "cidade", "origem", "consentiu_em", "status"], ...dados.contatos.map((c) => [c.nome, c.email, c.telefone ?? "", c.cidade ?? "", c.origem, c.consentiu_em ?? "", c.status])];
    const csv = linhas.map((l) => l.map((v) => `"${v.replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "contatos.csv";
    a.click();
  }

  const Acoes = ({ c }: { c: Contato }) => (
    <div className="flex gap-1">
      {c.status === "ativo" && (
        <button title="Descadastrar" aria-label="Descadastrar" className={btn} onClick={() => acao(() => cols.contatos.atualizar(c.id, { status: "descadastrado", exemplo: false }))}>
          <UserX size={16} />
        </button>
      )}
      <button title="Apagar contato (LGPD)" aria-label="Apagar contato" className={btn} onClick={() => setApagar(c)}>
        <Trash2 size={16} />
      </button>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 lg:flex-row">
        <input className={`${campo} lg:max-w-sm`} placeholder="Buscar por nome ou e-mail" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <select className={`${campo} lg:max-w-56`} value={filtro} onChange={(e) => setFiltro(e.target.value)}>
          <option value="todos">Todos os status</option>
          {Object.entries(STATUS_NOME).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <div className="flex gap-2 lg:ml-auto">
          <button className={btn} onClick={exportar}><Download size={16} /> Exportar</button>
          <button className={btnPrim} onClick={() => setNovo(true)}><Plus size={16} /> Novo contato</button>
        </div>
      </div>
      {msg && <p className="text-sm text-red-600">{msg}</p>}

      {lista.length === 0 ? (
        <Vazio titulo="Nenhum contato por aqui" texto="Cadastre quem aceitou receber seus e-mails. Quem não aceitou fica guardado, mas não recebe marketing." />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-stone-200 bg-white lg:block">
            <table className="w-full text-sm">
              <thead className="bg-stone-100 text-left text-xs text-stone-500">
                <tr>
                  {["Nome", "E-mail", "Origem", "Aceitou em", "Status", ""].map((h) => (
                    <th key={h} className="px-4 py-3 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {lista.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-2 font-medium">{c.nome}</td>
                    <td className="px-4 py-2 text-stone-600">{c.email}</td>
                    <td className="px-4 py-2 text-stone-600">{c.origem}</td>
                    <td className="px-4 py-2 text-stone-600">{fmtData(c.consentiu_em)}</td>
                    <td className="px-4 py-2"><Selo tom={tom(c.status)}>{STATUS_NOME[c.status]}</Selo></td>
                    <td className="px-4 py-2"><Acoes c={c} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="space-y-2 lg:hidden">
            {lista.map((c) => (
              <Cartao key={c.id}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium">{c.nome}</p>
                    <p className="truncate text-xs text-stone-500">{c.email}</p>
                    <p className="mt-1 text-xs text-stone-500">{c.origem} · aceitou em {fmtData(c.consentiu_em)}</p>
                  </div>
                  <Selo tom={tom(c.status)}>{STATUS_NOME[c.status]}</Selo>
                </div>
                <div className="mt-2 flex justify-end"><Acoes c={c} /></div>
              </Cartao>
            ))}
          </div>
        </>
      )}

      {novo && <FormContato onFechar={() => setNovo(false)} onSalvo={async () => { setNovo(false); await recarregar(); }} />}
      {apagar && (
        <Confirmar
          texto={`Apagar ${apagar.nome} de vez? Isso atende a um pedido de exclusão (LGPD) e não tem volta.`}
          onNao={() => setApagar(null)}
          onSim={async () => { const c = apagar; setApagar(null); await acao(() => cols.contatos.remover(c.id)); }}
        />
      )}
    </div>
  );
}
