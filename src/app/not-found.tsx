import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-svh max-w-7xl flex-col justify-center px-5 sm:px-10">
      <h1 className="text-[clamp(2.75rem,7vw,6rem)] font-semibold leading-[0.98] tracking-[-0.03em]">Lost in space</h1>
      <p className="mt-5 max-w-lg text-lg leading-relaxed">This page doesn&rsquo;t exist. The planets are all still where they were.</p>
      <p className="mt-7 text-lg font-medium">
        <Link className="link" href="/">
          Back to the start
        </Link>
      </p>
    </section>
  );
}
