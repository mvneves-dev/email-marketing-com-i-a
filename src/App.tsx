import { useState } from "react";
import { LayoutDashboard, Mail, Settings, Users } from "lucide-react";
import { apagarExemplos, useDados } from "./lib/dados";
import { btn } from "./components/Ui";
import Painel from "./telas/Painel";
import Contatos from "./telas/Contatos";
import Campanhas from "./telas/Campanhas";
import Config from "./telas/Config";

const ABAS = [
  { id: "inicio", nome: "Início", Icone: LayoutDashboard },
  { id: "contatos", nome: "Contatos", Icone: Users },
  { id: "campanhas", nome: "Campanhas", Icone: Mail },
  { id: "ajustes", nome: "Ajustes", Icone: Settings },
];

export default function App() {
  const { dados, erro, recarregar } = useDados();
  const [aba, setAba] = useState("inicio");
  const [limpando, setLimpando] = useState(false);

  if (erro)
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-stone-700">{erro}</p>
        <button className={btn} onClick={recarregar}>Tentar de novo</button>
      </div>
    );
  if (!dados) return <div className="flex min-h-screen items-center justify-center text-stone-500">Carregando...</div>;

  const temExemplo = dados.contatos.some((c) => c.exemplo) || dados.campanhas.some((c) => c.exemplo) || dados.ofertas.some((o) => o.exemplo);

  async function limpar() {
    setLimpando(true);
    try { await apagarExemplos(dados!); await recarregar(); } finally { setLimpando(false); }
  }

  const Nav = ({ lateral }: { lateral: boolean }) => (
    <>
      {ABAS.map(({ id, nome, Icone }) => (
        <button
          key={id}
          onClick={() => setAba(id)}
          className={lateral
            ? `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium ${aba === id ? "bg-emerald-700 text-white" : "text-stone-600 hover:bg-stone-200"}`
            : `flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs ${aba === id ? "font-semibold text-emerald-700" : "text-stone-500"}`}
        >
          <Icone size={20} /> {nome}
        </button>
      ))}
    </>
  );

  const titulo = ABAS.find((a) => a.id === aba)!.nome;

  return (
    <div className="min-h-screen bg-stone-100 text-stone-900">
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col gap-1 border-r border-stone-200 bg-white p-4 lg:flex">
        <div className="mb-4">
          <p className="text-lg font-bold text-emerald-800">Email Marketing</p>
          <p className="text-xs text-stone-500">Painel local · {dados.ajustes.nome}</p>
        </div>
        <Nav lateral />
      </aside>

      <main className="px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-4 lg:ml-60 lg:px-8 lg:pb-8 lg:pt-6">
        {temExemplo && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-amber-100 px-4 py-2 text-sm text-amber-900">
            <span>Dados de exemplo (Empório Vitta). Apague quando for usar de verdade.</span>
            <button className={btn} disabled={limpando} onClick={limpar}>{limpando ? "Apagando..." : "Apagar exemplos"}</button>
          </div>
        )}
        <h1 className="mb-4 text-2xl font-semibold">{titulo}</h1>
        {aba === "inicio" && <Painel dados={dados} ir={setAba} />}
        {aba === "contatos" && <Contatos dados={dados} recarregar={recarregar} />}
        {aba === "campanhas" && <Campanhas dados={dados} recarregar={recarregar} irAjustes={() => setAba("ajustes")} />}
        {aba === "ajustes" && <Config key={dados.ajustes.atualizado_em} dados={dados} recarregar={recarregar} />}
      </main>

      <nav className="fixed inset-x-0 bottom-0 pb-[env(safe-area-inset-bottom)] z-40 flex border-t border-stone-200 bg-white lg:hidden">
        <Nav lateral={false} />
      </nav>
    </div>
  );
}
