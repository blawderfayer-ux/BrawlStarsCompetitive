import type { Metadata, Viewport } from "next";
import { Archivo, Lilita_One, Oswald } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { DEFAULT_OG_IMAGE, siteUrl } from "@/lib/site";
import { PlayerAvatar } from "@/components/player-avatar";
import { getCurrentPlayer } from "@/lib/player-session";
import { getTeamSession } from "@/lib/team-session";
import "./globals.css";

// Todas las páginas leen datos en vivo de MongoDB.
export const dynamic = "force-dynamic";

// Tipografías de los afiches del partido: Lilita (titulares sticker), Oswald (rótulos) y Archivo (texto).
const title = Lilita_One({ variable: "--font-title", subsets: ["latin"], weight: "400" });
const display = Oswald({ variable: "--font-display", subsets: ["latin"], weight: ["500", "600", "700"] });
const body = Archivo({ variable: "--font-body", subsets: ["latin"], weight: ["400", "500", "600", "700", "800"] });

const SITE_NAME = "Torneos UAGRM";
const DESCRIPTION = "Torneos 3v3 de Brawl Stars en la UAGRM: inscripción, bracket, tu partida y resultados en vivo desde el celular.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  description: DESCRIPTION,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "es_BO",
    title: SITE_NAME,
    description: DESCRIPTION,
    images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image", images: [DEFAULT_OG_IMAGE] },
};

export const viewport: Viewport = {
  themeColor: "#0c0c0c",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Si el jugador ya entró con el código de su equipo, el botón "Mi equipo" queda siempre a mano.
  const [team, player] = await Promise.all([getTeamSession(), getCurrentPlayer()]);
  return (
    <html lang="es" className={`${title.variable} ${display.variable} ${body.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col font-sans font-medium">
        <header className="sticky top-0 z-30 border-b-2 border-brand bg-ink">
          <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4">
            <Link href="/" className="group flex min-w-0 items-center gap-2.5" aria-label="Torneos UAGRM, inicio">
              <Image src="/img/emblema.webp" alt="" width={38} height={38} priority className="h-[38px] w-[38px] object-contain transition-transform group-hover:-rotate-6" />
              <span className="flex min-w-0 flex-col leading-none">
                <span className="title-ink whitespace-nowrap text-[18px] leading-none tracking-wide text-paper min-[400px]:text-[21px]">
                  TORNEOS <span className="text-brand">UAGRM</span>
                </span>
                <span className="font-display mt-0.5 hidden text-[10px] uppercase tracking-[0.28em] text-muted min-[380px]:block">
                  FICCT Sans Frontiers
                </span>
              </span>
            </Link>
            <nav className="font-display flex shrink-0 items-center gap-3 text-[14px] uppercase tracking-wider text-muted sm:gap-5 sm:text-[15px]">
              {team ? (
                <Link
                  href={`/torneos/${team.tournamentSlug}/mi-equipo`}
                  className="whitespace-nowrap border-2 border-ink bg-brand px-2.5 py-1 text-white shadow-[3px_3px_0_0_#000]"
                >
                  Mi equipo
                </Link>
              ) : null}
              <Link href="/torneos" className={team ? "hidden hover:text-paper min-[460px]:inline" : "hidden hover:text-paper min-[360px]:inline"}>
                Torneos
              </Link>
              <Link href="/ranking" className={team ? "hidden hover:text-paper sm:inline" : "hidden hover:text-paper min-[480px]:inline"}>
                Ranking
              </Link>
              <Link href="/como-jugar" className="hidden hover:text-paper md:inline">
                Ayuda
              </Link>
              {player ? (
                <Link href="/perfil" className="flex items-center gap-2 hover:text-paper" aria-label="Mi perfil">
                  <PlayerAvatar name={player.displayName} picture={player.picture} size={30} />
                  <span className="hidden max-w-[110px] truncate text-paper lg:inline">{player.displayName}</span>
                </Link>
              ) : (
                <Link
                  href="/entrar"
                  className="whitespace-nowrap border-2 border-paper/60 px-2.5 py-0.5 text-paper transition-colors hover:border-brand hover:bg-brand"
                >
                  Entrar
                </Link>
              )}
            </nav>
          </div>
        </header>
        <div className="flex-1">{children}</div>
        <footer className="relative mt-16 overflow-hidden border-t-2 border-brand bg-ink">
          <Image
            src="/img/emblema.webp"
            alt=""
            width={360}
            height={360}
            className="pointer-events-none absolute -right-16 -bottom-20 w-64 rotate-[-8deg] opacity-[0.07] sm:w-80"
          />
          <div className="relative mx-auto w-full max-w-5xl px-4 py-10">
            <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-3">
                <Image src="/img/emblema.webp" alt="" width={56} height={56} className="h-14 w-14 object-contain" />
                <div>
                  <p className="title-ink text-2xl leading-none text-paper">
                    TORNEOS <span className="text-brand">UAGRM</span>
                  </p>
                  <p className="font-display mt-1 text-xs uppercase tracking-[0.25em] text-muted">Organiza FICCT Sans Frontiers</p>
                  <p className="mt-3 max-w-xs text-sm text-muted">
                    Torneos 3v3 de Brawl Stars: inscripción, bracket, partidas y resultados en vivo.
                  </p>
                </div>
              </div>
              <nav className="font-display grid grid-cols-2 gap-x-10 gap-y-2 text-sm uppercase tracking-wider text-muted">
                <Link href="/torneos" className="hover:text-paper">Torneos</Link>
                <Link href="/ranking" className="hover:text-paper">Ranking</Link>
                <Link href="/como-jugar" className="hover:text-paper">Cómo jugar</Link>
                <Link href={player ? "/perfil" : "/entrar"} className="hover:text-paper">{player ? "Mi perfil" : "Entrar"}</Link>
                <Link href="/escuadra" className="hover:text-paper">Mi escuadra</Link>
                <Link href="/admin" className="hover:text-paper">Organizadores</Link>
                <Link href="/privacidad" className="hover:text-paper">Privacidad</Link>
              </nav>
            </div>
            <p className="mt-10 border-t border-line pt-4 text-xs text-muted">
              This material is unofficial and is not endorsed by Supercell. For more information see{" "}
              <a href="https://supercell.com/en/fan-content-policy/" className="underline hover:text-paper" target="_blank" rel="noreferrer">
                Supercell&apos;s Fan Content Policy
              </a>
              . Plataforma independiente de organización de torneos.
            </p>
            <p className="font-display mt-3 flex flex-wrap items-center gap-x-2 text-xs uppercase tracking-[0.2em] text-muted">
              <span>
                Programado por{" "}
                <a href="https://github.com/blawderfayer-ux" target="_blank" rel="noreferrer" className="text-paper underline decoration-brand decoration-2 underline-offset-4 hover:text-brand">
                  Derek
                </a>
              </span>
              <span aria-hidden className="text-brand">/</span>
              <a href="https://github.com/blawderfayer-ux" target="_blank" rel="noreferrer" className="hover:text-paper">
                github.com/blawderfayer-ux
              </a>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
