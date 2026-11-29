import type { Metadata } from "next";
import { Container, SectionTitle } from "@/components/ui";

export const metadata: Metadata = { title: "Política de privacidad" };

const SECTIONS: [string, string[]][] = [
  [
    "Qué datos guardamos",
    [
      "Si entras con Google: tu nombre, tu correo y tu foto de perfil de Google, y un identificador interno de tu cuenta de Google.",
      "Lo que escribes en tu perfil: apodo competitivo, tag de Brawl Stars y una frase opcional.",
      "Lo que haces en los torneos: equipos y escuadras a los que perteneces, inscripciones, mensajes y fotos que envías en la sala de tus partidas, y resultados reportados.",
    ],
  ],
  [
    "Para qué los usamos",
    [
      "Para identificarte y dejarte entrar directo a tu equipo y a la sala de tus partidas.",
      "Para mostrar tu apodo, tu foto y tu tag dentro de la plataforma (equipos, escuadras y chat de la partida).",
      "Para organizar los torneos: revisar inscripciones, armar el bracket y resolver reclamos.",
    ],
  ],
  [
    "Qué NO hacemos",
    [
      "No publicamos tu correo ni lo mostramos a otros jugadores.",
      "No vendemos ni compartimos tus datos con terceros para publicidad.",
      "No accedemos a tu Gmail, contactos, Drive ni ningún otro servicio de Google: solo pedimos nombre, correo y foto.",
    ],
  ],
  [
    "Dónde se guardan",
    [
      "En la base de datos de la plataforma (MongoDB Atlas) y en el servidor donde corre la página (Vercel). Las sesiones usan cookies firmadas que solo sirven en este sitio.",
    ],
  ],
  [
    "Tus opciones",
    [
      "Puedes editar tu apodo, tag y frase cuando quieras desde “Mi perfil”, quitar equipos de tu cuenta y salir de tu escuadra.",
      "Puedes cerrar sesión en cualquier momento y quitar el acceso desde la configuración de tu cuenta de Google (Seguridad → Apps de terceros).",
      "Para borrar tu cuenta y tus datos, escribe a la organización y lo hacemos.",
    ],
  ],
];

export default function PrivacyPage() {
  return (
    <Container className="max-w-3xl py-10">
      <p className="eyebrow">Torneos UAGRM · FICCT Sans Frontiers</p>
      <h1 className="title-ink mt-1 text-4xl uppercase">Política de privacidad</h1>
      <p className="mt-3 text-sm text-muted">Última actualización: 28 de noviembre de 2026.</p>
      <p className="mt-4 text-sm">
        Esta plataforma organiza torneos comunitarios de Brawl Stars en la UAGRM. Es un proyecto independiente: no es
        oficial ni está respaldado por Supercell.
      </p>
      <div className="mt-8 space-y-8">
        {SECTIONS.map(([title, items]) => (
          <section key={title}>
            <SectionTitle>{title}</SectionTitle>
            <ul className="list-disc space-y-2 pl-5 text-sm">
              {items.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          </section>
        ))}
        <section>
          <SectionTitle>Contacto</SectionTitle>
          <p className="text-sm">
            Para cualquier consulta sobre tus datos escribe a la organización de FICCT Sans Frontiers por los canales del
            torneo o al correo de soporte que aparece en la pantalla de inicio de sesión de Google.
          </p>
        </section>
      </div>
    </Container>
  );
}
