"use server";

import { redirect } from "next/navigation";
import { file, runAction, str, type ActionResult } from "@/lib/action-result";
import { getCurrentPlayer } from "@/lib/player-session";
import {
  createSquad,
  deleteSquad,
  joinSquad,
  leaveSquad,
  regenerateInvite,
  removeSquadMember,
  setSquadRole,
  updateSquad,
} from "@/lib/services/squads";
import { AuthError } from "@/lib/auth";

async function me() {
  const player = await getCurrentPlayer();
  if (!player) throw new AuthError("Tu sesión expiró. Vuelve a entrar con Google.");
  return player;
}

export async function createSquadAction(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const p = await me();
    await createSquad(p.id, { name: str(form, "name"), color: str(form, "color") || "#d3122f" }, file(form, "logo"));
  }, "¡Escuadra creada! Ahora invita a tus amigos con el link.");
}

export async function updateSquadAction(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const p = await me();
    await updateSquad(
      p.id,
      { name: str(form, "name"), color: str(form, "color") || "#d3122f" },
      file(form, "logo"),
      str(form, "removeLogo") === "1",
    );
  }, "Escuadra actualizada.");
}

export async function joinSquadAction(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const result = await runAction(async () => {
    const p = await me();
    return joinSquad(p.id, str(form, "code"));
  });
  if (result.ok) redirect("/escuadra?unido=1");
  return result;
}

export async function removeMemberAction(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const p = await me();
    await removeSquadMember(p.id, str(form, "playerId"));
  }, "Se sacó a la persona de la escuadra.");
}

export async function setRoleAction(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const p = await me();
    await setSquadRole(p.id, str(form, "playerId"), str(form, "role") === "sub" ? "sub" : "player");
  });
}

export async function leaveSquadAction(): Promise<ActionResult> {
  return runAction(async () => {
    const p = await me();
    await leaveSquad(p.id);
  }, "Saliste de la escuadra.");
}

export async function deleteSquadAction(): Promise<ActionResult> {
  return runAction(async () => {
    const p = await me();
    await deleteSquad(p.id);
  }, "Escuadra eliminada.");
}

export async function regenerateInviteAction(): Promise<ActionResult> {
  return runAction(async () => {
    const p = await me();
    await regenerateInvite(p.id);
  }, "Link nuevo listo. El anterior ya no sirve.");
}
