import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { Types } from "mongoose";
import { cookies } from "next/headers";
import { cache } from "react";
import { connectDB } from "./db";
import { Player } from "@/models";

/**
 * Sesión del JUGADOR (cuenta de Google). Es distinta de la del staff (bt_session) y de la
 * cookie de equipo (bt_team): un jugador logueado entra directo como su equipo si su cuenta
 * está vinculada a él (ver getTeamSession).
 */
export const PLAYER_COOKIE = "bt_player";
const DAYS = 30;

function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("Falta SESSION_SECRET (mínimo 32 caracteres).");
  return new TextEncoder().encode(secret);
}

export async function createPlayerSession(playerId: string) {
  const token = await new SignJWT({ kind: "player" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(playerId)
    .setIssuedAt()
    .setExpirationTime(`${DAYS}d`)
    .sign(key());
  (await cookies()).set(PLAYER_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DAYS * 24 * 60 * 60,
  });
}

export async function destroyPlayerSession() {
  (await cookies()).delete(PLAYER_COOKIE);
}

export interface PlayerView {
  id: string;
  email: string;
  displayName: string;
  brawlTag: string;
  bio: string;
  picture: string;
  profileDone: boolean;
}

export const getCurrentPlayer = cache(async (): Promise<PlayerView | null> => {
  const token = (await cookies()).get(PLAYER_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    if (payload.kind !== "player" || !payload.sub || !Types.ObjectId.isValid(payload.sub)) return null;
    await connectDB();
    const p = await Player.findById(payload.sub).lean();
    if (!p) return null;
    return {
      id: String(p._id),
      email: p.email,
      displayName: p.displayName,
      brawlTag: p.brawlTag,
      bio: p.bio,
      picture: p.picture,
      profileDone: p.profileDone,
    };
  } catch {
    return null;
  }
});

/** Solo rutas internas (evita redirecciones a otros sitios después del login). */
export function safeNext(next: string | null | undefined, fallback = "/perfil") {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return fallback;
  return next;
}
