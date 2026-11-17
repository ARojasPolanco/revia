import type { Metadata } from 'next';
import { Heart, MapPin, Search, Star } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Laboratorio de paletas',
};

type Palette = {
  id: string;
  name: string;
  mood: string;
  bg: string;
  surface: string;
  secondary: string;
  onSecondary: string;
  accent: string;
  onAccent: string;
  ink: string;
  muted: string;
  border: string;
  tint: string;
};

const palettes: Palette[] = [
  {
    id: 'a',
    name: 'Marfil & Salvia',
    mood: 'Cálida, natural y tranquila',
    bg: '#FAF7EF',
    surface: '#FFFDF8',
    secondary: '#8FA58B',
    onSecondary: '#1F2A1E',
    accent: '#C46A4A',
    onAccent: '#21100A',
    ink: '#2B2F28',
    muted: '#6B7165',
    border: '#DCD5C6',
    tint: '#E8EDE4',
  },
  {
    id: 'b',
    name: 'Lino & Azul acero',
    mood: 'Fresca, sobria y confiable',
    bg: '#F7F4EC',
    surface: '#FFFDF7',
    secondary: '#7F9AA8',
    onSecondary: '#1B2A31',
    accent: '#C9933B',
    onAccent: '#2C2110',
    ink: '#26343A',
    muted: '#5F6D72',
    border: '#D9D2C3',
    tint: '#E4EBEE',
  },
  {
    id: 'c',
    name: 'Papel & Arcilla',
    mood: 'Cálida, artesanal y cercana',
    bg: '#FBF5EE',
    surface: '#FFFCF7',
    secondary: '#B0897A',
    onSecondary: '#2D1D18',
    accent: '#5F8A74',
    onAccent: '#071810',
    ink: '#3A2E28',
    muted: '#75645C',
    border: '#E3D6C8',
    tint: '#F1E5DE',
  },
  {
    id: 'd',
    name: 'Nube & Eucalipto',
    mood: 'Fresca, calma y limpia · acento mostaza',
    bg: '#F4F7F3',
    surface: '#FCFEFA',
    secondary: '#7FA08F',
    onSecondary: '#17261F',
    accent: '#C9933B',
    onAccent: '#2C2110',
    ink: '#26332D',
    muted: '#64736B',
    border: '#D6DED6',
    tint: '#E6EFEA',
  },
  {
    id: 'e',
    name: 'Hueso & Malva',
    mood: 'Suave, editorial y elegante',
    bg: '#F8F3F1',
    surface: '#FFFDFB',
    secondary: '#9A839B',
    onSecondary: '#2A1F2B',
    accent: '#C59A3D',
    onAccent: '#211806',
    ink: '#322A32',
    muted: '#6F626F',
    border: '#E0D3DC',
    tint: '#EEE6EE',
  },
];

function PaletteBoard({ palette }: { palette: Palette }) {
  return (
    <section
      aria-labelledby={`palette-title-${palette.id}`}
      className="scroll-mt-24 overflow-hidden rounded-[2rem] border"
      id={`palette-${palette.id}`}
      style={{
        backgroundColor: palette.bg,
        borderColor: palette.border,
        boxShadow: '0 24px 60px rgba(31, 28, 20, 0.10)',
        color: palette.ink,
      }}
    >
      <header
        className="flex flex-wrap items-center justify-between gap-4 border-b px-5 py-4 sm:px-7"
        style={{
          backgroundColor: palette.secondary,
          borderColor: `${palette.onSecondary}24`,
          color: palette.onSecondary,
        }}
      >
        <div className="flex items-center gap-3">
          <span
            className="flex h-9 w-9 items-center justify-center rounded-xl text-sm font-black"
            style={{ backgroundColor: palette.surface, color: palette.ink }}
          >
            R
          </span>
          <span className="text-base font-extrabold tracking-tight">REVIA</span>
        </div>
        <nav
          aria-label={`Navegación de ${palette.name}`}
          className="hidden items-center gap-5 text-xs font-bold sm:flex"
        >
          <span className="border-b-2 pb-1" style={{ borderColor: palette.accent }}>
            Explorar
          </span>
          <span>Cómo funciona</span>
          <span>Ayuda</span>
        </nav>
        <span
          className="rounded-xl px-3 py-2 text-xs font-bold"
          style={{ backgroundColor: palette.surface, color: palette.ink }}
        >
          Publicar
        </span>
      </header>

      <div className="grid gap-8 px-5 py-8 sm:px-7 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
        <div>
          <span
            className="inline-flex rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide"
            style={{ backgroundColor: palette.accent, color: palette.onAccent }}
          >
            Bahía Blanca
          </span>
          <h2
            className="mt-4 max-w-xl text-3xl font-black leading-[1.08] tracking-tight sm:text-4xl"
            id={`palette-title-${palette.id}`}
          >
            Lo que ya no usás puede ser lo que alguien está buscando.
          </h2>
          <p className="mt-4 max-w-lg text-sm leading-relaxed" style={{ color: palette.muted }}>
            Comprá y vendé entre particulares, con pago protegido y coordinación directa. Sin
            comisiones para el vendedor.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <span
              className="inline-flex min-h-10 items-center rounded-xl px-4 text-sm font-bold"
              style={{ backgroundColor: palette.secondary, color: palette.onSecondary }}
            >
              Explorar publicaciones
            </span>
            <span
              className="inline-flex min-h-10 items-center rounded-xl border px-4 text-sm font-bold"
              style={{ borderColor: palette.secondary, color: palette.ink }}
            >
              Cómo funciona
            </span>
          </div>
          <div className="mt-7 grid grid-cols-3 gap-3">
            {[
              ['+1.200', 'publicaciones'],
              ['48 h', 'para reclamar'],
              ['0%', 'comisión vendedor'],
            ].map(([value, label]) => (
              <div
                className="rounded-xl border px-3 py-2"
                key={label}
                style={{ backgroundColor: palette.surface, borderColor: palette.border }}
              >
                <p className="text-sm font-black">{value}</p>
                <p
                  className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide"
                  style={{ color: palette.muted }}
                >
                  {label}
                </p>
              </div>
            ))}
          </div>
        </div>

        <article
          className="rounded-2xl border p-3"
          style={{ backgroundColor: palette.surface, borderColor: palette.border }}
        >
          <div
            aria-hidden="true"
            className="relative flex h-44 items-center justify-center overflow-hidden rounded-xl"
            style={{ backgroundColor: palette.tint }}
          >
            <span
              className="absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide"
              style={{ backgroundColor: palette.accent, color: palette.onAccent }}
            >
              Destacado
            </span>
            <span
              className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full"
              style={{ backgroundColor: palette.surface }}
            >
              <Heart
                aria-hidden="true"
                fill={palette.accent}
                size={15}
                style={{ color: palette.accent }}
              />
            </span>
            <div className="flex items-end gap-3 opacity-80">
              <span
                className="h-14 w-14 rounded-full border-[6px]"
                style={{ borderColor: palette.secondary }}
              />
              <span
                className="mb-2 h-5 w-20 rounded-full"
                style={{ backgroundColor: palette.secondary }}
              />
              <span
                className="h-14 w-14 rounded-full border-[6px]"
                style={{ borderColor: palette.secondary }}
              />
            </div>
          </div>
          <div className="px-1 pb-1 pt-4">
            <div className="flex items-center justify-between gap-3">
              <span
                className="text-[10px] font-bold uppercase tracking-wide"
                style={{ color: palette.muted }}
              >
                Bicicletas
              </span>
              <span className="text-[10px] font-semibold" style={{ color: palette.muted }}>
                Publicado hoy
              </span>
            </div>
            <h3 className="mt-1 text-lg font-black">Bicicleta rodado 28</h3>
            <p className="mt-1 text-2xl font-black">$ 180.000</p>
            <div
              className="mt-2 flex items-center justify-between gap-3 text-[11px] font-semibold"
              style={{ color: palette.muted }}
            >
              <span className="inline-flex items-center gap-1">
                <MapPin aria-hidden="true" size={13} />
                Centro, Bahía Blanca
              </span>
              <span className="inline-flex items-center gap-1">
                <Star
                  aria-hidden="true"
                  fill={palette.accent}
                  size={13}
                  style={{ color: palette.accent }}
                />
                4,9
              </span>
            </div>
            <div
              className="mt-4 flex min-h-10 items-center justify-center rounded-xl text-sm font-bold"
              style={{ backgroundColor: palette.secondary, color: palette.onSecondary }}
            >
              Ver publicación
            </div>
          </div>
        </article>
      </div>

      <div className="px-5 pb-8 sm:px-7">
        <div
          className="grid gap-4 rounded-2xl border p-4 sm:grid-cols-[1fr_auto] sm:items-end"
          style={{ backgroundColor: palette.surface, borderColor: palette.border }}
        >
          <div>
            <p className="text-xs font-bold">Buscá en Bahía Blanca</p>
            <div
              className="mt-2 flex min-h-10 items-center gap-2 rounded-xl border px-3 text-xs"
              style={{
                backgroundColor: palette.bg,
                borderColor: palette.border,
                color: palette.muted,
              }}
            >
              <Search aria-hidden="true" size={15} />
              ¿Qué estás buscando?
            </div>
          </div>
          <div className="flex gap-2">
            <span
              className="inline-flex min-h-10 items-center rounded-xl px-4 text-xs font-bold"
              style={{ backgroundColor: palette.secondary, color: palette.onSecondary }}
            >
              Buscar
            </span>
            <span
              className="inline-flex min-h-10 items-center rounded-xl border px-3 text-xs font-bold"
              style={{ borderColor: palette.border, color: palette.ink }}
            >
              Filtros
            </span>
          </div>
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            {['Retiro en mano', 'Punto medio', 'Envío coordinado'].map((label, index) => (
              <span
                className="rounded-full px-3 py-1 text-[10px] font-bold"
                key={label}
                style={{
                  backgroundColor: index === 0 ? palette.secondary : palette.tint,
                  color: index === 0 ? palette.onSecondary : palette.ink,
                }}
              >
                {label}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            className="flex overflow-hidden rounded-xl border"
            style={{ borderColor: palette.border }}
          >
            <span className="h-9 flex-[6]" style={{ backgroundColor: palette.bg }} />
            <span className="h-9 flex-[3]" style={{ backgroundColor: palette.secondary }} />
            <span className="h-9 flex-[1]" style={{ backgroundColor: palette.accent }} />
          </div>
          <div className="flex flex-wrap gap-2 text-[10px] font-bold">
            <span
              className="rounded-full px-2.5 py-1"
              style={{ backgroundColor: palette.tint, color: palette.ink }}
            >
              Fondo 60% {palette.bg}
            </span>
            <span
              className="rounded-full px-2.5 py-1"
              style={{ backgroundColor: palette.secondary, color: palette.onSecondary }}
            >
              Secundario 30% {palette.secondary}
            </span>
            <span
              className="rounded-full px-2.5 py-1"
              style={{ backgroundColor: palette.accent, color: palette.onAccent }}
            >
              Acento 10% {palette.accent}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function PaletasPage() {
  return (
    <main className="min-h-screen bg-[#E8E3D7] px-4 py-8 text-[#2C2A24] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="rounded-[2rem] border border-[#D6CEBD] bg-[#F8F4EA] p-6 sm:p-8">
          <p className="text-[11px] font-black uppercase tracking-[0.18em] text-[#8A6A4A]">
            REVIA · laboratorio de paletas
          </p>
          <h1 className="mt-3 max-w-3xl text-3xl font-black leading-tight tracking-tight sm:text-5xl">
            Cinco opciones claras para elegir con los ojos, no con la imaginación.
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#625C50]">
            Todas usan fondo claro, superficies claras y un secundario de tono medio. El color
            fuerte queda limitado al 10%. Mirá la mini-interfaz completa de cada una y anotá la
            letra que más te gusta.
          </p>
          <nav aria-label="Opciones de paleta" className="mt-6 flex flex-wrap gap-2">
            {palettes.map((palette) => (
              <a
                className="rounded-full border px-3 py-2 text-xs font-bold transition-transform hover:-translate-y-0.5"
                href={`#palette-${palette.id}`}
                key={palette.id}
                style={{
                  backgroundColor: palette.tint,
                  borderColor: palette.border,
                  color: palette.ink,
                }}
              >
                {palette.id.toUpperCase()} · {palette.name}
              </a>
            ))}
          </nav>
        </header>

        <div className="mt-6 space-y-6">
          {palettes.map((palette) => (
            <div key={palette.id}>
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-full text-sm font-black"
                    style={{ backgroundColor: palette.secondary, color: palette.onSecondary }}
                  >
                    {palette.id.toUpperCase()}
                  </span>
                  <h2 className="text-lg font-black">{palette.name}</h2>
                </div>
                <p className="text-xs font-semibold text-[#625C50]">{palette.mood}</p>
              </div>
              <PaletteBoard palette={palette} />
            </div>
          ))}
        </div>

        <footer className="mt-8 rounded-[2rem] border border-[#D6CEBD] bg-[#F8F4EA] p-6 text-sm text-[#625C50]">
          <p className="font-bold text-[#2C2A24]">¿Cómo seguimos?</p>
          <p className="mt-1">
            Decime una letra o una combinación. Si querés, también puedo mezclar el fondo de una con
            el secundario de otra y el acento de una tercera. No aplico nada hasta que elijas.
          </p>
        </footer>
      </div>
    </main>
  );
}
