import "server-only";
import { randomBytes } from "node:crypto";
import { connectDB } from "../db";
import { hashPassword } from "../password";
import { User } from "@/models";

/**
 * Administradores que entran con Google, sin contraseña aparte.
 * Se definen en la variable GOOGLE_ADMIN_EMAILS (correos separados por coma), así no quedan en el código.
 * Solo vale para correos verificados por Google (lo controla exchangeCode).
 */
export function googleAdminEmails() {
  return (process.env.GOOGLE_ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isGoogleAdmin(email: string) {
  return googleAdminEmails().includes(email.trim().toLowerCase());
}

/** Crea (o reactiva) el usuario del staff con rol admin para ese correo y devuelve su id. */
export async function ensureGoogleAdminUser(email: string, name: string) {
  await connectDB();
  const clean = email.trim().toLowerCase();
  const existing = await User.findOne({ email: clean });
  if (existing) {
    if (existing.role !== "admin" || !existing.active) {
      existing.role = "admin";
      existing.active = true;
      await existing.save();
    }
    return String(existing._id);
  }
  const user = await User.create({
    email: clean,
    name: name || clean,
    role: "admin",
    // Contraseña aleatoria que nadie conoce: este usuario entra solo con Google.
    passwordHash: await hashPassword(randomBytes(32).toString("base64url")),
  });
  return String(user._id);
}
