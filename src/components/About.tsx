import { about } from "@/config/content";

/** The calm stretch: the stars fade behind the text so it is easy to read. */
export function About() {
  return (
    <section
      id="about"
      className="calm-sky py-28 lg:py-40"
    >
      <div className="mx-auto grid max-w-7xl gap-x-20 gap-y-14 px-5 sm:px-10 lg:grid-cols-2">
        <div>
          <h2 className="text-[clamp(2.4rem,5vw,4.25rem)] font-semibold leading-[1.02] tracking-[-0.025em]">About me</h2>
          <div className="mt-6 max-w-[34rem] space-y-4 text-lg leading-relaxed lg:text-xl lg:leading-relaxed">
            {about.intro.map((t) => (
              <p key={t}>{t}</p>
            ))}
          </div>

          <h3 className="mt-12 text-2xl font-semibold text-gold">Education</h3>
          <ul className="mt-4 space-y-5">
            {about.education.map((e) => (
              <li key={e.school}>
                <p className="text-lg font-medium">{e.school}</p>
                <p>{e.detail}</p>
                <p className="text-mist">{e.dates}</p>
              </li>
            ))}
          </ul>

          <h3 className="mt-12 text-2xl font-semibold text-gold">Skills</h3>
          <dl className="mt-4 space-y-3">
            {about.skills.map((s) => (
              <div key={s.label} className="sm:grid sm:grid-cols-[9.5rem_1fr]">
                <dt className="text-mist">{s.label}</dt>
                <dd>{s.items}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="lg:pt-3">
          <h3 className="text-2xl font-semibold text-gold">Experience</h3>
          <ul className="mt-5 space-y-10">
            {about.experience.map((e) => (
              <li key={e.place}>
                <p className="text-xl font-medium">{e.role}</p>
                <p>{e.place}</p>
                <p className="text-mist">{e.dates}</p>
                <ul className="mt-3 max-w-[34rem] list-disc space-y-2 pl-5 leading-relaxed marker:text-gold">
                  {e.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
          <h3 className="mt-12 text-2xl font-semibold text-gold">Earlier</h3>
          <ul className="mt-4 space-y-4">
            {about.earlier.map((e) => (
              <li key={e.what} className="max-w-[34rem]">
                {e.what}
                <span className="block text-mist">{e.dates}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
