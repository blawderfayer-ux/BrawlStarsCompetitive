import { GoogleButton } from "@/components/google-button";
import { EmptyState } from "@/components/ui";
import { getCurrentPlayer } from "@/lib/player-session";
import { getMySquad } from "@/lib/services/squads";
import Link from "next/link";
import { loadTournament } from "../data";
import { RegisterClient } from "./register-client";

export default async function RegisterPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { tournament } = await loadTournament(slug);
  const player = await getCurrentPlayer();
  const squad = player ? await getMySquad(player.id) : null;
  const squadDefaults = squad
    ? {
        teamName: squad.name,
        color: squad.color,
        captainContact: "",
        logoUrl: squad.logoUrl,
        members: squad.members.map((m) => ({ name: m.displayName, tag: m.brawlTag, role: m.role, ficct: null })),
      }
    : undefined;

  if (tournament.status !== "registration_open") {
    return (
      <EmptyState title="Las inscripciones están cerradas">
        Revisa la sección de equipos o el bracket del torneo.
      </EmptyState>
    );
  }
  if (tournament.approvedTeams >= tournament.maxTeams) {
    return <EmptyState title="El torneo ya está completo" />;
  }

  return (
    <div className="mx-auto max-w-xl">
      <h2 className="title-ink text-3xl uppercase">Inscribir mi equipo</h2>
      <p className="mb-4 text-sm text-muted">
        Completa los datos de tu equipo de {tournament.teamSize}. Si al menos 2 titulares son de la FICCT, el equipo no
        paga; si no, la entrada es de 10 Bs por equipo (se verifica con carnet el día del torneo).{" "}
        <a href="/como-jugar" className="font-bold text-brand underline">
          Ver video de cómo jugar
        </a> La organización revisará la inscripción y, cuando la
        apruebe, tu equipo aparecerá en la lista oficial.
      </p>
      {player && squad ? (
        <p className="card mb-4 border-l-4 !border-l-brand px-4 py-3 text-sm">
          Inscribes a tu escuadra <strong>{squad.name}</strong> ({squad.members.length} jugadores). Revisa los datos y
          completa lo que falte: las cuentas de toda la escuadra quedan ligadas al equipo y entran directo al chat.
        </p>
      ) : player ? (
        <p className="card mb-4 border-l-4 !border-l-brand px-4 py-3 text-sm">
          Inscribes como <strong>{player.displayName}</strong>. Tu cuenta queda vinculada al equipo: el día del torneo
          entras directo a tu partida y al chat, sin código.{" "}
          <Link href="/escuadra" className="font-semibold underline">
            ¿Armar una escuadra con tus amigos?
          </Link>
        </p>
      ) : (
        <div className="card mb-4 flex flex-col gap-3 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p className="text-muted">Entra con Google antes de inscribir y tu equipo queda ligado a tu cuenta.</p>
          <GoogleButton next={`/torneos/${slug}/inscripcion`} small />
        </div>
      )}
      <RegisterClient
        slug={slug}
        teamSize={tournament.teamSize}
        captainDefaults={player ? { name: player.displayName, tag: player.brawlTag } : undefined}
        defaults={squadDefaults}
        squadId={squad?.id}
      />
    </div>
  );
}
