import { NextResponse, type NextRequest } from "next/server";
import { createPlayerSession, safeNext } from "@/lib/player-session";
import { upsertGooglePlayer } from "@/lib/services/players";

/**
 * SOLO DESARROLLO LOCAL: simula un login de Google para probar sin credenciales.
 * Requiere NODE_ENV=development y ALLOW_DEV_LOGIN=1; en producción siempre responde 404.
 */
export async function GET(request: NextRequest) {
  if (process.env.NODE_ENV !== "development" || process.env.ALLOW_DEV_LOGIN !== "1") {
    return new NextResponse("Not found", { status: 404 });
  }
  const p = request.nextUrl.searchParams;
  const email = p.get("email") || "jugador@demo.local";
  const { id } = await upsertGooglePlayer({ sub: `dev-${email}`, email, name: p.get("name") || "Jugador Demo", picture: "" });
  await createPlayerSession(id);
  return NextResponse.redirect(new URL(safeNext(p.get("next"), "/perfil"), request.url));
}
