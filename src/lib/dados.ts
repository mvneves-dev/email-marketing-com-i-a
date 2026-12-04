import { useCallback, useEffect, useState } from "react";
import { db } from "../nucleo";
import { semear } from "./exemplo";
import type { Ajustes, Campanha, Contato, Oferta } from "./tipos";

export const cols = {
  contatos: db.colecao<Contato>("contatos"),
  campanhas: db.colecao<Campanha>("campanhas"),
  ofertas: db.colecao<Oferta>("ofertas"),
  ajustes: db.colecao<Ajustes>("ajustes"),
};

export type Dados = { ajustes: Ajustes; contatos: Contato[]; campanhas: Campanha[]; ofertas: Oferta[] };

export const fmtData = (iso?: string) => {
  if (!iso) return "-";
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
};

const dentroDe = (iso: string | undefined, dias: number) => !!iso && Date.now() - new Date(iso).getTime() <= dias * 86400000;
export const recente = dentroDe;

export function destinatarios(contatos: Contato[], seg: string): Contato[] {
  const ok = contatos.filter((c) => c.status === "ativo" && c.consentiu_em);
  const f = ok.filter((c) => {
    if (seg === "clicou30") return dentroDe(c.ultimo_clique, 30);
    if (seg === "nunca_comprou") return c.total_compras === 0;
    if (seg === "clientes") return c.total_compras > 0;
    return true;
  });
  const peso = (c: Contato) => (dentroDe(c.ultimo_clique, 30) || dentroDe(c.ultima_abertura, 30) ? 0 : 1);
  return [...f].sort((a, b) => peso(a) - peso(b) || b.criado_em.localeCompare(a.criado_em));
}

export function useDados() {
  const [dados, setDados] = useState<Dados | null>(null);
  const [erro, setErro] = useState("");

  const carregar = useCallback(async () => {
    try {
      setErro("");
      const ler = () => Promise.all([cols.ajustes.listar(), cols.contatos.listar(), cols.campanhas.listar(), cols.ofertas.listar()]);
      let [aj, co, ca, of] = await ler();
      if (!aj.length) {
        if (!co.length && !ca.length && !of.length) await semear(cols);
        else await semear({ ...cols, contatos: { criar: async () => ({}) as Contato }, campanhas: { criar: async () => ({}) as Campanha }, ofertas: { criar: async () => ({}) as Oferta } });
        [aj, co, ca, of] = await ler();
      }
      setDados({ ajustes: aj[0], contatos: co, campanhas: ca, ofertas: of });
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível carregar os dados locais.");
    }
  }, []);

  useEffect(() => {
    void carregar();
    return db.observar(() => { void carregar(); });
  }, [carregar]);

  return { dados, erro, recarregar: carregar };
}

export async function apagarExemplos(d: Dados) {
  const [contatos, campanhas, ofertas] = await Promise.all([cols.contatos.listar(), cols.campanhas.listar(), cols.ofertas.listar()]);
  const usadas = new Set(campanhas.filter(c => !c.exemplo).map(c => c.oferta_id));
  const destinatarios = new Set(campanhas.filter(c => !c.exemplo).flatMap(c => (c.envios_registrados ?? []).map(r => r.contato_id)));
  await Promise.all([
    ...contatos.filter((x) => x.exemplo && !destinatarios.has(x.id)).map((x) => cols.contatos.remover(x.id)),
    ...campanhas.filter((x) => x.exemplo).map((x) => cols.campanhas.remover(x.id)),
    ...ofertas.filter((x) => x.exemplo && !usadas.has(x.id)).map((x) => cols.ofertas.remover(x.id)),
  ]);
}
