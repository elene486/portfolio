import Link from "next/link";
import { PlanetArt } from "@/components/PlanetArt";
import { planets } from "@/config/planets";
import type { Project } from "@/config/content";

/** One stop on the journey: a planet on one side and its project on the other. */
export function ProjectStop({ project }: { project: Project }) {
  const onLeft = planets[project.id].side === "left";
  const href = `/projects/${project.id}`;

  return (
    <section
      id={project.id}
      aria-labelledby={`${project.id}-title`}
      className="mx-auto grid min-h-svh max-w-7xl content-center items-center gap-4 px-5 py-20 sm:px-10 sideways:grid-cols-[2fr_3fr] sideways:gap-8 sideways:pb-6 lg:grid-cols-12 lg:gap-8"
    >
      <Link
        href={href}
        tabIndex={-1}
        aria-hidden
        data-planet={project.id}
        className={`mx-auto block w-[min(84vw,26rem)] sideways:w-full transition-transform duration-700 ease-out hover:scale-[1.03] lg:row-start-1 lg:w-full ${
          onLeft ? "lg:col-span-7 lg:col-start-1 lg:-ml-16" : "lg:col-span-7 lg:col-start-6 lg:ml-16"
        }`}
      >
        <PlanetArt id={project.id} className="w-full" replacedBy3D />
      </Link>

      <div className={`lg:row-start-1 ${onLeft ? "lg:col-span-5 lg:col-start-8" : "lg:col-span-5 lg:col-start-1"}`}>
        <h2 id={`${project.id}-title`} className="text-[clamp(2.4rem,5vw,4.25rem)] font-semibold leading-[1.02] tracking-[-0.025em]">
          {project.name}
        </h2>
        <p className="mt-4 text-xl font-medium leading-snug text-gold lg:text-2xl">{project.tagline}</p>
        {project.summary && <p className="mt-4 max-w-lg text-lg leading-relaxed">{project.summary}</p>}
        <p className="mt-4 text-mist">{project.tech.join(", ")}</p>
        <p className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-5 text-lg font-medium">
          <Link
            href={href}
            className="rounded-full bg-gold px-6 py-3 text-navy-950 transition-colors hover:bg-[#ffdc94]"
          >
            Visit this planet<span className="sr-only">: {project.name}</span>
          </Link>
          {project.links.map((l) => (
            <a key={l.href} className="link" href={l.href}>
              {l.label}
              <span className="sr-only">: {project.name}</span>
            </a>
          ))}
        </p>
      </div>
    </section>
  );
}
