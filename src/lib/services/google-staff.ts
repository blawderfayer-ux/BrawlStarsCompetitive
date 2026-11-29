import "server-only";
import { randomBytes } from "node:crypto";
import { connectDB } from "../db";
import { hashPassword } from "../password";
import { User, type StaffRole } from "@/models";

/**
 * Organizadores que entran con Google, sin contraseña aparte. Se definen en variables de entorno
 * (correos separados por coma), así no quedan en el código:
 *   GOOGLE_ADMIN_EMAILS   → administradores
 *   GOOGLE_REFEREE_EMAILS → árbitros
 * Solo vale para correos verificados por Google (lo controla exchangeCode).
 */
function emailList(name: string) {
  return (process.env[name] ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function googleStaffRole(email: string): StaffRole | null {
  const clean = email.trim().toLowerCase();
  if (emailList("GOOGLE_ADMIN_EMAILS").includes(clean)) return "admin";
  if (emailList("GOOGLE_REFEREE_EMAILS").includes(clean)) return "referee";
  return null;
}

/** @deprecated usa googleStaffRole */
export function isGoogleAdmin(email: string) {
  return googleStaffRole(email) === "admin";
}

/**
 * Crea (o reactiva) el usuario del staff para ese correo y devuelve su id.
 * Nunca baja de rol a alguien que ya es admin.
 */
export async function ensureGoogleStaffUser(email: string, name: string, role: StaffRole) {
  await connectDB();
  const clean = email.trim().toLowerCase();
  const existing = await User.findOne({ email: clean });
  if (existing) {
    const nextRole: StaffRole = existing.role === "admin" ? "admin" : role;
    if (existing.role !== nextRole || !existing.active) {
      existing.role = nextRole;
      existing.active = true;
      await existing.save();
    }
    return String(existing._id);
  }
  const user = await User.create({
    email: clean,
    name: name || clean,
    role,
    // Contraseña aleatoria que nadie conoce: este usuario entra solo con Google.
    passwordHash: await hashPassword(randomBytes(32).toString("base64url")),
  });
  return String(user._id);
}
