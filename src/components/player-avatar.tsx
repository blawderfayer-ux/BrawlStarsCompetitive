import { cn } from "@/lib/utils";

/** Foto de Google del jugador o, si no hay, sus iniciales sobre tinta con borde rojo. */
export function PlayerAvatar({
  name,
  picture,
  size = 32,
  className,
}: {
  name: string;
  picture?: string;
  size?: number;
  className?: string;
}) {
  const style = { width: size, height: size };
  if (picture) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={picture}
        alt=""
        style={style}
        referrerPolicy="no-referrer"
        className={cn("shrink-0 rounded-[3px] border-2 border-brand object-cover", className)}
      />
    );
  }
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] ?? "")
    .join("")
    .toUpperCase();
  return (
    <span
      style={{ ...style, fontSize: size * 0.42 }}
      className={cn("title-ink inline-flex shrink-0 items-center justify-center rounded-[3px] border-2 border-brand bg-ink text-paper", className)}
      aria-hidden
    >
      {initials || "?"}
    </span>
  );
}
