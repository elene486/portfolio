import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PlanetArt } from "@/components/PlanetArt";
import { projects } from "@/config/content";

type Props = { params: Promise<{ slug: string }> };

// Build one page per project ahead of time. Any other address is a 404.
export const dynamicParams = false;
export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = projects.find((p) => p.id === slug);
  return { title: project?.name, description: project && [project.tagline, project.summary].filter(Boolean).join(" ") };
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const index = projects.findIndex((p) => p.id === slug);
  if (index < 0) notFound();
  const project = projects[index];
  const next = projects[(index + 1) % projects.length];

  return (
    <article className="relative">
      <div
        data-planet={project.id}
        className="pointer-events-none absolute -right-28 -top-10 w-[22rem] sm:-right-24 sm:w-[32rem] sideways:w-[24rem] lg:-right-20 lg:-top-24 lg:w-[52rem]"
      >
        <PlanetArt id={project.id} className="w-full" replacedBy3D />
      </div>
      <div className="relative mx-auto max-w-7xl px-5 pb-20 pt-60 sm:px-10 sm:pt-72 sideways:pt-24 lg:pt-40">
        <Link href={`/#${project.id}`} className="link inline-block py-1 text-lg font-medium">
          Back to the journey
        </Link>
        <h1 className="mt-6 max-w-2xl text-[clamp(2.75rem,7vw,6rem)] lg:max-w-xl font-semibold leading-[0.98] tracking-[-0.03em]">
          {project.name}
        </h1>
        <p className="mt-5 max-w-lg text-xl font-medium leading-snug text-gold lg:text-2xl">{project.tagline}</p>
        {project.summary && <p className="mt-5 max-w-lg text-lg leading-relaxed">{project.summary}</p>}
        <p className="mt-5 max-w-lg text-mist">
          {project.tech.join(", ")}
          {project.status && <span className="block text-teal">{project.status}</span>}
        </p>
        {project.links.length > 0 && (
          <p className="mt-7 flex flex-wrap gap-x-7 gap-y-5 text-lg font-medium">
            {project.links.map((l) => (
              <a key={l.href} className="link" href={l.href}>
                {l.label}
              </a>
            ))}
          </p>
        )}

        {project.details.length > 0 ? (
          <div className="mt-20 grid gap-x-16 gap-y-12 md:grid-cols-2 lg:mt-32">
            {project.details.map((d) => (
              <section key={d.title} className="max-w-[34rem]">
                <h2 className="text-2xl font-semibold leading-tight">{d.title}</h2>
                <p className="mt-3 text-lg leading-relaxed text-ink/90">{d.text}</p>
              </section>
            ))}
          </div>
        ) : (
          <p className="mt-20 max-w-lg rounded-2xl border border-dashed border-navy-600 p-6 text-lg leading-relaxed text-mist">
            I&rsquo;m still writing about this project. More details are coming soon.
          </p>
        )}

        <p className="mt-24 text-lg text-mist">
          Next planet
          <Link
            href={`/projects/${next.id}`}
            className="mt-1 flex items-center gap-4 text-3xl font-semibold text-ink transition-colors hover:text-gold"
          >
            <PlanetArt id={next.id} className="size-20" />
            {next.name}
          </Link>
        </p>
      </div>
    </article>
  );
}
