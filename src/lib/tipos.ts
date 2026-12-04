export type Base = { id: string; criado_em: string; atualizado_em: string };

export type StatusContato = "ativo" | "pendente_confirmacao" | "descadastrado" | "rejeitado" | "reclamou" | "adormecido";

export type Contato = Base & {
  nome: string;
  email: string;
  telefone?: string;
  cidade?: string;
  tags?: string[];
  origem: string;
  consentiu_em?: string;
  consentimento_texto?: string;
  status: StatusContato;
  ultima_abertura?: string;
  ultimo_clique?: string;
  total_compras: number;
  exemplo?: boolean;
};

export type Oferta = Base & {
  nome: string;
  descricao: string;
  preco_texto?: string;
  link?: string;
  valida_ate?: string;
  exemplo?: boolean;
};

export type Bloco = { titulo: string; texto: string; botao?: string };

export type StatusCampanha = "rascunho" | "aguardando_aprovacao" | "agendada" | "enviada";

export type Campanha = Base & {
  nome: string;
  objetivo: string;
  oferta_id?: string;
  segmento: string;
  assunto: string;
  pre_cabecalho: string;
  blocos: Bloco[];
  status: StatusCampanha;
  aprovada_por?: string;
  aprovada_em?: string;
  nota?: number;
  enviados: number;
  /** Confirmações manuais por destinatário; evita repetir lotes e mantém o teto do dia. */
  envios_registrados?: { contato_id: string; em: string }[];
  aberturas: number;
  cliques: number;
  descadastros: number;
  exemplo?: boolean;
};

export type Ajustes = Base & {
  nome: string;
  o_que_vende: string;
  tom_de_voz: string;
  palavras_proibidas: string;
  contato: string;
  dominio_verificado: boolean;
  teto: number;
};

export const SEGMENTOS = [
  { id: "todos", nome: "Todos os que aceitaram receber" },
  { id: "clicou30", nome: "Clicaram nos últimos 30 dias" },
  { id: "nunca_comprou", nome: "Nunca compraram" },
  { id: "clientes", nome: "Já compraram" },
];

export const STATUS_NOME: Record<StatusContato, string> = {
  ativo: "Ativo",
  pendente_confirmacao: "Aguardando confirmação",
  descadastrado: "Descadastrado",
  rejeitado: "E-mail inexistente",
  reclamou: "Marcou como spam",
  adormecido: "Adormecido",
};
