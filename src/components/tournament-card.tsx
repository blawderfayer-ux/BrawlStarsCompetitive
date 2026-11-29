import { CalendarDays, ChevronRight, MapPin, Trophy, Users } from "lucide-react";
import Link from "next/link";
import { TOURNAMENT_STATUS } from "@/lib/labels";
import { cn, formatDateTime, noteFromDescription } from "@/lib/utils";
import type { TournamentView } from "@/lib/views";
import { StatusBadge } from "./ui";

function Facts({ t }: { t: TournamentView }) {
  return (
    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-muted">
      <span className={cn("inline-flex items-center gap-1.5", !t.startsAt && "font-semibold text-text")}>
        <CalendarDays size={14} /> {t.startsAt ? formatDateTime(t.startsAt) : "Muy pronto · fecha por definir"}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <Users size={14} /> {t.approvedTeams}/{t.maxTeams} · BO{t.defaultBestOf}
      </span>
      {t.location ? (
        <span className="inline-flex items-center gap-1.5">
          <MapPin size={14} /> {t.location}
        </span>
      ) : null}
      {t.prize ? (
        <span className="inline-flex items-center gap-1.5 text-brand">
          <Trophy size={14} /> {t.prize}
        </span>
      ) : null}
    </div>
  );
}

/**
 * Tarjeta de evento. Los afiches son verticales: se muestran COMPLETOS como una lámina pegada
 * al costado (nunca recortados). Sin afiche, una franja con la arena 3v3 de la página.
 */
export function TournamentCard({ t, featured = false }: { t: TournamentView; featured?: boolean }) {
  if (t.posterUrl) {
    return (
      <Link href={`/torneos/${t.slug}`} className="card group relative isolate flex gap-4 overflow-hidden p-3 sm:gap-6 sm:p-4">
        {/* fondo: el mismo afiche muy desenfocado, solo para dar color */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={t.posterUrl} alt="" aria-hidden className="absolute inset-0 -z-20 h-full w-full scale-110 object-cover opacity-25 blur-2xl" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-card/60 via-card/90 to-card" aria-hidden />
        <div className={cn("shrink-0", featured ? "w-32 sm:w-48" : "w-24 sm:w-28")}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={t.posterUrl}
            alt={`Afiche de ${t.name}`}
            loading="lazy"
            className="aspect-[4/5] w-full -rotate-2 border-2 border-ink object-cover shadow-[5px_5px_0_0_#000] transition-transform duration-200 group-hover:rotate-0"
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col py-1">
          <StatusBadge map={TOURNAMENT_STATUS} value={t.status} className="w-fit shadow-[2px_2px_0_0_#000]" />
          <p className={cn("title-ink mt-3 uppercase leading-[0.95]", featured ? "text-[26px] sm:text-4xl" : "text-xl sm:text-2xl")}>{t.name}</p>
          <Facts t={t} />
          {noteFromDescription(t.description) ? (
            <p className="mt-3 border-l-2 border-brand pl-2.5 text-xs leading-snug text-muted">{noteFromDescription(t.description)}</p>
          ) : null}
          {featured ? (
            <span className="font-display mt-auto hidden items-center gap-1 pt-4 text-sm uppercase tracking-wider text-text sm:inline-flex">
              {t.status === "registration_open" ? "Ver torneo e inscribirme" : "Ver torneo"} <ChevronRight size={15} className="text-brand" />
            </span>
          ) : null}
        </div>
      </Link>
    );
  }

  return (
    <Link href={`/torneos/${t.slug}`} className="card group block overflow-hidden">
      <div className={cn("relative isolate overflow-hidden border-b border-line", featured ? "h-44 sm:h-56" : "h-28")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/img/arena-panel.webp"
          alt=""
          loading="lazy"
          className="absolute inset-0 -z-20 h-full w-full object-cover object-[50%_45%] opacity-80 transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-card via-card/40 to-transparent" aria-hidden />
        <div className="absolute top-2.5 left-2.5">
          <StatusBadge map={TOURNAMENT_STATUS} value={t.status} className="shadow-[2px_2px_0_0_#000]" />
        </div>
      </div>
      <div className="p-4">
        <p className={cn("title-ink uppercase leading-[0.95]", featured ? "text-3xl sm:text-4xl" : "text-2xl")}>{t.name}</p>
        <Facts t={t} />
      </div>
    </Link>
  );
}
