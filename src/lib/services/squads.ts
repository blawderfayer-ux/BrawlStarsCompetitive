import "server-only";
import { randomInt } from "node:crypto";
import { Types } from "mongoose";
import { z } from "zod";
import { connectDB } from "../db";
import { Player, SQUAD_MAX, Squad, Team, TeamLogo, type SquadDoc, type SquadRole } from "@/models";
import { UserError } from "./tx";

/**
 * ESCUADRAS: el equipo fijo de un grupo de amigos con cuenta de Google.
 * Un jugador está en una sola escuadra a la vez. Máximo 4: 3 titulares (capitán incluido) + 1 suplente.
 * El capitán invita con un link, puede sacar gente y cambiar quién es suplente; cualquiera puede salirse.
 * Al inscribirse a un torneo, la escuadra llena el formulario y todas las cuentas quedan ligadas al equipo.
 */

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp"];
const LOGO_MAX = 300 * 1024;

function newInviteCode() {
  return Array.from({ length: 8 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");
}

async function uniqueInviteCode() {
  for (;;) {
    const code = newInviteCode();
    if (!(await Squad.exists({ inviteCode: code }))) return code;
  }
}

export const squadSchema = z.object({
  name: z.string().trim().min(2, "El nombre de la escuadra es muy corto.").max(32, "Máximo 32 caracteres."),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Color inválido.").default("#d3122f"),
});

async function readLogo(logo: File | null) {
  if (!logo) return null;
  if (!LOGO_TYPES.includes(logo.type)) throw new UserError("La foto debe ser PNG, JPG o WEBP.");
  if (logo.size > LOGO_MAX) throw new UserError("La foto pesa mucho (máximo 300 KB).");
  return { data: Buffer.from(await logo.arrayBuffer()), contentType: logo.type };
}

export interface SquadMemberView {
  playerId: string;
  displayName: string;
  brawlTag: string;
  picture: string;
  role: SquadRole;
  isOwner: boolean;
}

export interface SquadView {
  id: string;
  name: string;
  color: string;
  logoUrl: string | null;
  inviteCode: string;
  ownerId: string;
  members: SquadMemberView[];
  full: boolean;
}

function logoUrl(s: Pick<SquadDoc, "_id" | "hasLogo" | "updatedAt">) {
  return s.hasLogo ? `/api/escuadras/${s._id}/logo?v=${new Date(s.updatedAt ?? 0).getTime()}` : null;
}

const ROLE_ORDER: Record<SquadRole, number> = { captain: 0, player: 1, sub: 2 };

async function toView(s: SquadDoc): Promise<SquadView> {
  const players = await Player.find(
    { _id: { $in: s.members.map((m) => m.player) } },
    { displayName: 1, brawlTag: 1, picture: 1 },
  ).lean();
  const byId = new Map(players.map((p) => [String(p._id), p]));
  const members = s.members
    .map((m) => {
      const p = byId.get(String(m.player));
      return {
        playerId: String(m.player),
        displayName: p?.displayName ?? "Jugador",
        brawlTag: p?.brawlTag ?? "",
        picture: p?.picture ?? "",
        role: m.role,
        isOwner: String(m.player) === String(s.owner),
      };
    })
    .sort((a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role]);
  return {
    id: String(s._id),
    name: s.name,
    color: s.color,
    logoUrl: logoUrl(s),
    inviteCode: s.inviteCode,
    ownerId: String(s.owner),
    members,
    full: s.members.length >= SQUAD_MAX,
  };
}

export async function getMySquad(playerId: string): Promise<SquadView | null> {
  if (!Types.ObjectId.isValid(playerId)) return null;
  await connectDB();
  const s = await Squad.findOne({ "members.player": playerId }).lean<SquadDoc>();
  return s ? toView(s) : null;
}

export async function getSquadByCode(code: string): Promise<SquadView | null> {
  const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (clean.length !== 8) return null;
  await connectDB();
  const s = await Squad.findOne({ inviteCode: clean }).lean<SquadDoc>();
  return s ? toView(s) : null;
}

async function assertNoSquad(playerId: string) {
  if (await Squad.exists({ "members.player": playerId })) {
    throw new UserError("Ya estás en una escuadra. Sal de ella primero.");
  }
}

export async function createSquad(playerId: string, input: z.input<typeof squadSchema>, logo: File | null) {
  const data = squadSchema.parse(input);
  await connectDB();
  await assertNoSquad(playerId);
  const img = await readLogo(logo);
  const s = await Squad.create({
    ...data,
    owner: playerId,
    members: [{ player: playerId, role: "captain" }],
    inviteCode: await uniqueInviteCode(),
    logo: img,
    hasLogo: !!img,
  });
  return String(s._id);
}

async function ownedSquad(playerId: string) {
  await connectDB();
  const s = await Squad.findOne({ owner: playerId });
  if (!s) throw new UserError("Solo el capitán de la escuadra puede hacer esto.");
  return s;
}

export async function updateSquad(playerId: string, input: z.input<typeof squadSchema>, logo: File | null, removeLogo: boolean) {
  const data = squadSchema.parse(input);
  const s = await ownedSquad(playerId);
  s.name = data.name;
  s.color = data.color;
  const img = await readLogo(logo);
  if (img) {
    s.logo = img;
    s.hasLogo = true;
  } else if (removeLogo) {
    s.logo = null;
    s.hasLogo = false;
  }
  await s.save();
}

export async function joinSquad(playerId: string, code: string) {
  await connectDB();
  await assertNoSquad(playerId);
  const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const s = await Squad.findOne({ inviteCode: clean });
  if (!s) throw new UserError("Ese link de invitación ya no sirve. Pídele uno nuevo al capitán.");
  if (s.members.length >= SQUAD_MAX) throw new UserError("La escuadra ya está llena (3 titulares + 1 suplente).");
  const starters = s.members.filter((m) => m.role !== "sub").length;
  // Operación atómica: evita pasar de 4 si dos amigos aceptan al mismo tiempo.
  const res = await Squad.updateOne(
    { _id: s._id, [`members.${SQUAD_MAX - 1}`]: { $exists: false }, "members.player": { $ne: new Types.ObjectId(playerId) } },
    { $push: { members: { player: new Types.ObjectId(playerId), role: starters < 3 ? "player" : "sub", joinedAt: new Date() } } },
  );
  if (!res.modifiedCount) throw new UserError("No se pudo entrar: la escuadra se llenó recién.");
  return { name: s.name };
}

export async function removeSquadMember(ownerId: string, memberId: string) {
  const s = await ownedSquad(ownerId);
  if (memberId === ownerId) throw new UserError("Para salir tú, usa “Salir de la escuadra”.");
  const before = s.members.length;
  s.members = s.members.filter((m) => String(m.player) !== memberId);
  if (s.members.length === before) throw new UserError("Esa persona ya no está en la escuadra.");
  await s.save();
}

export async function setSquadRole(ownerId: string, memberId: string, role: "player" | "sub") {
  const s = await ownedSquad(ownerId);
  const m = s.members.find((x) => String(x.player) === memberId);
  if (!m || m.role === "captain") throw new UserError("No se puede cambiar el rol de esa persona.");
  if (role === "sub" && s.members.some((x) => x.role === "sub" && String(x.player) !== memberId)) {
    throw new UserError("Ya hay un suplente. Pásalo a titular primero.");
  }
  if (role === "player" && s.members.filter((x) => x.role !== "sub").length >= 3 && m.role === "sub") {
    throw new UserError("Ya hay 3 titulares. Pasa a alguien a suplente primero.");
  }
  m.role = role;
  await s.save();
}

/** Salir: si sale el capitán, la capitanía pasa al más antiguo; si no queda nadie, se borra. */
export async function leaveSquad(playerId: string) {
  await connectDB();
  const s = await Squad.findOne({ "members.player": playerId });
  if (!s) throw new UserError("No estás en ninguna escuadra.");
  s.members = s.members.filter((m) => String(m.player) !== playerId);
  if (!s.members.length) {
    await s.deleteOne();
    return;
  }
  if (String(s.owner) === playerId) {
    const heir = [...s.members].sort((a, b) => +a.joinedAt - +b.joinedAt)[0];
    s.owner = heir.player;
    heir.role = "captain";
  }
  await s.save();
}

export async function deleteSquad(ownerId: string) {
  const s = await ownedSquad(ownerId);
  await s.deleteOne();
}

export async function regenerateInvite(ownerId: string) {
  const s = await ownedSquad(ownerId);
  s.inviteCode = await uniqueInviteCode();
  await s.save();
}

/**
 * Después de inscribir con la escuadra: liga todas las cuentas al equipo del torneo
 * y, si el equipo no subió logo, usa la foto de la escuadra.
 */
export async function attachSquadToTeam(playerId: string, squadId: string, teamId: string) {
  if (!Types.ObjectId.isValid(squadId) || !Types.ObjectId.isValid(teamId)) return;
  await connectDB();
  const s = await Squad.findOne({ _id: squadId, "members.player": playerId }).lean<SquadDoc>();
  if (!s) return;
  await Team.updateOne({ _id: teamId }, { $addToSet: { linkedPlayers: { $each: s.members.map((m) => m.player) } } });
  const team = await Team.findById(teamId, { hasLogo: 1 }).lean();
  if (team && !team.hasLogo && s.logo?.data) {
    await TeamLogo.updateOne(
      { team: teamId },
      { $set: { data: s.logo.data, contentType: s.logo.contentType, updatedAt: new Date() } },
      { upsert: true },
    );
    await Team.updateOne({ _id: teamId }, { $set: { hasLogo: true } });
  }
}
