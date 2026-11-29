"use client";

import { Hourglass } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { RegistrationForm, type RegistrationDefaults } from "@/components/registration-form";
import { registerTeamAction } from "../../actions";

function SuccessPanel({ token, slug }: { token: string; slug: string }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window !== "undefined" ? `${window.location.origin}/inscripcion/${token}` : `/inscripcion/${token}`;
  return (
    <div className="card pop-in space-y-4 p-5 text-center">
      <Hourglass size={44} className="mx-auto text-brand" />
      <p className="font-display text-2xl">¡Inscripción enviada!</p>
      <p className="text-sm">
        Estado: <span className="font-extrabold text-amber-300">PENDIENTE</span>. La organización revisará tu equipo.
      </p>
      <div className="rounded-[4px] bg-bg-soft p-4 text-left">
        <p className="text-sm font-extrabold">Guarda este enlace privado</p>
        <p className="mb-2 text-xs text-muted">
          Con él puedes ver el estado de tu inscripción, corregirla si te lo piden y, cuando te aprueben, ver el
          código de tu equipo para entrar a la sala de tus partidas. No lo compartas.
        </p>
        <p className="break-all rounded-[3px] bg-bg px-3 py-2 font-mono text-xs">{url}</p>
        <button
          type="button"
          className="btn btn-secondary btn-sm mt-3 w-full"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setCopied(true);
            } catch {
              setCopied(false);
            }
          }}
        >
          {copied ? "✓ Copiado" : "Copiar enlace"}
        </button>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <Link href={`/inscripcion/${token}`} className="btn btn-primary">
          Ver mi inscripción
        </Link>
        <Link href={`/torneos/${slug}`} className="btn btn-ghost">
          Volver al torneo
        </Link>
      </div>
    </div>
  );
}

export function RegisterClient({
  slug,
  teamSize,
  captainDefaults,
  defaults,
  squadId,
}: {
  slug: string;
  teamSize: number;
  captainDefaults?: { name: string; tag: string };
  defaults?: RegistrationDefaults;
  squadId?: string;
}) {
  return (
    <RegistrationForm
      action={registerTeamAction}
      hidden={squadId ? { tournamentSlug: slug, squadId } : { tournamentSlug: slug }}
      teamSize={teamSize}
      captainDefaults={captainDefaults}
      defaults={defaults}
      onSuccess={(r) =>
        r.ok ? <SuccessPanel token={(r.data as { token: string }).token} slug={slug} /> : null
      }
    />
  );
}
