import { useState } from "react";
import { btn, btnPrim, campo, Modal } from "../components/Ui";
import { cols } from "../lib/dados";

const TEXTO = "Aceito receber novidades e ofertas por e-mail.";

export default function FormContato({ onFechar, onSalvo }: { onFechar: () => void; onSalvo: () => void }) {
  const [f, setF] = useState({ nome: "", email: "", telefone: "", cidade: "", origem: "Balcão", tags: "" });
  const [aceite, setAceite] = useState(false);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const set = (k: string, v: string) => setF({ ...f, [k]: v });

  async function salvar() {
    const email = f.email.trim().toLowerCase();
    if (!f.nome.trim()) return setErro("Escreva o nome.");
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErro("E-mail inválido.");
    setSalvando(true);
    try {
      const existe = (await cols.contatos.listar()).some((c) => c.email === email);
      if (existe) {
        setSalvando(false);
        return setErro("Já existe um contato com este e-mail.");
      }
      await cols.contatos.criar({
        nome: f.nome.trim(),
        email,
        telefone: f.telefone.trim() || undefined,
        cidade: f.cidade.trim() || undefined,
        origem: f.origem,
        tags: f.tags.split(",").map((t) => t.trim()).filter(Boolean),
        consentiu_em: aceite ? new Date().toISOString() : undefined,
        consentimento_texto: aceite ? TEXTO : undefined,
        status: aceite ? "ativo" : "pendente_confirmacao",
        total_compras: 0,
      });
      onSalvo();
    } catch {
      setErro("Não deu para salvar. Tente de novo.");
      setSalvando(false);
    }
  }

  return (
    <Modal titulo="Novo contato" onFechar={onFechar}>
      <div className="space-y-3">
        <input className={campo} placeholder="Nome" value={f.nome} onChange={(e) => set("nome", e.target.value)} />
        <input className={campo} placeholder="E-mail" type="email" value={f.email} onChange={(e) => set("email", e.target.value)} />
        <div className="grid gap-3 sm:grid-cols-2">
          <input className={campo} placeholder="Telefone com DDD" value={f.telefone} onChange={(e) => set("telefone", e.target.value)} />
          <input className={campo} placeholder="Cidade" value={f.cidade} onChange={(e) => set("cidade", e.target.value)} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <select className={campo} value={f.origem} onChange={(e) => set("origem", e.target.value)}>
            <option>Balcão</option>
            <option>Formulário do site</option>
            <option>Checkout</option>
          </select>
          <input className={campo} placeholder="Etiquetas (separe por vírgula)" value={f.tags} onChange={(e) => set("tags", e.target.value)} />
        </div>
        <label className="flex items-start gap-3 rounded-xl border border-stone-300 bg-white p-3 text-sm">
          <input type="checkbox" className="mt-0.5 h-5 w-5" checked={aceite} onChange={(e) => setAceite(e.target.checked)} />
          <span>
            {TEXTO}
            <span className="block text-xs text-stone-500">Marque só se a pessoa aceitou. Sem aceite, o contato fica guardado, mas não recebe e-mail de marketing.</span>
          </span>
        </label>
        {erro && <p className="text-sm text-red-600">{erro}</p>}
        <div className="flex justify-end gap-2">
          <button className={btn} onClick={onFechar}>Cancelar</button>
          <button className={btnPrim} disabled={salvando} onClick={salvar}>{salvando ? "Salvando..." : "Salvar contato"}</button>
        </div>
      </div>
    </Modal>
  );
}
