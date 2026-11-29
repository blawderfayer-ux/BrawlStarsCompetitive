import { Crown, RefreshCw } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { InviteLink } from "@/components/invite-link";
import { PlayerAvatar } from "@/components/player-avatar";
import { SquadForm } from "@/components/squad-form";
import { Container, SectionTitle, TeamLogo } from "@/components/ui";
import { getCurrentPlayer } from "@/lib/player-session";
import { getMySquad } from "@/lib/services/squads";
import { SQUAD_MAX } from "@/models";
import {
  createSquadAction,
  deleteSquadAction,
  joinSquadAction,
  leaveSquadAction,
  regenerateInviteAction,
  removeMemberAction,
  setRoleAction,
  updateSquadAction,
} from "./actions";

export const metadata: Metadata = { title: "Mi escuadra" };

const ROLE_LABEL = { captain: "Capitán", player: "Titular", sub: "Suplente" } as const;

export default async function SquadPage({ searchParams }: { searchParams: Promise<{ unido?: string }> }) {
  const player = await getCurrentPlayer();
  if (!player) redirect("/entrar?next=/escuadra");
  const { unido } = await searchParams;
  const squad = await getMySquad(player.id);
  const isOwner = squad?.ownerId === player.id;

  if (!squad) {
    return (
      <Container className="grid gap-10 py-10 lg:grid-cols-2">
        <section>
          <SectionTitle>Crea tu escuadra</SectionTitle>
          <p className="mb-4 text-sm text-muted">
            Tu equipo fijo: 3 titulares y 1 suplente. Invitas a tus amigos con un link y, cuando abran un torneo, la
            inscribes en un toque.
          </p>
          <SquadForm action={createSquadAction} submitLabel="Crear escuadra" />
        </section>
        <section>
          <SectionTitle>¿Te invitaron?</SectionTitle>
          <p className="mb-4 text-sm text-muted">Abre el link que te pasaron o pega aquí el código de 8 letras.</p>
          <ActionForm action={joinSquadAction} className="card space-y-3 p-4">
            <label className="label" htmlFor="code">
              Código de invitación
            </label>
            <input id="code" name="code" className="input font-mono uppercase tracking-[0.3em]" maxLength={10} required placeholder="K7M4QX2P" autoComplete="off" />
            <SubmitButton className="btn-secondary">Unirme</SubmitButton>
          </ActionForm>
        </section>
      </Container>
    );
  }

  return (
    <>
      <section className="paper cut-bottom relative isolate pb-12">
        <div className="rays absolute inset-0 -z-10" aria-hidden />
        <Container className="flex flex-col gap-5 pt-10 sm:flex-row sm:items-end">
          <TeamLogo team={{ name: squad.name, color: squad.color, logoUrl: squad.logoUrl }} size={104} className="rotate-[-3deg] shadow-[5px_5px_0_0_#000]" />
          <div className="min-w-0 flex-1">
            <span className="tag-skew text-xs">
              <span>{unido ? "¡Ya estás adentro!" : "Escuadra"}</span>
            </span>
            <h1 className="title-sticker mt-3 truncate text-[clamp(36px,9vw,64px)] uppercase leading-none">{squad.name}</h1>
            <p className="font-display mt-2 text-sm uppercase tracking-[0.18em] text-muted">
              {squad.members.length}/{SQUAD_MAX} jugadores · {squad.members.filter((m) => m.role !== "sub").length}/3 titulares
            </p>
          </div>
          <Link href="/torneos" className="btn btn-primary">
            Inscribir en un torneo
          </Link>
        </Container>
      </section>

      <Container className="grid gap-10 py-10 lg:grid-cols-[1.1fr_1fr]">
        <section>
          <SectionTitle>Plantel</SectionTitle>
          <ul className="space-y-2.5">
            {squad.members.map((m) => (
              <li key={m.playerId} className="card flex flex-wrap items-center gap-3 p-3">
                <PlayerAvatar name={m.displayName} picture={m.picture} size={46} />
                <div className="min-w-0 flex-1">
                  <p className="font-display flex items-center gap-1.5 truncate text-lg uppercase leading-tight">
                    {m.role === "captain" ? <Crown size={15} className="shrink-0 text-brand" /> : null}
                    {m.displayName}
                    {m.playerId === player.id ? <span className="text-xs text-muted">(tú)</span> : null}
                  </p>
                  <p className="text-xs text-muted">
                    {ROLE_LABEL[m.role]} · {m.brawlTag || "sin tag"}
                  </p>
                </div>
                {isOwner && m.role !== "captain" ? (
                  <div className="flex gap-2">
                    <ActionForm action={setRoleAction} showSuccess={false}>
                      <input type="hidden" name="playerId" value={m.playerId} />
                      <input type="hidden" name="role" value={m.role === "sub" ? "player" : "sub"} />
                      <SubmitButton className="btn-ghost btn-sm" pendingText="…">
                        {m.role === "sub" ? "Hacer titular" : "Hacer suplente"}
                      </SubmitButton>
                    </ActionForm>
                    <ActionForm action={removeMemberAction} confirm={`¿Sacar a ${m.displayName} de la escuadra?`} showSuccess={false}>
                      <input type="hidden" name="playerId" value={m.playerId} />
                      <SubmitButton className="btn-ghost btn-sm" pendingText="…">
                        Sacar
                      </SubmitButton>
                    </ActionForm>
                  </div>
                ) : null}
              </li>
            ))}
            {Array.from({ length: SQUAD_MAX - squad.members.length }, (_, i) => (
              <li key={`vacio-${i}`} className="card flex items-center gap-3 border-dashed p-3 text-sm text-muted">
                <span className="inline-flex h-[46px] w-[46px] items-center justify-center rounded-[3px] border-2 border-dashed border-line text-xl">+</span>
                {squad.members.length + i < 3 ? "Lugar de titular libre" : "Lugar de suplente libre"}
              </li>
            ))}
          </ul>
          {!squad.members.some((m) => m.playerId === player.id && m.brawlTag) ? (
            <p className="mt-3 text-xs text-muted">
              Consejo: pon tu tag en <Link href="/perfil" className="underline">tu perfil</Link> para que la inscripción salga completa.
            </p>
          ) : null}
        </section>

        <section className="space-y-8">
          {!squad.full ? (
            <div>
              <SectionTitle>Invitar amigos</SectionTitle>
              <p className="mb-3 text-sm text-muted">Pásales este link. Entran con Google y quedan en tu escuadra.</p>
              <InviteLink code={squad.inviteCode} squadName={squad.name} />
              {isOwner ? (
                <ActionForm action={regenerateInviteAction} className="mt-2">
                  <SubmitButton className="btn-ghost btn-sm" pendingText="Generando…">
                    <RefreshCw size={13} /> Cambiar link
                  </SubmitButton>
                </ActionForm>
              ) : null}
            </div>
          ) : (
            <p className="card p-4 text-sm">La escuadra está completa: 3 titulares y 1 suplente.</p>
          )}

          {isOwner ? (
            <div>
              <SectionTitle>Editar escuadra</SectionTitle>
              <SquadForm action={updateSquadAction} defaults={{ name: squad.name, color: squad.color, logoUrl: squad.logoUrl }} submitLabel="Guardar cambios" />
            </div>
          ) : null}

          <div className="flex flex-wrap gap-3">
            <ActionForm
              action={leaveSquadAction}
              confirm={isOwner && squad.members.length > 1 ? "Si sales, la capitanía pasa al más antiguo. ¿Salir?" : "¿Salir de la escuadra?"}
            >
              <SubmitButton className="btn-ghost btn-sm">Salir de la escuadra</SubmitButton>
            </ActionForm>
            {isOwner ? (
              <ActionForm action={deleteSquadAction} confirm="¿Eliminar la escuadra para todos? No se puede deshacer.">
                <SubmitButton className="btn-danger btn-sm">Eliminar escuadra</SubmitButton>
              </ActionForm>
            ) : null}
          </div>
        </section>
      </Container>
    </>
  );
}
