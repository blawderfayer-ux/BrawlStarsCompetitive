import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { GoogleButton } from "@/components/google-button";
import { PlayerAvatar } from "@/components/player-avatar";
import { Container, EmptyState, TeamLogo } from "@/components/ui";
import { getCurrentPlayer } from "@/lib/player-session";
import { getMySquad, getSquadByCode } from "@/lib/services/squads";
import { SQUAD_MAX } from "@/models";
import { joinSquadAction } from "../../escuadra/actions";

export const metadata: Metadata = { title: "Invitación a escuadra" };

export default async function JoinPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const squad = await getSquadByCode(code);
  if (!squad) {
    return (
      <Container className="max-w-md py-12">
        <EmptyState title="Invitación vencida">Este link ya no sirve. Pídele uno nuevo al capitán de la escuadra.</EmptyState>
      </Container>
    );
  }
  const player = await getCurrentPlayer();
  if (player && squad.members.some((m) => m.playerId === player.id)) redirect("/escuadra");
  const mine = player ? await getMySquad(player.id) : null;

  return (
    <section className="paper cut-bottom relative isolate min-h-[70vh] pb-16">
      <div className="rays absolute inset-0 -z-10" aria-hidden />
      <Container className="max-w-lg pt-12 text-center">
        <span className="tag-skew text-sm">
          <span>Te invitaron a una escuadra</span>
        </span>
        <div className="mt-6 flex justify-center">
          <TeamLogo team={{ name: squad.name, color: squad.color, logoUrl: squad.logoUrl }} size={112} className="rotate-[-3deg] shadow-[5px_5px_0_0_#000]" />
        </div>
        <h1 className="title-sticker mt-5 text-[clamp(36px,10vw,60px)] uppercase leading-none">{squad.name}</h1>
        <div className="mt-4 flex justify-center -space-x-2">
          {squad.members.map((m) => (
            <PlayerAvatar key={m.playerId} name={m.displayName} picture={m.picture} size={40} />
          ))}
        </div>
        <p className="font-display mt-2 text-sm uppercase tracking-[0.18em] text-muted">
          {squad.members.length}/{SQUAD_MAX} jugadores
        </p>

        <div className="mx-auto mt-8 max-w-sm">
          {squad.full ? (
            <p className="card p-4 text-sm">La escuadra ya está llena.</p>
          ) : !player ? (
            <GoogleButton next={`/unirse/${squad.inviteCode}`} label="Entrar con Google y unirme" className="w-full" />
          ) : mine ? (
            <p className="card p-4 text-sm">
              Ya estás en <strong>{mine.name}</strong>. Sal de ella en{" "}
              <Link href="/escuadra" className="underline">
                Mi escuadra
              </Link>{" "}
              para unirte a esta.
            </p>
          ) : (
            <ActionForm action={joinSquadAction}>
              <input type="hidden" name="code" value={squad.inviteCode} />
              <SubmitButton className="btn-primary w-full" pendingText="Uniéndote…">
                Unirme como {player.displayName}
              </SubmitButton>
            </ActionForm>
          )}
        </div>
      </Container>
    </section>
  );
}
