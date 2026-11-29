import { NextResponse, type NextRequest } from "next/server";
import { exchangeCode, OAUTH_COOKIE, publicOrigin } from "@/lib/google-oauth";
import { createPlayerSession, safeNext } from "@/lib/player-session";
import { createSession } from "@/lib/auth";
import { ensureGoogleStaffUser, googleStaffRole } from "@/lib/services/google-staff";
import { linkTeamsByTag, upsertGooglePlayer } from "@/lib/services/players";
import { Player } from "@/models";

/** Paso 2: Google vuelve con ?code&state. Se verifica, se crea/actualiza la cuenta y se abre la sesión. */
export async function GET(request: NextRequest) {
  const origin = publicOrigin(request);
  const fail = (reason: string) => {
    const res = NextResponse.redirect(new URL(`/entrar?error=${reason}`, origin));
    res.cookies.delete({ name: OAUTH_COOKIE, path: "/api/auth/google" });
    return res;
  };

  const params = request.nextUrl.searchParams;
  if (params.get("error")) return fail("cancelado");
  const code = params.get("code");
  const state = params.get("state");
  let saved: { state?: string; verifier?: string; next?: string } = {};
  try {
    saved = JSON.parse(request.cookies.get(OAUTH_COOKIE)?.value ?? "{}");
  } catch {
    saved = {};
  }
  if (!code || !state || !saved.state || state !== saved.state || !saved.verifier) return fail("sesion");

  try {
    const identity = await exchangeCode(origin, code, saved.verifier);
    const { id, isNew } = await upsertGooglePlayer(identity);
    await createPlayerSession(id);
    const player = await Player.findById(id, { brawlTag: 1 }).lean();
    if (player?.brawlTag) await linkTeamsByTag(id, player.brawlTag);
    // Correos autorizados como organizadores (admin o árbitro): también abren la sesión del panel.
    const staffRole = googleStaffRole(identity.email);
    if (staffRole) {
      await createSession(await ensureGoogleStaffUser(identity.email, identity.name, staffRole));
      if (saved.next?.startsWith("/admin")) {
        const res = NextResponse.redirect(new URL(safeNext(saved.next, "/admin"), origin));
        res.cookies.delete({ name: OAUTH_COOKIE, path: "/api/auth/google" });
        return res;
      }
    }
    const next = isNew ? `/perfil?bienvenida=1&next=${encodeURIComponent(safeNext(saved.next, "/"))}` : safeNext(saved.next, "/perfil");
    const res = NextResponse.redirect(new URL(next, origin));
    res.cookies.delete({ name: OAUTH_COOKIE, path: "/api/auth/google" });
    return res;
  } catch (err) {
    console.error("Login con Google falló:", err);
    return fail("google");
  }
}
