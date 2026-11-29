import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { Types } from "mongoose";
import { cookies } from "next/headers";
import { cache } from "react";
import { getCurrentUser } from "./auth";
import { connectDB } from "./db";
import { getCurrentPlayer } from "./player-session";
import { listPlayerTeams } from "./services/players";
import { Series, Team, Tournament } from "@/models";

/**
 * Dos formas de "ser" un equipo:
 *  1) Código de 6 caracteres (o enlace privado): queda una cookie firmada "soy del equipo X".
 *  2) Cuenta de jugador (login con Google) vinculada al equipo: entra directo, sin código.
 */
const TEAM_COOKIE = "bt_team";
const DAYS = 3;

function key() {
  return new TextEncoder().encode(process.env.SESSION_SECRET ?? "");
}

export async function createTeamSession(teamId: string) {
  const token = await new SignJWT({ kind: "team" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(teamId)
    .setIssuedAt()
    .setExpirationTime(`${DAYS}d`)
    .sign(key());
  (await cookies()).set(TEAM_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DAYS * 24 * 60 * 60,
  });
}

export async function destroyTeamSession() {
  (await cookies()).delete(TEAM_COOKIE);
}

export interface TeamSession {
  teamId: string;
  tournamentId: string;
  tournamentSlug: string;
  name: string;
}

/** Equipo de la cookie de código (si existe y sigue aprobado). */
const getCodeTeamSession = cache(async (): Promise<TeamSession | null> => {
  const token = (await cookies()).get(TEAM_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    if (payload.kind !== "team" || !payload.sub || !Types.ObjectId.isValid(payload.sub)) return null;
    await connectDB();
    const team = await Team.findById(payload.sub, { name: 1, tournament: 1, registrationStatus: 1 }).lean();
    if (!team || team.registrationStatus !== "approved") return null;
    const tournament = await Tournament.findById(team.tournament, { slug: 1 }).lean();
    if (!tournament) return null;
    return { teamId: String(team._id), tournamentId: String(team.tournament), tournamentSlug: tournament.slug, name: team.name };
  } catch {
    return null;
  }
});

/** Equipos APROBADOS vinculados a la cuenta del jugador logueado (del torneo más activo primero). */
export const getPlayerTeamSessions = cache(async (): Promise<TeamSession[]> => {
  const player = await getCurrentPlayer();
  if (!player) return [];
  const teams = await listPlayerTeams(player.id);
  return teams
    .filter((t) => t.registrationStatus === "approved")
    .map((t) => ({ teamId: t.teamId, tournamentId: t.tournamentId, tournamentSlug: t.tournamentSlug, name: t.teamName }));
});

/**
 * Equipo con el que el visitante está "adentro". Si se pasa el torneo, prioriza el equipo
 * de ese torneo (un jugador puede tener equipos en varios torneos).
 */
export const getTeamSession = cache(async (tournamentId?: string): Promise<TeamSession | null> => {
  const byCode = await getCodeTeamSession();
  if (byCode && (!tournamentId || byCode.tournamentId === tournamentId)) return byCode;
  const mine = await getPlayerTeamSessions();
  if (tournamentId) return mine.find((t) => t.tournamentId === tournamentId) ?? byCode ?? null;
  return byCode ?? mine[0] ?? null;
});

export type RoomAccess =
  | { kind: "none" }
  | { kind: "staff"; name: string; userId: string }
  | { kind: "team"; slot: "A" | "B"; teamId: string; name: string; playerName?: string };

/** Quién puede ver la sala de una serie: el staff o los dos equipos que la juegan. */
export async function getRoomAccess(series: { teamA: unknown; teamB: unknown }): Promise<RoomAccess> {
  const user = await getCurrentUser();
  if (user) return { kind: "staff", name: user.name, userId: user.id };
  const a = series.teamA ? String(series.teamA) : null;
  const b = series.teamB ? String(series.teamB) : null;
  const player = await getCurrentPlayer();
  const candidates = [await getCodeTeamSession(), ...(await getPlayerTeamSessions())].filter(Boolean) as TeamSession[];
  for (const team of candidates) {
    const slot = team.teamId === a ? "A" : team.teamId === b ? "B" : null;
    if (slot) return { kind: "team", slot, teamId: team.teamId, name: team.name, playerName: player?.displayName };
  }
  return { kind: "none" };
}

export async function loadSeriesWithAccess(seriesId: string) {
  if (!Types.ObjectId.isValid(seriesId)) return null;
  await connectDB();
  const series = await Series.findById(seriesId).lean();
  if (!series) return null;
  return { series, access: await getRoomAccess(series) };
}
