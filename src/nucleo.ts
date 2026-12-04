const PREFIXO = "app:email-marketing:";
const CHAVE_CONFIG_API = PREFIXO + "integracoes_api";
const agora = () => new Date().toISOString();
const novoId = () => (crypto.randomUUID ? crypto.randomUUID() : "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 12));

type Registro = { id: string; criado_em: string; atualizado_em: string };
export type ConfiguracaoApi = { apiKey: string; baseUrl: string; model: string };
export type MensagemChat = { role: "system" | "user" | "assistant"; content: string };

function ehObjeto(valor: unknown): valor is Record<string, unknown> {
  return !!valor && typeof valor === "object" && !Array.isArray(valor);
}

function conferir(colecao: string) {
  if (!/^[a-z0-9_]{1,40}$/.test(colecao)) throw new Error('Nome de coleção inválido: "' + colecao + '".');
}

function ler<T extends Registro>(colecao: string): T[] {
  try {
    const salvo = localStorage.getItem(PREFIXO + colecao);
    if (salvo === null) return [];
    const lista: unknown = JSON.parse(salvo);
    if (!Array.isArray(lista) || lista.some((item) => !ehObjeto(item) || typeof item.id !== "string" || !item.id)) {
      throw new Error("Formato inválido");
    }
    return lista as T[];
  } catch {
    throw new Error("Não foi possível ler os dados locais. Os registros existentes foram preservados; confira o armazenamento do navegador antes de tentar novamente.");
  }
}

function gravar<T extends Registro>(colecao: string, lista: T[]) {
  try {
    localStorage.setItem(PREFIXO + colecao, JSON.stringify(lista));
  } catch {
    throw new Error("O navegador não tem mais espaço para guardar os dados deste sistema.");
  }
}

export const db = {
  observar(callback: () => void) {
    const mudou = (ev: StorageEvent) => { if (!ev.key || ev.key.startsWith(PREFIXO)) callback(); };
    addEventListener("storage", mudou);
    return () => removeEventListener("storage", mudou);
  },
  colecao<T extends Registro>(nome: string) {
    return {
      listar: async (): Promise<T[]> => { conferir(nome); return ler<T>(nome); },
      obter: async (id: string): Promise<T | null> => { conferir(nome); return ler<T>(nome).find((x) => x.id === id) ?? null; },
      criar: async (dados: Omit<T, keyof Registro>): Promise<T> => {
        conferir(nome);
        const lista = ler<T>(nome);
        const item = { ...dados, id: novoId(), criado_em: agora(), atualizado_em: agora() } as T;
        lista.unshift(item);
        gravar(nome, lista);
        return item;
      },
      atualizar: async (id: string, dados: Partial<T>): Promise<T> => {
        conferir(nome);
        const lista = ler<T>(nome);
        const i = lista.findIndex((x) => x.id === id);
        if (i < 0) throw new Error("Esse item não existe mais.");
        lista[i] = { ...lista[i], ...dados, id: lista[i].id, criado_em: lista[i].criado_em, atualizado_em: agora() };
        gravar(nome, lista);
        return lista[i];
      },
      remover: async (id: string): Promise<void> => {
        conferir(nome);
        const lista = ler<T>(nome);
        const i = lista.findIndex((x) => x.id === id);
        if (i < 0) throw new Error("Esse item não existe mais.");
        lista.splice(i, 1);
        gravar(nome, lista);
      },
    };
  },
};

export const compartilhados = { colecao: db.colecao, observar: db.observar };

export function carregarConfigApi(): ConfiguracaoApi {
  let salva: Partial<ConfiguracaoApi> = {};
  try {
    const raw = localStorage.getItem(CHAVE_CONFIG_API);
    if (raw) {
      const valor: unknown = JSON.parse(raw);
      if (!ehObjeto(valor)) throw new Error("Formato inválido");
      salva = {
        apiKey: typeof valor.apiKey === "string" ? valor.apiKey : "",
        baseUrl: typeof valor.baseUrl === "string" ? valor.baseUrl : "",
        model: typeof valor.model === "string" ? valor.model : "",
      };
    }
  } catch {
    throw new Error("Não foi possível ler a configuração de API salva neste navegador.");
  }
  return {
    apiKey: salva.apiKey || import.meta.env.VITE_OPENAI_API_KEY || "",
    baseUrl: salva.baseUrl || import.meta.env.VITE_OPENAI_BASE_URL || "https://api.openai.com/v1",
    model: salva.model || import.meta.env.VITE_OPENAI_MODEL || "gpt-4.1-mini",
  };
}

export function salvarConfigApi(config: ConfiguracaoApi): void {
  const apiKey = config.apiKey.trim();
  const baseUrl = config.baseUrl.trim().replace(/\/+$/, "");
  const model = config.model.trim();
  if (!baseUrl || !model) throw new Error("Informe a URL base e o modelo da API.");
  let url: URL;
  try { url = new URL(baseUrl); } catch { throw new Error("A URL base da API não é válida."); }
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("A URL base deve usar HTTP ou HTTPS.");
  try {
    localStorage.setItem(CHAVE_CONFIG_API, JSON.stringify({ apiKey, baseUrl, model }));
  } catch {
    throw new Error("Não foi possível salvar a configuração no navegador.");
  }
}

export async function chamarChatCompletions(mensagens: MensagemChat[]): Promise<string> {
  const config = carregarConfigApi();
  if (!config.apiKey.trim()) {
    throw new Error("Nenhuma chave de API configurada. Acesse Ajustes → Integrações / API para informar sua chave (OpenAI, Groq, OpenRouter ou Ollama) ou use o botão Reescrever para geração local.");
  }
  const baseUrl = config.baseUrl.replace(/\/+$/, "");
  let resposta: Response;
  try {
    resposta = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.apiKey}` },
      body: JSON.stringify({
        model: config.model,
        messages: mensagens,
        max_tokens: 1500,
        response_format: { type: "json_object" },
      }),
    });
  } catch (erro) {
    if (erro instanceof TypeError) {
      throw new Error("Não foi possível conectar à API. Confira a URL, a conexão e se o provedor permite chamadas do navegador.");
    }
    throw erro;
  }

  const raw = await resposta.text();
  if (!resposta.ok) {
    let detalhe = raw.slice(0, 300);
    try {
      const erro: unknown = JSON.parse(raw);
      if (ehObjeto(erro) && ehObjeto(erro.error) && typeof erro.error.message === "string") detalhe = erro.error.message;
    } catch { /* Usa o texto bruto quando o provedor não retorna JSON. */ }
    throw new Error(`A API respondeu com HTTP ${resposta.status}${detalhe ? `: ${detalhe}` : "."}`);
  }

  let payload: unknown;
  try { payload = JSON.parse(raw); } catch { throw new Error("A API retornou uma resposta que não é JSON válido."); }
  if (!ehObjeto(payload) || !Array.isArray(payload.choices)) throw new Error("A resposta da API não contém escolhas de conclusão.");
  const primeira = payload.choices[0];
  if (!ehObjeto(primeira) || !ehObjeto(primeira.message) || typeof primeira.message.content !== "string") {
    throw new Error("A resposta da API não contém conteúdo textual.");
  }
  return primeira.message.content;
}

export const arquivos = {
  async enviar(arquivo: Blob): Promise<{ id: string; url: string }> {
    if (!arquivo || String(arquivo.type || "").indexOf("image/") !== 0 || arquivo.type.indexOf("svg") >= 0) {
      throw new Error("Só é possível guardar imagens JPG, PNG, WebP ou GIF.");
    }
    const url = await new Promise<string>((pronto, falhou) => {
      const leitor = new FileReader();
      leitor.onload = () => pronto(String(leitor.result));
      leitor.onerror = () => falhou(new Error("Não foi possível abrir esta imagem."));
      leitor.onabort = () => falhou(new Error("A leitura da imagem foi interrompida."));
      leitor.readAsDataURL(arquivo);
    });
    const id = novoId();
    try { localStorage.setItem(PREFIXO + "arquivo:" + id, url); } catch {
      throw new Error("O navegador não tem mais espaço para guardar esta imagem.");
    }
    return { id, url };
  },
  async obter(id: string): Promise<string | null> {
    try { return localStorage.getItem(PREFIXO + "arquivo:" + id); } catch {
      throw new Error("Não foi possível ler esta imagem do navegador.");
    }
  },
  async apagar(id: string): Promise<void> {
    try { localStorage.removeItem(PREFIXO + "arquivo:" + id); } catch {
      throw new Error("Não foi possível remover esta imagem do navegador.");
    }
  },
};
