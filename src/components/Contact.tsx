import { Constellation } from "@/components/Constellation";
import { profile } from "@/config/content";

export function Contact() {
  return (
    <section
      id="contact"
      className="mx-auto flex min-h-svh max-w-7xl flex-col items-center justify-center gap-10 px-5 py-24 text-center sm:px-10"
    >
      <div data-constellation className="w-[min(82vw,34rem)]">
        <Constellation className="stand-in w-full" />
      </div>
      <div>
        <h2 className="text-[clamp(2.4rem,5vw,4.25rem)] font-semibold leading-[1.02] tracking-[-0.025em]">Let&rsquo;s talk</h2>
        <p className="mx-auto mt-5 max-w-md text-lg leading-relaxed">
          I&rsquo;m looking for software and AI engineering internships. Email is the best way to reach me.
        </p>
        <p className="mt-8 text-2xl font-medium sm:text-3xl">
          <a className="link" href={`mailto:${profile.email}`}>{profile.email}</a>
        </p>
        <p className="mt-7 flex justify-center gap-8 text-lg font-medium">
          <a className="link" href={profile.github}>GitHub</a>
          <a className="link" href={profile.linkedin}>LinkedIn</a>
        </p>
      </div>
    </section>
  );
}
