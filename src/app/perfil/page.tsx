import { ChevronRight, LogOut } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { PlayerAvatar } from "@/components/player-avatar";
import { Container, SectionTitle, StatusBadge, TeamLogo } from "@/components/ui";
import { REGISTRATION_STATUS, TOURNAMENT_STATUS } from "@/lib/labels";
import { getCurrentPlayer, safeNext } from "@/lib/player-session";
import { listPlayerTeams } from "@/lib/services/players";
import { getMySquad } from "@/lib/services/squads";
import { logoutAction, unlinkTeamAction, updateProfileAction } from "./actions";

export const metadata: Metadata = { title: "Mi perfil" };

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ bienvenida?: string; next?: string }> }) {
  const player = await getCurrentPlayer();
  if (!player) redirect("/entrar?next=/perfil");
  const { bienvenida, next } = await searchParams;
  const [teams, squad] = await Promise.all([listPlayerTeams(player.id), getMySquad(player.id)]);
  const welcome = bienvenida === "1" || !player.profileDone;
  const continueTo = next ? safeNext(next, "/") : null;

  return (
    <>
      <section className="paper cut-bottom relative isolate pb-12">
        <div className="rays absolute inset-0 -z-10" aria-hidden />
        <Container className="flex flex-col gap-5 pt-10 sm:flex-row sm:items-end">
          <PlayerAvatar name={player.displayName} picture={player.picture} size={96} className="rotate-[-3deg] shadow-[5px_5px_0_0_#000]" />
          <div className="min-w-0 flex-1">
            <span className="tag-skew text-xs">
              <span>{welcome ? "Bienvenido al competitivo" : "Perfil de jugador"}</span>
            </span>
            <h1 className="title-sticker mt-3 truncate text-[clamp(36px,9vw,60px)] uppercase leading-none">{player.displayName}</h1>
            <p className="font-display mt-2 text-sm uppercase tracking-[0.18em] text-muted">
              {player.brawlTag || "Sin tag de Brawl"} · {player.email}
            </p>
            {player.bio ? <p className="mt-2 max-w-lg text-sm italic">“{player.bio}”</p> : null}
          </div>
          <form action={logoutAction}>
            <button type="submit" className="btn btn-secondary btn-sm">
              <LogOut size={15} /> Salir
            </button>
          </form>
        </Container>
      </section>

      <Container className="grid gap-10 py-10 lg:grid-cols-[1fr_1fr]">
        <section>
          <SectionTitle>{welcome ? "Arma tu perfil" : "Editar perfil"}</SectionTitle>
          {welcome ? (
            <p className="mb-4 text-sm text-muted">
              Elige el apodo que verán en el chat de las partidas. Si pones tu tag de Brawl Stars, te vinculamos solo con
              los equipos donde ya figuras.
            </p>
          ) : null}
          <ActionForm action={updateProfileAction} className="card space-y-4 p-4">
            <div>
              <label className="label" htmlFor="displayName">
                Apodo competitivo
              </label>
              <input id="displayName" name="displayName" className="input" required minLength={2} maxLength={24} defaultValue={player.displayName} />
            </div>
            <div>
              <label className="label" htmlFor="brawlTag">
                Tag de Brawl Stars
              </label>
              <input
                id="brawlTag"
                name="brawlTag"
                className="input font-mono uppercase"
                placeholder="#2PP0Q8L"
                maxLength={14}
                defaultValue={player.brawlTag}
                autoComplete="off"
              />
              <p className="mt-1 text-xs text-muted">En el juego: toca tu perfil, el tag está debajo de tu nombre.</p>
            </div>
            <div>
              <label className="label" htmlFor="bio">
                Tu frase (opcional)
              </label>
              <input id="bio" name="bio" className="input" maxLength={140} defaultValue={player.bio} placeholder="Main tanque, cero miedo." />
            </div>
            <div className="flex flex-wrap gap-3">
              <SubmitButton>Guardar perfil</SubmitButton>
              {continueTo && continueTo !== "/perfil" ? (
                <Link href={continueTo} className="btn btn-ghost">
                  Continuar <ChevronRight size={16} />
                </Link>
              ) : null}
            </div>
          </ActionForm>
        </section>

        <section className="space-y-10">
          <div>
          <SectionTitle>Mi escuadra</SectionTitle>
          {squad ? (
            <Link href="/escuadra" className="card flex items-center gap-3 p-3">
              <TeamLogo team={{ name: squad.name, color: squad.color, logoUrl: squad.logoUrl }} size={52} />
              <div className="min-w-0 flex-1">
                <p className="title-ink truncate text-2xl uppercase leading-none">{squad.name}</p>
                <div className="mt-1.5 flex -space-x-1.5">
                  {squad.members.map((m) => (
                    <PlayerAvatar key={m.playerId} name={m.displayName} picture={m.picture} size={26} />
                  ))}
                </div>
              </div>
              <ChevronRight className="text-muted" />
            </Link>
          ) : (
            <div className="card flex flex-col gap-3 border-dashed p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted">Arma tu equipo fijo con tus amigos (3 + 1 suplente) e invítalos con un link.</p>
              <Link href="/escuadra" className="btn btn-primary btn-sm shrink-0">
                Crear escuadra
              </Link>
            </div>
          )}
          </div>
          <div>
          <SectionTitle>Mis equipos</SectionTitle>
          {teams.length ? (
            <ul className="space-y-3">
              {teams.map((t) => (
                <li key={t.teamId} className="card ticket p-3">
                  <div className="flex items-center gap-3">
                    <TeamLogo team={{ name: t.teamName, color: t.teamColor, logoUrl: t.hasLogo ? `/api/logos/${t.teamId}` : null }} size={44} />
                    <div className="min-w-0 flex-1">
                      <p className="font-display truncate text-lg uppercase leading-tight">{t.teamName}</p>
                      <p className="truncate text-xs text-muted">{t.tournamentName}</p>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        <StatusBadge map={TOURNAMENT_STATUS} value={t.tournamentStatus} />
                        {t.registrationStatus !== "approved" ? <StatusBadge map={REGISTRATION_STATUS} value={t.registrationStatus} /> : null}
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {t.registrationStatus === "approved" ? (
                      <Link href={`/torneos/${t.tournamentSlug}/mi-equipo`} className="btn btn-primary btn-sm">
                        Ir a mi partida
                      </Link>
                    ) : (
                      <Link href={`/torneos/${t.tournamentSlug}`} className="btn btn-ghost btn-sm">
                        Ver torneo
                      </Link>
                    )}
                    <ActionForm action={unlinkTeamAction} confirm={`¿Quitar a ${t.teamName} de tu cuenta?`} showSuccess={false}>
                      <input type="hidden" name="teamId" value={t.teamId} />
                      <SubmitButton className="btn-ghost btn-sm" pendingText="Quitando…">
                        Quitar
                      </SubmitButton>
                    </ActionForm>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="card border-dashed p-5 text-sm text-muted">
              <p className="font-display text-base uppercase text-text">Todavía no tienes equipos</p>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>Inscribe un equipo estando logueado, o</li>
                <li>pon tu tag de Brawl aquí (si ya figuras en un equipo, te encontramos), o</li>
                <li>entra una vez con el código de 6 letras de tu equipo en “Mi equipo”.</li>
              </ul>
              <Link href="/torneos" className="btn btn-ghost btn-sm mt-4">
                Ver torneos
              </Link>
            </div>
          )}
          </div>
        </section>
      </Container>
    </>
  );
}
