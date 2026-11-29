import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { AutoRefresh, EventToasts } from "@/components/live";
import { TournamentNav } from "@/components/tournament-nav";
import { Container, StatusBadge } from "@/components/ui";
import { TOURNAMENT_STATUS } from "@/lib/labels";
import { ogImageFor } from "@/lib/site";
import { bestOfLabel, formatDateTime, noteFromDescription } from "@/lib/utils";
import { loadTournament } from "./data";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const { tournament } = await loadTournament(slug);
  const description =
    tournament.description.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 3).join(" · ").slice(0, 180) ||
    "Equipos, bracket, partidas y resultados en vivo.";
  const image = ogImageFor(tournament.posterUrl);
  return {
    title: tournament.name,
    description,
    openGraph: {
      title: tournament.name,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: tournament.name }],
    },
    twitter: { card: "summary_large_image", title: tournament.name, description, images: [image] },
  };
}

export default async function TournamentLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { tournament } = await loadTournament(slug);
  const live = tournament.status === "live";
  const facts = [
    { label: "Fecha", value: tournament.startsAt ? formatDateTime(tournament.startsAt) : "Muy pronto", accent: !tournament.startsAt },
    { label: "Formato", value: `${bestOfLabel(tournament.defaultBestOf, tournament.bestOfByRound)}${tournament.bansPerTeam ? ` · ${tournament.bansPerTeam} ban${tournament.bansPerTeam > 1 ? "s" : ""}` : ""}` },
    { label: "Equipos", value: `${tournament.approvedTeams}/${tournament.maxTeams}` },
    tournament.prize ? { label: "Premio", value: tournament.prize, accent: true } : null,
    tournament.location ? { label: "Lugar", value: tournament.location } : null,
  ].filter(Boolean) as { label: string; value: string; accent?: boolean }[];

  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-line">
        {tournament.posterUrl ? (
          // Fondo: el afiche muy desenfocado (solo color); el afiche real va completo al costado.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={tournament.posterUrl} alt="" aria-hidden className="absolute inset-0 -z-20 h-full w-full scale-110 object-cover opacity-30 blur-3xl" />
        ) : (
          <Image src="/img/arena-panel.webp" alt="" fill priority sizes="100vw" className="-z-20 object-cover object-[50%_45%] opacity-45" />
        )}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-bg via-bg/80 to-bg/40" aria-hidden />
        <Container className="flex items-end gap-4 pt-10 pb-6 sm:gap-8 sm:pt-14">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge map={TOURNAMENT_STATUS} value={tournament.status} />
              <span className="eyebrow !text-white/80">Brawl Stars · 3v3 · Eliminación directa</span>
            </div>
            <h1 className="title-sticker mt-3 text-[clamp(30px,8.5vw,60px)] uppercase leading-[0.95]">{tournament.name}</h1>
            {tournament.status === "registration_open" ? (
              <Link href={`/torneos/${slug}/inscripcion`} className="btn btn-primary mt-5 w-full sm:w-auto">
                Inscribir mi equipo
              </Link>
            ) : null}
          </div>
          {tournament.posterUrl ? (
            <a href={tournament.posterUrl} target="_blank" rel="noreferrer" className="group block w-24 shrink-0 self-center sm:w-44" title="Ver afiche completo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={tournament.posterUrl}
                alt={`Afiche de ${tournament.name}`}
                className="aspect-[4/5] w-full rotate-2 border-2 border-ink object-cover shadow-[6px_6px_0_0_#000] transition-transform group-hover:rotate-0"
              />
            </a>
          ) : null}
        </Container>
      </section>

      <div className="border-b-2 border-brand bg-ink">
        <Container>
          <dl className="no-scrollbar -mx-4 flex overflow-x-auto px-4">
            {facts.map((f) => (
              <div key={f.label} className="shrink-0 border-r border-line py-2.5 pr-4 pl-4 first:pl-0 last:border-r-0">
                <dt className="eyebrow !text-[10px]">{f.label}</dt>
                <dd className={`font-display text-base leading-tight whitespace-nowrap ${f.accent ? "text-brand" : "text-paper"}`}>{f.value}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </div>

      {noteFromDescription(tournament.description) ? (
        <div className="paper border-b border-line">
          <Container className="flex items-start gap-3 py-3 text-sm">
            <span className="tag-skew shrink-0 text-[11px]">
              <span>Aviso</span>
            </span>
            <p className="font-medium">{noteFromDescription(tournament.description)}</p>
          </Container>
        </div>
      ) : null}

      <div className="sticky top-14 z-20 border-b border-line bg-bg/95 backdrop-blur-sm">
        <Container>
          <TournamentNav slug={slug} />
        </Container>
      </div>

      <Container className="py-6">{children}</Container>

      {live ? (
        <>
          <AutoRefresh seconds={20} />
          <EventToasts slug={slug} />
        </>
      ) : null}
    </>
  );
}
