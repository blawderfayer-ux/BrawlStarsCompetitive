"use server";

import { redirect } from "next/navigation";
import { runAction, str, type ActionResult } from "@/lib/action-result";
import { destroyPlayerSession, getCurrentPlayer } from "@/lib/player-session";
import { unlinkPlayerFromTeam, updateProfile } from "@/lib/services/players";
import { UserError } from "@/lib/services/tx";
import { destroyTeamSession } from "@/lib/team-session";

export async function updateProfileAction(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const player = await getCurrentPlayer();
  if (!player) return { ok: false, error: "Tu sesión expiró. Vuelve a entrar con Google." };
  const result = await runAction(async () => {
    const { linked } = await updateProfile(player.id, {
      displayName: str(form, "displayName"),
      brawlTag: str(form, "brawlTag"),
      bio: str(form, "bio"),
    });
    return linked;
  });
  if (!result.ok) return result;
  const linked = Number(result.data ?? 0);
  return {
    ok: true,
    message: linked
      ? `Perfil guardado. Te encontramos en ${linked} equipo${linked > 1 ? "s" : ""} por tu tag.`
      : "Perfil guardado.",
  };
}

export async function unlinkTeamAction(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const player = await getCurrentPlayer();
  if (!player) return { ok: false, error: "Tu sesión expiró." };
  return runAction(async () => {
    const teamId = str(form, "teamId");
    if (!teamId) throw new UserError("Equipo inválido.");
    await unlinkPlayerFromTeam(player.id, teamId);
  }, "Se quitó el equipo de tu cuenta.");
}

export async function logoutAction() {
  await destroyPlayerSession();
  await destroyTeamSession();
  redirect("/");
}
