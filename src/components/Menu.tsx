"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { projects } from "@/config/content";

const items = [
  ...projects.map((p) => ({ label: p.name, href: `/#${p.id}` })),
  { label: "About", href: "/#about" },
  { label: "Contact", href: "/#contact" },
];

/** Jump to any part of the site. A row of links on desktop, a button on phones. */
export function Menu() {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 ${open ? "bg-navy-950" : "bg-linear-to-b from-navy-950 via-navy-950/85 to-transparent"} lg:bg-transparent`}
      onBlur={(e) => {
        // Close when keyboard focus leaves the menu.
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <nav aria-label="Main" className="mx-auto max-w-7xl px-5 sm:px-10">
        <div className="flex h-16 items-center justify-between lg:h-20">
          <Link href="/#top" className="py-2 text-lg font-semibold text-gold" aria-label="Elene Mildiani, back to the start">
            EM
          </Link>
          <button
            ref={button}
            type="button"
            aria-expanded={open}
            aria-controls="menu-list"
            onClick={() => setOpen(!open)}
            className="-mr-3 px-3 py-3 font-medium lg:hidden"
          >
            {open ? "Close" : "Menu"}
          </button>
          <ul className="hidden gap-8 text-[0.95rem] text-mist lg:flex">
            {items.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="py-2 transition-colors hover:text-gold">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <ul id="menu-list" hidden={!open} className="pb-6 lg:hidden">
          {items.map((item) => (
            <li key={item.href}>
              <Link href={item.href} onClick={() => setOpen(false)} className="block py-3 text-xl font-medium">
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
