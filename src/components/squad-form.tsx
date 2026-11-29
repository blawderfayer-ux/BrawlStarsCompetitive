"use client";

import { Camera, Shield } from "lucide-react";
import { useActionState, useRef, useState } from "react";
import type { ActionResult } from "@/lib/action-result";
import { PendingProvider, SubmitButton, useActionSubmit } from "./action-form";
import { shrinkImage } from "./registration-form";

const COLORS = ["#d3122f", "#4a4a4a", "#8f0c20", "#6e6a63", "#b8364b", "#2f2f2f", "#a10f27", "#57534d"];

/** Crear / editar escuadra: nombre, color y foto (se achica a 256×256 en el celular). */
export function SquadForm({
  action,
  defaults,
  submitLabel,
}: {
  action: (prev: ActionResult | null, form: FormData) => Promise<ActionResult>;
  defaults?: { name: string; color: string; logoUrl: string | null };
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const [color, setColor] = useState(defaults?.color ?? COLORS[0]);
  const [logo, setLogo] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(defaults?.logoUrl ?? null);
  const [removeLogo, setRemoveLogo] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const onSubmit = useActionSubmit(formAction, {
    prepare: (form) => {
      form.delete("logo");
      if (logo) form.set("logo", logo);
      form.set("color", color);
      form.set("removeLogo", removeLogo ? "1" : "");
    },
  });

  return (
    <PendingProvider pending={pending}>
      <form onSubmit={onSubmit} className="card space-y-4 p-4">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="group relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-[4px] border-2 border-dashed border-line"
            style={{ backgroundColor: preview ? undefined : color }}
            aria-label="Elegir foto de la escuadra"
          >
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="" className="h-full w-full object-cover" />
            ) : (
              <Shield className="text-white/80" size={30} />
            )}
            <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-black/70 py-0.5 text-[10px] uppercase tracking-wider text-white opacity-90">
              <Camera size={11} /> Foto
            </span>
          </button>
          <input
            ref={input}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const small = await shrinkImage(f);
              setLogo(small);
              setRemoveLogo(false);
              setPreview(URL.createObjectURL(small));
            }}
          />
          <div className="min-w-0 flex-1">
            <label className="label" htmlFor="squad-name">
              Nombre de la escuadra
            </label>
            <input id="squad-name" name="name" className="input" required minLength={2} maxLength={32} defaultValue={defaults?.name} placeholder="Los Sin Frontera" />
          </div>
        </div>
        {preview ? (
          <button
            type="button"
            className="text-xs font-semibold text-muted underline"
            onClick={() => {
              setPreview(null);
              setLogo(null);
              setRemoveLogo(true);
            }}
          >
            Quitar foto
          </button>
        ) : null}
        <div>
          <p className="label">Color</p>
          <div className="flex flex-wrap gap-2">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className={`h-9 w-9 rounded-[3px] border-2 ${color === c ? "border-text" : "border-transparent"}`}
                style={{ backgroundColor: c }}
                aria-label={`Color ${c}`}
                aria-pressed={color === c}
              />
            ))}
          </div>
        </div>
        <SubmitButton>{submitLabel}</SubmitButton>
        {state && !state.ok ? (
          <p role="alert" className="rounded-[3px] bg-red-500/15 px-3 py-2 text-sm font-bold text-red-300">
            {state.error}
          </p>
        ) : null}
        {state?.ok && state.message ? (
          <p role="status" className="rounded-[3px] bg-emerald-500/15 px-3 py-2 text-sm font-bold text-[#7fd9ad]">
            {state.message}
          </p>
        ) : null}
      </form>
    </PendingProvider>
  );
}
