import { About } from "@/components/About";
import { Contact } from "@/components/Contact";
import { Hero } from "@/components/Hero";
import { ProjectStop } from "@/components/ProjectStop";
import { projects } from "@/config/content";

export default function Home() {
  return (
    <>
      <Hero />
      {projects.map((p) => (
        <ProjectStop key={p.id} project={p} />
      ))}
      <About />
      <Contact />
    </>
  );
}
