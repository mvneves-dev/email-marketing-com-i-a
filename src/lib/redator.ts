import type { Ajustes, Bloco, Oferta } from "./tipos";

export function escrever(m: Ajustes, o: Oferta | undefined, objetivo: string) {
  const nome = o?.nome ?? `novidades da ${m.nome}`;
  const assuntos = [`${nome}: veja o que preparamos`, `${m.nome} tem novidade para você`, `Sobre ${nome}`].map((s) => s.slice(0, 50));
  const pre = o?.preco_texto ? `Por ${o.preco_texto}, direto no site` : `Uma novidade da ${m.nome}`;
  const blocos: Bloco[] = [
    { titulo: "Olá, {{nome}}", texto: objetivo ? `${objetivo}.` : `Temos uma novidade da ${m.nome} para você.` },
  ];
  if (o) {
    const extra = [o.preco_texto && `Valor: ${o.preco_texto}.`, o.valida_ate && `Válido até ${o.valida_ate.split("-").reverse().join("/")}.`].filter(Boolean).join(" ");
    blocos.push({ titulo: o.nome, texto: `${o.descricao} ${extra}`.trim(), botao: "Quero conhecer" });
  }
  blocos.push({ titulo: "Qualquer dúvida", texto: `É só responder este e-mail. Contato: ${m.contato}.` });
  return { assuntos, pre, blocos };
}

export function notaEntrega(assunto: string, blocos: Bloco[], proibidas: string) {
  const texto = blocos.map((b) => `${b.titulo} ${b.texto}`).join(" ");
  const tudo = `${assunto} ${texto}`;
  const avisos: string[] = [];
  const letras = assunto.replace(/[^A-Za-zÀ-ú]/g, "");
  if (letras.length > 4 && letras === letras.toUpperCase()) avisos.push("Assunto todo em maiúsculas.");
  if ((tudo.match(/!/g) ?? []).length > 2) avisos.push("Exclamações demais.");
  if (/^(re|fwd):/i.test(assunto.trim()) || /urgente/i.test(assunto)) avisos.push("Assunto que parece enganoso (RE:, Urgente).");
  if (/bit\.ly|tinyurl|goo\.gl/i.test(tudo)) avisos.push("Link encurtado costuma cair no spam.");
  if (/100%|garantid|milagre|sem risco/i.test(tudo)) avisos.push("Promessa exagerada no texto.");
  if (texto.replace(/\{\{nome\}\}/g, "").trim().length < 40) avisos.push("Pouco texto. E-mail quase só imagem ou vazio chama spam.");
  if (assunto.length > 50) avisos.push("Assunto com mais de 50 caracteres.");
  const proib = proibidas.split(",").map((p) => p.trim().toLowerCase()).filter(Boolean).filter((p) => tudo.toLowerCase().includes(p));
  if (proib.length) avisos.push(`Palavras proibidas da sua marca: ${proib.join(", ")}.`);
  return { nota: Math.max(0, 10 - avisos.length * 2), avisos };
}

export const rodape = (m: Ajustes) =>
  `${m.nome}. Você recebe este e-mail porque aceitou receber novidades da nossa loja. Para sair com um clique: [link de descadastro]`;

export function textoEmail(m: Ajustes, blocos: Bloco[]) {
  const corpo = blocos.map((b) => `${b.titulo}\n${b.texto}${b.botao ? `\n[${b.botao}]` : ""}`).join("\n\n");
  return `${corpo}\n\n--\n${rodape(m)}`;
}
