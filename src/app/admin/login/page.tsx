import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { GoogleButton } from "@/components/google-button";
import { googleConfigured } from "@/lib/google-oauth";
import { Container } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { loginAction } from "@/app/admin/actions";
import { hasAnyStaff } from "@/lib/services/catalog";

export const metadata: Metadata = { title: "Acceso organizadores", robots: { index: false } };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/admin");
  if (!(await hasAnyStaff())) redirect("/admin/setup");
  return (
    <Container className="max-w-sm py-12">
      <div className="card p-6">
        <Image src="/img/emblema.webp" alt="" width={80} height={80} className="mx-auto h-20 w-20 object-contain" />
        <h1 className="font-display mt-2 text-center text-2xl">Panel de organización</h1>
        <p className="mb-5 text-center text-sm text-muted">Solo administradores y árbitros.</p>
        {googleConfigured() ? (
          <>
            <GoogleButton next="/admin" label="Entrar con Google" className="w-full" />
            <p className="font-display my-4 text-center text-xs uppercase tracking-[0.2em] text-muted">o con correo y contraseña</p>
          </>
        ) : null}
        <ActionForm action={loginAction} className="space-y-4">
          <div>
            <label className="label" htmlFor="email">
              Email
            </label>
            <input id="email" name="email" type="email" autoComplete="username" required className="input" />
          </div>
          <div>
            <label className="label" htmlFor="password">
              Contraseña
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className="input"
            />
          </div>
          <SubmitButton className="btn-primary w-full" pendingText="Entrando…">
            Entrar
          </SubmitButton>
        </ActionForm>
      </div>
    </Container>
  );
}
