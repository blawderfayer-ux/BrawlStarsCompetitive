/** Textos y colores de estados, compartidos entre la vista pública y el panel. */

type Badge = { label: string; className: string };

// Cada estado: fondo tenue + borde del mismo color (estilo marcador de esports).
export const TOURNAMENT_STATUS: Record<string, Badge> = {
  draft: { label: "Borrador", className: "bg-white/5 text-muted ring-line" },
  registration_open: { label: "Inscripciones abiertas", className: "bg-paper text-paper-ink ring-paper" },
  registration_closed: { label: "Inscripciones cerradas", className: "bg-amber-300/10 text-amber-200 ring-amber-300/30" },
  live: { label: "En curso", className: "bg-brand text-white ring-brand" },
  finished: { label: "Finalizado", className: "bg-ink text-paper ring-paper/40" },
  cancelled: { label: "Cancelado", className: "bg-red/15 text-[#ff6b7f] ring-red/50" },
};

export const REGISTRATION_STATUS: Record<string, Badge> = {
  pending: { label: "Pendiente", className: "bg-amber-300/10 text-amber-200 ring-amber-300/30" },
  needs_changes: { label: "Requiere corrección", className: "bg-orange-300/10 text-orange-200 ring-orange-300/30" },
  approved: { label: "Aprobado", className: "bg-ok/15 text-[#7fd9ad] ring-ok/40" },
  rejected: { label: "Rechazado", className: "bg-red/15 text-[#ff6b7f] ring-red/50" },
  withdrawn: { label: "Retirado", className: "bg-white/5 text-muted ring-line" },
};

export const COMPETITION_STATUS: Record<string, Badge> = {
  registered: { label: "Inscrito", className: "bg-white/10 text-paper ring-white/30" },
  active: { label: "Activo", className: "bg-ok/15 text-[#7fd9ad] ring-ok/40" },
  in_match: { label: "En partida", className: "bg-red/15 text-[#ff6b7f] ring-red/50" },
  eliminated: { label: "Eliminado", className: "bg-white/5 text-muted ring-line" },
  disqualified: { label: "Descalificado", className: "bg-red/25 text-[#ff8a99] ring-red/60" },
  champion: { label: "Campeón", className: "bg-brand text-white ring-brand" },
};

export const SERIES_STATUS: Record<string, Badge> = {
  waiting: { label: "Por definir", className: "bg-white/5 text-muted ring-line" },
  pending: { label: "Pendiente", className: "bg-white/10 text-paper ring-white/30" },
  live: { label: "En vivo", className: "bg-red/15 text-[#ff6b7f] ring-red/50" },
  awaiting_result: { label: "Resultado pendiente", className: "bg-amber-300/10 text-amber-200 ring-amber-300/30" },
  disputed: { label: "Disputada", className: "bg-orange-300/10 text-orange-200 ring-orange-300/30" },
  finished: { label: "Finalizada", className: "bg-ok/15 text-[#7fd9ad] ring-ok/40" },
  cancelled: { label: "Cancelada", className: "bg-red/25 text-[#ff8a99] ring-red/60" },
};

export const ROLE_LABEL: Record<string, string> = {
  admin: "Administrador",
  referee: "Árbitro",
};

export const MEMBER_ROLE_LABEL: Record<string, string> = {
  captain: "Capitán",
  player: "Jugador",
  sub: "Suplente",
};
