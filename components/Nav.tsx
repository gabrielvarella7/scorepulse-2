import Link from "next/link";

const links = [
  { href: "/", label: "Novo edital" },
  { href: "/editais", label: "Editais" },
  { href: "/arvore", label: "Conteúdo Programático" },
  { href: "/questoes", label: "Questões" },
];

export function Nav() {
  return (
    <header className="border-b border-zinc-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="text-lg font-semibold tracking-tight text-zinc-900">
          ScorePulse <span className="text-sky-700">2.0</span>
        </Link>
        <nav className="flex flex-wrap gap-3 text-sm">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-zinc-600 hover:text-sky-700"
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
