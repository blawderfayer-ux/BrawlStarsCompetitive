import "server-only";
import { Types } from "mongoose";
import { z } from "zod";
import { connectDB } from "../db";
import { Player, Team, Tournament } from "@/models";
import { normalizeTag, TAG_RE } from "./team-list";
import { UserError } from "./tx";

/** Datos que llegan del id_token de Google (ya verificado). */
export interface GoogleIdentity {
  sub: string;
  email: string;
  name: string;
  picture: string;
}

/** Crea la cuenta la primera vez o actualiza correo/foto en cada login. */
export async function upsertGooglePlayer(g: GoogleIdentity) {
  await connectDB();
  const existing = await Player.findOne({ googleSub: g.sub });
  if (existing) {
    existing.email = g.email;
    existing.googleName = g.name;
    existing.picture = g.picture;
    existing.lastLoginAt = new Date();
    await existing.save();
    return { id: String(existing._id), isNew: false };
  }
  const displayName = (g.name || g.email.split("@")[0]).slice(0, 24);
  const p = await Player.create({
    googleSub: g.sub,
    email: g.email,
    googleName: g.name,
    picture: g.picture,
    displayName,
  });
  return { id: String(p._id), isNew: true };
}

export const profileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Tu apodo debe tener al menos 2 letras.")
    .max(24, "Tu apodo puede tener hasta 24 caracteres."),
  brawlTag: z
    .string()
    .transform((v) => normalizeTag(v))
    .refine((v) => v === "" || TAG_RE.test(v), "El tag de Brawl Stars es # seguido de letras y números (ej. #2PP0Q8L)."),
  bio: z.string().trim().max(140, "La frase puede tener hasta 140 caracteres."),
});

/** Guarda el perfil y, si puso su tag, lo vincula solo con los equipos donde aparece ese tag. */
export async function updateProfile(playerId: string, input: z.input<typeof profileSchema>) {
  const data = profileSchema.parse(input);
  await connectDB();
  if (data.brawlTag) {
    const taken = await Player.exists({ _id: { $ne: playerId }, brawlTag: data.brawlTag });
    if (taken) throw new UserError("Ese tag ya está en otra cuenta. Si es tuyo, avisa a la organización.");
  }
  await Player.updateOne({ _id: playerId }, { $set: { ...data, profileDone: true } });
  const linked = data.brawlTag ? await linkTeamsByTag(playerId, data.brawlTag) : 0;
  return { linked };
}

/** Vincula la cuenta a los equipos aprobados que tienen un integrante con ese tag. */
export async function linkTeamsByTag(playerId: string, tag: string) {
  if (!tag) return 0;
  await connectDB();
  const res = await Team.updateMany(
    { "members.tag": tag, registrationStatus: { $in: ["pending", "needs_changes", "approved"] } },
    { $addToSet: { linkedPlayers: new Types.ObjectId(playerId) } },
  );
  return res.modifiedCount;
}

/** Vincula la cuenta a un equipo (cuando entra con el código, con el enlace privado o al inscribirlo). */
export async function linkPlayerToTeam(playerId: string, teamId: string) {
  if (!Types.ObjectId.isValid(playerId) || !Types.ObjectId.isValid(teamId)) return;
  await connectDB();
  await Team.updateOne({ _id: teamId }, { $addToSet: { linkedPlayers: new Types.ObjectId(playerId) } });
}

export async function unlinkPlayerFromTeam(playerId: string, teamId: string) {
  if (!Types.ObjectId.isValid(playerId) || !Types.ObjectId.isValid(teamId)) return;
  await connectDB();
  await Team.updateOne({ _id: teamId }, { $pull: { linkedPlayers: new Types.ObjectId(playerId) } });
}

const STATUS_PRIORITY: Record<string, number> = {
  live: 0,
  registration_closed: 1,
  registration_open: 2,
  finished: 3,
  draft: 4,
  cancelled: 5,
};

export interface PlayerTeam {
  teamId: string;
  teamName: string;
  teamColor: string;
  hasLogo: boolean;
  registrationStatus: string;
  competitionStatus: string;
  tournamentId: string;
  tournamentSlug: string;
  tournamentName: string;
  tournamentStatus: string;
}

/** Equipos de la cuenta, del torneo más activo al menos activo. */
export async function listPlayerTeams(playerId: string): Promise<PlayerTeam[]> {
  if (!Types.ObjectId.isValid(playerId)) return [];
  await connectDB();
  const teams = await Team.find(
    { linkedPlayers: playerId, registrationStatus: { $in: ["pending", "needs_changes", "approved"] } },
    { name: 1, color: 1, hasLogo: 1, registrationStatus: 1, competitionStatus: 1, tournament: 1, createdAt: 1 },
  )
    .sort({ createdAt: -1 })
    .lean();
  if (!teams.length) return [];
  const tournaments = await Tournament.find(
    { _id: { $in: teams.map((t) => t.tournament) } },
    { slug: 1, name: 1, status: 1 },
  ).lean();
  const byId = new Map(tournaments.map((t) => [String(t._id), t]));
  return teams
    .flatMap((t) => {
      const tour = byId.get(String(t.tournament));
      if (!tour) return [];
      return [
        {
          teamId: String(t._id),
          teamName: t.name,
          teamColor: t.color,
          hasLogo: t.hasLogo,
          registrationStatus: t.registrationStatus,
          competitionStatus: t.competitionStatus,
          tournamentId: String(tour._id),
          tournamentSlug: tour.slug,
          tournamentName: tour.name,
          tournamentStatus: tour.status,
        },
      ];
    })
    .sort((a, b) => (STATUS_PRIORITY[a.tournamentStatus] ?? 9) - (STATUS_PRIORITY[b.tournamentStatus] ?? 9));
}
