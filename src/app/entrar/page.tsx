import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { GoogleButton } from "@/components/google-button";
import { Container } from "@/components/ui";
import { googleConfigured } from "@/lib/google-oauth";
import { getCurrentPlayer, safeNext } from "@/lib/player-session";

export const metadata: Metadata = { title: "Entrar" };

const ERRORS: Record<string, string> = {
  config: "El login con Google todavía no está configurado en el servidor. Avísale a la organización.",
  cancelado: "Cancelaste el inicio de sesión con Google.",
  sesion: "La sesión de login expiró. Vuelve a intentarlo.",
  google: "Google no pudo confirmar tu cuenta. Intenta de nuevo en un momento.",
};

const PERKS = [
  ["Tu perfil competitivo", "Apodo, tag de Brawl y tu frase. Es lo que ven los demás en el chat."],
  ["Entras directo a tu partida", "Tu cuenta queda ligada a tu equipo: nada de andar buscando el código."],
  ["Todos tus torneos", "Tus equipos, partidas y resultados en un solo lugar."],
];

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  const target = safeNext(next, "/perfil");
  if (await getCurrentPlayer()) redirect(target);
  return (
    <section className="paper cut-bottom relative isolate pb-16">
      <div className="rays absolute inset-0 -z-10" aria-hidden />
      <Container className="grid max-w-4xl items-center gap-10 pt-12 md:grid-cols-[1fr_1.1fr]">
        <div className="relative mx-auto w-48 md:w-full md:max-w-xs">
          <Image src="/img/emblema.webp" alt="FICCT Sans Frontiers" width={512} height={512} priority className="h-auto w-full rotate-[-6deg] drop-shadow-[6px_8px_0_rgba(0,0,0,0.2)]" />
        </div>
        <div>
          <span className="tag-skew text-sm">
            <span>Cuenta de jugador</span>
          </span>
          <h1 className="mt-4 uppercase leading-[0.9]">
            <span className="title-ink block text-[clamp(34px,9vw,54px)] text-paper-ink">Entra al</span>
            <span className="title-sticker block text-[clamp(42px,11vw,70px)]">competitivo</span>
          </h1>
          {error && ERRORS[error] ? (
            <p className="mt-4 border-l-4 border-brand bg-white px-3 py-2 text-sm font-semibold">{ERRORS[error]}</p>
          ) : null}
          <ul className="mt-5 space-y-3">
            {PERKS.map(([t, d], i) => (
              <li key={t} className="flex gap-3">
                <span className="title-ink w-8 shrink-0 text-2xl leading-none text-brand">{String(i + 1).padStart(2, "0")}</span>
                <span>
                  <span className="font-display block uppercase tracking-wide">{t}</span>
                  <span className="text-sm text-muted">{d}</span>
                </span>
              </li>
            ))}
          </ul>
          <GoogleButton next={target} className="mt-7 w-full sm:w-auto" />
          {!googleConfigured() ? (
            <p className="mt-3 text-xs text-muted">(Falta configurar GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET en el servidor.)</p>
          ) : null}
          <p className="mt-4 text-xs text-muted">Solo usamos tu nombre, correo y foto de Google. No publicamos tu correo.{" "}
            <a href="/privacidad" className="underline">
              Política de privacidad
            </a></p>
        </div>
      </Container>
    </section>
  );
}
