import { NextResponse, type NextRequest } from "next/server";
import { authorizationUrl, googleConfigured, newOAuthState, OAUTH_COOKIE, publicOrigin } from "@/lib/google-oauth";
import { safeNext } from "@/lib/player-session";

/** Paso 1 del login: guarda state + PKCE en una cookie corta y manda a Google. */
export async function GET(request: NextRequest) {
  const origin = publicOrigin(request);
  const next = safeNext(request.nextUrl.searchParams.get("next"));
  if (!googleConfigured()) {
    return NextResponse.redirect(new URL("/entrar?error=config", origin));
  }
  const { state, verifier, challenge } = newOAuthState();
  const res = NextResponse.redirect(authorizationUrl(origin, state, challenge));
  res.cookies.set(OAUTH_COOKIE, JSON.stringify({ state, verifier, next }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth/google",
    maxAge: 10 * 60,
  });
  return res;
}
