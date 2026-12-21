import Link from "next/link";
import { PlanetArt } from "@/components/PlanetArt";
import { profile, projects } from "@/config/content";

// How far each planet sits above or below the flight path on wide screens.
const OFFSETS = ["lg:translate-y-0", "lg:translate-y-6", "lg:translate-y-2", "lg:-translate-y-8"];

export function Hero() {
  return (
    <section id="top" className="mx-auto flex min-h-svh max-w-7xl flex-col justify-between gap-10 px-5 pb-8 pt-24 sm:px-10 lg:pb-14 lg:pt-28">
      <div>
        <h1>
          <span className="block text-[clamp(3.1rem,9.2vw,8.25rem)] font-semibold leading-[0.95] tracking-[-0.035em]">
            {profile.name}
          </span>{" "}
          <span lang="ka" className="mt-3 block text-[clamp(1.6rem,4vw,3.4rem)] font-medium leading-tight text-gold lg:mt-5">
            {profile.nameGeorgian}
          </span>
        </h1>
        <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink lg:mt-8 lg:text-[1.375rem]">{profile.role}</p>
        <p className="mt-5 flex flex-wrap gap-x-7 gap-y-5 text-lg font-medium lg:mt-7">
          <a className="link" href={`mailto:${profile.email}`}>Email me</a>
          <a className="link" href={profile.github}>GitHub</a>
          <a className="link" href={profile.linkedin}>LinkedIn</a>
        </p>
      </div>

      <nav aria-label="Projects" className="relative">
        <svg
          viewBox="0 0 1200 150"
          preserveAspectRatio="none"
          overflow="visible"
          className="absolute inset-x-0 top-0 hidden h-36 w-full lg:block"
          aria-hidden
        >
          <path
            d="M-120 60 C -40 62 20 68 72 72 S 290 97 384 96 S 600 88 696 80 S 920 46 1008 40 S 1240 24 1320 22"
            fill="none"
            stroke="#f6c667"
            strokeOpacity="0.4"
            strokeWidth="1.5"
            strokeDasharray="3 9"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <ul className="relative grid gap-1 sm:grid-cols-2 sm:gap-x-8 lg:grid-cols-4">
          {projects.map((p, i) => (
            <li key={p.id} className={OFFSETS[i]}>
              <Link href={`#${p.id}`} className="group flex items-center gap-3 lg:flex-col lg:items-start lg:gap-3">
                <PlanetArt
                  id={p.id}
                  className="size-16 shrink-0 transition-transform duration-500 ease-out group-hover:scale-110 lg:size-36"
                />
                <span>
                  <span className="block text-lg font-medium leading-snug group-hover:text-gold lg:text-xl">{p.name}</span>
                  <span className="block text-mist">{p.short}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </section>
  );
}
