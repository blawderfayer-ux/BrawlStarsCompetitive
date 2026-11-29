"use client";

import { Camera, LogOut, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { ActionResult } from "@/lib/action-result";
import { cn, formatTime } from "@/lib/utils";
import { BRAWLERS } from "@/lib/brawlers";
import { PendingProvider, SubmitButton, useActionSubmit } from "./action-form";

interface Message {
  id: string;
  authorType: "team" | "staff" | "system";
  teamId: string | null;
  authorName: string;
  text: string;
  imageUrl: string | null;
  createdAt: string;
}

interface BansState {
  required: number;
  mine: string[] | null;
  sent: { A: boolean; B: boolean };
  revealed: { A: string[] | null; B: string[] | null } | null;
}

interface RoomState {
  currentGame: number | null;
  reports: { teamId: string; winnerSlot: "A" | "B" }[];
  finished: boolean;
  bans: BansState | null;
}

type Action = (prev: ActionResult | null, form: FormData) => Promise<ActionResult>;

/** Convierte los links en enlaces tocables (para pasar el link de invitación al equipo). */
function Linkified({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return (
    <>
      {parts.map((part, i) =>
        /^https?:\/\//.test(part) ? (
          <a key={i} href={part} target="_blank" rel="noopener noreferrer nofollow" className="underline [overflow-wrap:anywhere]">
            {part}
          </a>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

/** Reduce la foto en el celular (máx. 1280 px, JPG) antes de enviarla. */
async function shrinkPhoto(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.8));
  return blob ? new File([blob], "foto.jpg", { type: "image/jpeg" }) : file;
}

/* ─────────────── Sala: chat + reporte de resultado ─────────────── */

export function MatchRoom({
  seriesId,
  me,
  teamA,
  teamB,
  reportAction,
  bansAction,
  confirmAction,
  logoutAction,
  initialGame,
  gameLabel,
}: {
  seriesId: string;
  me: { kind: "staff"; name: string } | { kind: "team"; slot: "A" | "B"; teamId: string; name: string };
  teamA: { id: string; name: string };
  teamB: { id: string; name: string };
  reportAction: Action;
  bansAction: Action;
  /** Solo para el árbitro: confirma el ganador del game actual desde la sala. */
  confirmAction: Action;
  logoutAction: () => Promise<void>;
  initialGame: number | null;
  gameLabel: ReactNode;
}) {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([]);
  const [room, setRoom] = useState<RoomState>({ currentGame: initialGame, reports: [], finished: false, bans: null });
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastAt = useRef<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const lastGame = useRef(initialGame);

  const poll = useCallback(async () => {
    try {
      const qs = lastAt.current ? `?after=${encodeURIComponent(lastAt.current)}` : "";
      const res = await fetch(`/api/sala/${seriesId}${qs}`, { cache: "no-store" });
      if (!res.ok) return;
      const data: RoomState & { messages: Message[] } = await res.json();
      if (data.messages.length) {
        lastAt.current = data.messages[data.messages.length - 1].createdAt;
        setMessages((prev) => {
          const seen = new Set(prev.map((m) => m.id));
          return [...prev, ...data.messages.filter((m) => !seen.has(m.id))];
        });
      }
      setRoom({ currentGame: data.currentGame, reports: data.reports, finished: data.finished, bans: data.bans ?? null });
      // Si el árbitro confirmó un game, se actualiza el marcador de la página.
      if (data.currentGame !== lastGame.current) {
        lastGame.current = data.currentGame;
        router.refresh();
      }
    } catch {
      // sin conexión: se reintenta
    }
  }, [seriesId, router]);

  useEffect(() => {
    poll();
    const id = setInterval(() => {
      if (document.visibilityState === "visible") poll();
    }, 4000);
    return () => clearInterval(id);
  }, [poll]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length]);

  async function send(image?: File) {
    if (!text.trim() && !image) return;
    setSending(true);
    setError(null);
    const form = new FormData();
    form.set("text", text);
    if (image) form.set("image", await shrinkPhoto(image).catch(() => image));
    const res = await fetch(`/api/sala/${seriesId}`, { method: "POST", body: form });
    setSending(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "No se pudo enviar.");
      return;
    }
    setText("");
    poll();
  }

  const [reportState, reportFormAction, reportPending] = useActionState(reportAction, null);
  const onReport = useActionSubmit(reportFormAction);
  useEffect(() => {
    if (reportState?.ok) poll();
  }, [reportState, poll]);

  const [confirmState, confirmFormAction, confirmPending] = useActionState(confirmAction, null);
  const onConfirm = useActionSubmit(confirmFormAction, { confirm: "¿Confirmar este resultado?" });
  useEffect(() => {
    if (confirmState?.ok) {
      poll();
      router.refresh();
    }
  }, [confirmState, poll, router]);

  const nameOf = (slot: "A" | "B") => (slot === "A" ? teamA.name : teamB.name);
  const myReport = me.kind === "team" ? room.reports.find((r) => r.teamId === me.teamId) : undefined;

  return (
    <section className="card overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-line bg-card-hi px-4 py-2.5">
        <div className="min-w-0">
          <p className="title-ink text-lg leading-tight">Sala de la partida</p>
          <p className="truncate text-xs font-bold text-muted">
            {me.kind === "staff" ? `Árbitro · ${me.name}` : `Entraste como ${me.name}`} · solo la ven los dos equipos y el árbitro
          </p>
        </div>
        {me.kind === "team" ? (
          <button
            type="button"
            onClick={() => startTransition(async () => {
              await logoutAction();
              router.refresh();
            })}
            className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-muted underline"
          >
            <LogOut size={14} /> Salir
          </button>
        ) : null}
      </div>

      {room.bans && room.bans.required > 0 && !room.finished ? (
        <BansPanel
          bans={room.bans}
          me={me}
          seriesId={seriesId}
          teamA={teamA}
          teamB={teamB}
          action={bansAction}
          onDone={poll}
        />
      ) : null}

      {/* Reporte de resultado del game actual */}
      {me.kind === "team" && room.currentGame && !room.finished && !(room.bans && room.bans.required > 0 && !bothSent(room.bans)) ? (
        <div className="border-b border-line bg-bg-soft p-3">
          <p className="text-xs font-black uppercase tracking-wider text-muted">Ahora: game {room.currentGame}</p>
          <p className="font-display text-lg leading-tight">{gameLabel}</p>
          <p className="mt-1 text-xs text-muted">
            Uno de los dos crea la sala en Brawl Stars (<b className="text-text">Jugar → Amistoso</b>) con este modo y mapa y
            pasa el código o link por el chat de abajo.
          </p>
          <p className="mt-3 text-sm font-extrabold">¿Terminó el game? ¿Cómo les fue?</p>
          {myReport ? (
            <p className="rounded-[3px] border border-line bg-card px-3 py-2 text-sm font-bold">
              Reportaste: ganó <span className="text-brand">{nameOf(myReport.winnerSlot)}</span>. Esperando al árbitro.
            </p>
          ) : null}
          <PendingProvider pending={reportPending}>
            <form onSubmit={onReport} className="mt-2 grid grid-cols-2 gap-2">
              <input type="hidden" name="seriesId" value={seriesId} />
              <input type="hidden" name="game" value={room.currentGame} />
              <SubmitButton name="outcome" value="win" className="btn-ok btn-sm" pendingText="…">
                Ganamos
              </SubmitButton>
              <SubmitButton name="outcome" value="loss" className="btn-danger btn-sm" pendingText="…">
                Perdimos
              </SubmitButton>
            </form>
          </PendingProvider>
          {reportState && !reportState.ok ? <p className="mt-2 text-sm font-bold text-red-300">{reportState.error}</p> : null}
        </div>
      ) : null}

      {me.kind === "team" && room.finished ? (
        <div className="border-b border-line bg-bg-soft p-3 text-sm font-bold">
          La partida terminó. Mira arriba el resultado y, si ganaron, vuelvan a “Mi equipo” para ver su siguiente partida.
        </div>
      ) : null}

      {me.kind === "staff" && room.currentGame && !room.finished ? (
        <div className="border-b border-line bg-brand/10 p-3 text-sm font-bold">
          <p className="mb-2 text-xs font-black uppercase tracking-wider text-brand">
            Árbitro · confirmar game {room.currentGame} · {gameLabel}
          </p>
          {room.reports.length ? (
            room.reports.map((r) => (
              <p key={r.teamId}>
                {r.teamId === teamA.id ? teamA.name : teamB.name} reporta: ganó <span className="text-brand">{nameOf(r.winnerSlot)}</span>
              </p>
            ))
          ) : (
            <p className="text-muted">Ningún equipo reportó todavía.</p>
          )}
          <PendingProvider pending={confirmPending}>
            <form onSubmit={onConfirm} className="mt-2 grid grid-cols-2 gap-2">
              <input type="hidden" name="seriesId" value={seriesId} />
              <input type="hidden" name="game" value={room.currentGame} />
              <SubmitButton name="slot" value="A" className="btn-ok btn-sm !normal-case" pendingText="…">
                <span className="truncate">{teamA.name} ganó</span>
              </SubmitButton>
              <SubmitButton name="slot" value="B" className="btn-ok btn-sm !normal-case" pendingText="…">
                <span className="truncate">{teamB.name} ganó</span>
              </SubmitButton>
            </form>
          </PendingProvider>
          {confirmState && !confirmState.ok ? <p className="mt-2 text-red-300">{confirmState.error}</p> : null}
        </div>
      ) : null}

      <div ref={listRef} className="h-[360px] space-y-2 overflow-y-auto p-3">
        {messages.length === 0 ? (
          <p className="pt-10 text-center text-sm text-muted">
            Todavía no hay mensajes. Saluda a tu rival y pasen aquí el código o link de la sala amistosa.
          </p>
        ) : null}
        {messages.map((m) => {
          if (m.authorType === "system") {
            return (
              <p key={m.id} className="mx-auto max-w-[90%] rounded-[3px] bg-brand/15 px-3 py-1.5 text-center text-xs font-bold text-brand">
                {m.text}
              </p>
            );
          }
          const mine = me.kind === "team" ? m.teamId === me.teamId : m.authorType === "staff";
          const color = m.authorType === "staff" ? "bg-brand text-brand-ink" : m.teamId === teamA.id ? "bg-blue text-white" : "bg-red text-white";
          return (
            <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
              <div className={cn("max-w-[82%] rounded-[4px] border border-line px-3 py-2", color)}>
                <p className="text-[11px] font-black uppercase opacity-80">
                  {m.authorName} · {formatTime(m.createdAt)}
                </p>
                {m.imageUrl ? (
                  <a href={m.imageUrl} target="_blank" rel="noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={m.imageUrl} alt="Foto enviada" className="mt-1 max-h-64 rounded-[3px] border border-line" />
                  </a>
                ) : null}
                {m.text ? (
                  <p className="text-sm font-bold whitespace-pre-line [overflow-wrap:anywhere]">
                    <Linkified text={m.text} />
                  </p>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      <form
        className="flex items-end gap-2 border-t border-line bg-card-hi p-2"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="btn btn-ghost btn-sm !min-h-[44px] !px-3"
          aria-label="Enviar foto"
          disabled={sending}
        >
          <Camera size={18} />
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) send(f);
          }}
        />
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={1}
          maxLength={600}
          placeholder="Mensaje o link…"
          className="input !min-h-[44px] resize-none !py-2.5"
        />
        <button type="submit" className="btn btn-primary btn-sm !min-h-[44px] !px-3" aria-label="Enviar" disabled={sending}>
          <Send size={18} />
        </button>
      </form>
      {error ? <p className="bg-red/20 px-3 py-2 text-sm font-bold text-red-200">{error}</p> : null}
    </section>
  );
}

const bothSent = (b: BansState) => b.sent.A && b.sent.B;

/** Bans a ciegas: cada equipo escribe sus brawlers; se revelan cuando los dos enviaron. */
function BansPanel({
  bans,
  me,
  seriesId,
  teamA,
  teamB,
  action,
  onDone,
}: {
  bans: BansState;
  me: { kind: "staff"; name: string } | { kind: "team"; slot: "A" | "B"; teamId: string; name: string };
  seriesId: string;
  teamA: { id: string; name: string };
  teamB: { id: string; name: string };
  action: Action;
  onDone: () => void;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const onSubmit = useActionSubmit(formAction, {
    confirm: "¿Enviar estos bans? Después no se pueden cambiar.",
  });
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);

  const both = bothSent(bans);
  const list = (names: string[] | null) => (names?.length ? names.join(", ") : "—");
  return (
    <div className="border-b border-line bg-bg-soft p-3">
      <p className="eyebrow">Bans · {bans.required} por equipo · a ciegas</p>
      {both || me.kind === "staff" ? (
        <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
          {(["A", "B"] as const).map((slot) => (
            <div key={slot} className={cn("rounded-[3px] border-l-[3px] bg-card px-2.5 py-1.5", slot === "A" ? "border-blue" : "border-red")}>
              <p className="font-display truncate text-xs uppercase tracking-wide text-muted">{slot === "A" ? teamA.name : teamB.name}</p>
              <p className="font-semibold">{bans.revealed?.[slot] ? list(bans.revealed[slot]) : "Sin enviar"}</p>
            </div>
          ))}
        </div>
      ) : null}
      {me.kind === "team" && !bans.mine ? (
        <PendingProvider pending={pending}>
          <form onSubmit={onSubmit} className="mt-2 space-y-2">
            <p className="text-xs text-muted">
              Escribe los brawlers que tu equipo prohíbe para toda la partida. Tu rival no los ve hasta que también envíe
              los suyos. Antes de los bans no se puede reportar.
            </p>
            <input type="hidden" name="seriesId" value={seriesId} />
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {Array.from({ length: bans.required }, (_, i) => (
                <input
                  key={i}
                  name="ban"
                  list="brawler-list"
                  required
                  maxLength={24}
                  autoComplete="off"
                  placeholder={`Brawler ${i + 1}`}
                  className="input !min-h-[42px]"
                />
              ))}
            </div>
            <datalist id="brawler-list">
              {BRAWLERS.map((b) => (
                <option key={b} value={b} />
              ))}
            </datalist>
            <SubmitButton className="btn-primary btn-sm w-full" pendingText="Enviando…">
              Enviar bans
            </SubmitButton>
            {state && !state.ok ? <p className="text-sm font-semibold text-[#ff6b7f]">{state.error}</p> : null}
          </form>
        </PendingProvider>
      ) : me.kind === "team" && !both ? (
        <p className="mt-2 text-sm">
          Tus bans: <b>{list(bans.mine)}</b>. Esperando a que el rival envíe los suyos para revelarlos.
        </p>
      ) : null}
    </div>
  );
}
