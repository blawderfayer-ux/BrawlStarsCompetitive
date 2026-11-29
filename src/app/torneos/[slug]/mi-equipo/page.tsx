import type { Metadata } from "next";
import Link from "next/link";
import { MyTeamPanel } from "@/components/my-team";
import { GoogleButton } from "@/components/google-button";
import { TeamCodeLogin } from "@/components/team-code-login";
import { getCurrentPlayer } from "@/lib/player-session";
import { getTeamSession } from "@/lib/team-session";
import { teamLoginAction } from "../../actions";
import { loadTournament } from "../data";

export const metadata: Metadata = { title: "Mi equipo" };

/** La página de cada jugador: entra con su código y ve su partida, su rival y la sala. */
export default async function MyTeamPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { tournament, teams, series } = await loadTournament(slug);
  const session = await getTeamSession(tournament.id);
  const team = session?.tournamentId === tournament.id ? teams.find((t) => t.id === session.teamId) : undefined;

  if (team) {
    return (
      <div className="mx-auto max-w-xl">
        <MyTeamPanel slug={slug} tournament={tournament} team={team} series={series} />
      </div>
    );
  }

  const player = await getCurrentPlayer();
  return (
    <div className="mx-auto max-w-md space-y-4">
      {player ? (
        <p className="card border-l-4 !border-l-brand px-4 py-3 text-sm">
          Hola <strong>{player.displayName}</strong>: tu cuenta todavía no está ligada a un equipo de este torneo. Escribe el
          código una sola vez y desde ahí entras directo.
        </p>
      ) : (
        <div className="card space-y-3 p-4">
          <p className="title-ink text-xl leading-tight">Entra con tu cuenta</p>
          <p className="text-sm text-muted">Si inscribiste tu equipo con Google o pusiste tu tag en tu perfil, entras directo a tu partida.</p>
          <GoogleButton next={`/torneos/${slug}/mi-equipo`} className="w-full" />
          <p className="font-display text-center text-xs uppercase tracking-[0.2em] text-muted">o con el código</p>
        </div>
      )}
      <TeamCodeLogin
        action={teamLoginAction}
        slug={slug}
        tournamentId={tournament.id}
        intro={<p>Escribe el código de 6 letras de tu equipo. Con eso verás tu partida, tu rival y la sala para reportar.</p>}
      />
      {tournament.status === "registration_open" ? (
        <p className="text-center text-sm text-muted">
          ¿Todavía no tienes equipo?{" "}
          <Link href={`/torneos/${slug}/inscripcion`} className="font-bold text-text underline">
            Inscríbelo aquí
          </Link>
        </p>
      ) : null}
      <Link href="/como-jugar" className="block text-center text-sm font-bold text-muted underline">
        ¿Primera vez? Mira cómo funciona
      </Link>
    </div>
  );
}
