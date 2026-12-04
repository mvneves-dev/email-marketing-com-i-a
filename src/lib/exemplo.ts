import type { Ajustes, Campanha, Contato, Oferta } from "./tipos";

const dias = (n: number) => new Date(Date.now() - n * 86400000).toISOString();

const NOMES = ["Ana", "Bruno", "Carla", "Diego", "Elisa", "Fábio", "Gabriela", "Hugo", "Isabela", "João"];
const SOBRE = ["Souza", "Lima", "Alves", "Rocha"];

export const AJUSTES_PADRAO = {
  nome: "Empório Vitta",
  o_que_vende: "Produtos naturais: granola, chás, mel e suplementos",
  tom_de_voz: "Acolhedor, simples e direto",
  palavras_proibidas: "milagre, cura, garantido",
  contato: "contato@example.com",
  dominio_verificado: true,
  teto: 50,
};

type Col<T> = { criar: (d: any) => Promise<T> };

export async function semear(c: { contatos: Col<Contato>; campanhas: Col<Campanha>; ofertas: Col<Oferta>; ajustes: Col<Ajustes> }) {
  await c.ajustes.criar(AJUSTES_PADRAO);
  const o1 = await c.ofertas.criar({
    nome: "Kit Café da Manhã Vitta",
    descricao: "Granola artesanal, mel puro e chá de hibisco em um kit só.",
    preco_texto: "R$ 89,90",
    link: "https://example.com/kit-cafe",
    exemplo: true,
  });
  await c.ofertas.criar({
    nome: "Whey Vegetal 900g",
    descricao: "Proteína vegetal sabor baunilha, sem lactose.",
    preco_texto: "R$ 129,00",
    link: "https://example.com/whey",
    exemplo: true,
  });
  const lista: Promise<Contato>[] = [];
  for (let i = 1; i <= 40; i++) {
    const nome = `${NOMES[i % 10]} ${SOBRE[i % 4]}`;
    const sem = i % 17 === 0;
    lista.push(
      c.contatos.criar({
        nome,
        email: `${NOMES[i % 10].toLowerCase()}${i}@example.com`,
        telefone: i % 2 === 0 ? `11 9${8000 + i}-${1000 + i}` : undefined,
        cidade: i % 3 === 0 ? "São Paulo" : "Campinas",
        origem: i % 2 ? "Formulário do site" : "Checkout",
        consentiu_em: sem ? undefined : dias(i * 3),
        consentimento_texto: sem ? undefined : "Aceito receber novidades e ofertas por e-mail.",
        status: i % 13 === 0 ? "descadastrado" : sem ? "pendente_confirmacao" : "ativo",
        ultimo_clique: i % 5 === 0 ? dias(i % 6) : i % 7 === 0 ? dias(20) : undefined,
        ultima_abertura: i % 3 === 0 ? dias(i % 10) : undefined,
        total_compras: i % 9 === 0 ? 1 : 0,
        exemplo: true,
      })
    );
  }
  await Promise.all(lista);
  const base = { oferta_id: o1.id, segmento: "todos", pre_cabecalho: "Veja o que preparamos", blocos: [{ titulo: "Olá, {{nome}}", texto: "Preparamos um kit para o seu café da manhã.", botao: "Quero ver" }], exemplo: true };
  await c.campanhas.criar({ ...base, nome: "Lançamento do Kit Café", objetivo: "Apresentar o kit", assunto: "Kit Café da Manhã Vitta: veja o que preparamos", status: "enviada", enviados: 120, aberturas: 54, cliques: 11, descadastros: 1, aprovada_por: "Marina", aprovada_em: dias(20), nota: 9 });
  await c.campanhas.criar({ ...base, nome: "Whey Vegetal para quem clicou", objetivo: "Vender whey", assunto: "Sobre o Whey Vegetal 900g", status: "enviada", enviados: 98, aberturas: 41, cliques: 9, descadastros: 0, aprovada_por: "Marina", aprovada_em: dias(8), nota: 8 });
  await c.campanhas.criar({ ...base, nome: "Reforço do Kit Café", objetivo: "Lembrar quem não comprou", segmento: "nunca_comprou", assunto: "Empório Vitta tem novidade para você", status: "aguardando_aprovacao", enviados: 0, aberturas: 0, cliques: 0, descadastros: 0, nota: 8 });
}
