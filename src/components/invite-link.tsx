"use client";

import { Copy, Share2 } from "lucide-react";
import { useState, useSyncExternalStore } from "react";

const noop = () => () => {};

/** Link de invitación de la escuadra: copiar o compartir (WhatsApp, etc.) desde el celular. */
export function InviteLink({ code, squadName }: { code: string; squadName: string }) {
  const origin = useSyncExternalStore(noop, () => window.location.origin, () => "");
  const canShare = useSyncExternalStore(noop, () => typeof navigator.share === "function", () => false);
  const url = `${origin}/unirse/${code}`;
  const [copied, setCopied] = useState(false);

  return (
    <div className="space-y-2">
      <p className="break-all rounded-[3px] border border-line bg-bg-soft px-3 py-2 font-mono text-xs">{url}</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            } catch {
              setCopied(false);
            }
          }}
        >
          <Copy size={14} /> {copied ? "Copiado" : "Copiar link"}
        </button>
        {canShare ? (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => navigator.share({ title: `Únete a ${squadName}`, text: `Únete a mi escuadra ${squadName} para los torneos de Brawl:`, url }).catch(() => undefined)}
          >
            <Share2 size={14} /> Compartir
          </button>
        ) : null}
      </div>
    </div>
  );
}
