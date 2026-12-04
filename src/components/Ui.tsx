import type { ReactNode } from "react";
import { X } from "lucide-react";

export const campo = "w-full min-h-11 rounded-xl border border-stone-300 bg-white px-3 text-sm outline-none focus:border-emerald-600";
export const btn = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 text-sm font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50";
export const btnPrim = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50";

export const Cartao = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`rounded-2xl border border-stone-200 bg-white p-4 shadow-sm ${className}`}>{children}</div>
);

const tons = {
  verde: "bg-emerald-100 text-emerald-800",
  amarelo: "bg-amber-100 text-amber-800",
  vermelho: "bg-red-100 text-red-800",
  cinza: "bg-stone-100 text-stone-600",
};
export const Selo = ({ tom, children }: { tom: keyof typeof tons; children: ReactNode }) => (
  <span className={`inline-block max-w-full whitespace-normal break-words rounded-full px-2.5 py-0.5 text-xs font-medium ${tons[tom]}`}>{children}</span>
);

export const Vazio = ({ titulo, texto, children }: { titulo: string; texto: string; children?: ReactNode }) => (
  <div className="rounded-2xl border border-dashed border-stone-300 p-8 text-center">
    <p className="font-semibold text-stone-800">{titulo}</p>
    <p className="mx-auto mt-1 max-w-sm text-sm text-stone-500">{texto}</p>
    {children && <div className="mt-4 flex justify-center">{children}</div>}
  </div>
);

export function Modal({ titulo, onFechar, children }: { titulo: string; onFechar: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 lg:items-center">
      <div className="max-h-[92dvh] w-full max-w-2xl overflow-auto rounded-t-3xl bg-stone-50 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] lg:rounded-3xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{titulo}</h2>
          <button onClick={onFechar} aria-label="Fechar" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl hover:bg-stone-200">
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Confirmar({ texto, onSim, onNao }: { texto: string; onSim: () => void; onNao: () => void }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[calc(100dvh-2rem)] w-full max-w-sm overflow-y-auto rounded-2xl bg-white p-5">
        <p className="text-sm text-stone-800">{texto}</p>
        <div className="mt-4 flex justify-end gap-2">
          <button className={btn} onClick={onNao}>Cancelar</button>
          <button className="inline-flex min-h-11 items-center rounded-xl bg-red-600 px-4 text-sm font-semibold text-white" onClick={onSim}>Confirmar</button>
        </div>
      </div>
    </div>
  );
}
