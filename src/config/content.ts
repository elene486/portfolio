/**
 * All the words on the site. Every fact comes from the resume or from the
 * project's own code. Do not add numbers, users or results that aren't there.
 */
import type { PlanetId } from "./planets";

export const profile = {
  name: "Elene Mildiani",
  nameGeorgian: "ელენე მილდიანი",
  role: "Computer science student at Boston University, looking for software and AI engineering internships.",
  email: "emild@bu.edu",
  github: "https://github.com/elene486",
  linkedin: "https://www.linkedin.com/in/elene-mildiani-298783213",
};

export type Project = {
  id: PlanetId;
  name: string;
  /** A few words for the flight map in the hero. */
  short: string;
  tagline: string;
  /** Left out while the write-up is missing. */
  summary?: string;
  tech: string[];
  status?: string;
  links: { label: string; href: string }[];
  /** The project page. Empty means the write-up is still missing. */
  details: { title: string; text: string }[];
};

export const projects: Project[] = [
  {
    id: "georgian-shades",
    name: "Georgian Shades",
    short: "Mobile party game",
    tagline: "A charades game for phones, made in Georgian.",
    summary:
      "Friends act out the word on the screen. Tilt the phone forward when the guess is right, or back to skip. I designed and built it from scratch for Georgian speakers living abroad.",
    tech: ["React Native", "TypeScript", "Expo"],
    status: "Prepared for Google Play launch",
    links: [{ label: "Code on GitHub", href: "https://github.com/elene486/georgian-charades" }],
    details: [
      {
        title: "Tilting is the controller",
        text: "The game reads the phone's motion sensor while a round is running. After each tilt it ignores movement for one second, so a single motion can't score twice.",
      },
      {
        title: "Words written for Georgian speakers",
        text: "There are more than ten themed categories in Georgian script. Three extra bundles, Georgian World, Entertainment World and Pop Culture, form a freemium model.",
      },
      {
        title: "Players can make their own decks",
        text: "A custom deck has a title, a color, a photo and any words you like. It is saved on the phone, so it's still there next time.",
      },
      {
        title: "Fixing the flash and the glitch",
        text: "The screen flashed white after loading, and glitched when turning between the sideways game and the upright results. I moved the turn back to portrait until after the results screen finishes its transition, so the two no longer compete.",
      },
    ],
  },
  {
    id: "cooked",
    name: "Cooked",
    short: "AI web app",
    tagline: "Sports opinions, graded by AI.",
    summary:
      "Paste an old sports take and see how badly it aged, or make a prediction and let the AI argue back. When the real result is in, settle it and get a final grade.",
    tech: ["React", "Tailwind", "Groq", "Gemini", "Supabase"],
    status: "Live",
    links: [
      { label: "Open the app", href: "https://cooked-topaz.vercel.app" },
      { label: "Code on GitHub", href: "https://github.com/elene486/cooked" },
    ],
    details: [
      {
        title: "Two AI models, one answer",
        text: "Groq answers first because it's fast. If it is rate limited, times out or returns something broken, the server asks Gemini instead. Both replies are turned into the same shape, so the page never needs to know which model answered.",
      },
      {
        title: "Prompts with rules and examples",
        text: "Each mode has its own instructions and sample answers. They tell the model to use facts it is confident in, to say when it doesn't know a result, and to vary its wording.",
      },
      {
        title: "Live scores that fail quietly",
        text: "Scores come from public scoreboards for the NFL, NBA and soccer. If one league's feed breaks, the others still show.",
      },
      {
        title: "Keys stay on the server",
        text: "The browser only talks to my own server function. The AI keys never reach the page.",
      },
    ],
  },
  {
    id: "periodic-table",
    name: "3D Periodic Table",
    short: "Chemistry in 3D",
    tagline: "An interactive 3D periodic table for students, teachers and anyone curious about chemistry.",
    summary:
      "I wanted students to see what elements really look like, not just read numbers in a table. Copper is the first element, and I'm building 10 elements one at a time.",
    tech: ["Next.js", "TypeScript", "React Three Fiber", "Three.js", "Tailwind", "Claude Code"],
    status: "In progress",
    // TODO(Elene): add the live link.
    links: [{ label: "Code on GitHub", href: "https://github.com/elene486/periodic-table-3d" }],
    details: [
      {
        title: "A copper nugget made in code",
        text: "The realistic 3D nugget is made fully in code, with no downloaded models. You can rotate it and zoom in.",
      },
      {
        title: "Every number has a source",
        text: "A facts section for students links every number to where it came from: PubChem or CIAAW.",
      },
      {
        title: "Works on phones",
        text: "It has touch controls and a reduced motion setting.",
      },
      {
        title: "Working on next",
        text: "A scroll journey from the nugget into its crystal structure, the atom and the nucleus.",
      },
    ],
  },
  {
    id: "servicelog",
    name: "ServiceLog",
    short: "Field service tracker",
    tagline: "A tracker for equipment repairs in the field.",
    summary:
      "Log a service call with the equipment, the place, the problem and the technician. Then follow it from open, to in progress, to resolved.",
    tech: ["Next.js", "TypeScript", "Prisma", "Tailwind"],
    links: [{ label: "Code on GitHub", href: "https://github.com/elene486/servicelog" }],
    details: [
      {
        title: "One clear list",
        text: "The newest calls come first, with counts of open, in progress and resolved work above them.",
      },
      {
        title: "Changes run on the server",
        text: "Creating, updating and deleting calls use Next.js server actions. The page refreshes its data after each one, so the list and the counts always agree.",
      },
      {
        title: "A small, typed database",
        text: "Prisma describes a service call once, and TypeScript checks every place that uses it. Status can only be one of three values.",
      },
    ],
  },
];

export const about = {
  intro: [
    "I'm a computer science student who likes building things people can pick up and play with. So far that means a mobile game in my own language, an AI web app and tools for the web.",
    "I've also taught beginners to code, from their first loops to games of their own.",
  ],
  education: [
    {
      school: "Boston University",
      detail: "BS in Computer Science, 4.0 GPA",
      dates: "Expected spring 2029",
    },
    {
      school: "Brooklyn College",
      detail: "Computer Science, 4.0 GPA",
      dates: "Fall 2024 to spring 2025",
    },
  ],
  skills: [
    { label: "Languages", items: "Java, Python, JavaScript, TypeScript, C#, HTML and CSS" },
    { label: "Web and mobile", items: "React, React Native, Expo, Next.js, Tailwind, Prisma" },
    { label: "Also", items: "Unity, Git, Tkinter, Claude Code" },
  ],
  experience: [
    {
      role: "Coding Instructor",
      place: "SK Academy, Brooklyn",
      dates: "January to June 2026",
      points: [
        "Designed a project-based curriculum where students built their own games and animations.",
        "Adapted lessons to each student, from first loops and conditionals to independent projects.",
      ],
    },
    {
      role: "Software Developer Intern",
      place: "Rising Up Together, remote",
      dates: "September to December 2025",
      points: [
        "Built the first sign-up page, along with interface features and layout updates.",
        "Helped structure the host membership tiers.",
      ],
    },
  ],
  earlier: [
    { what: "President, Robotics Club, Edward R. Murrow High School", dates: "2023 to 2024" },
    { what: "Computer Science Classroom Assistant, Edward R. Murrow High School", dates: "2022 to 2024" },
  ],
};
