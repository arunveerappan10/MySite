"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SECTION_PAGES, sectionHref } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { ProfileRow, SectionRow, SettingsRow } from "@/lib/types";

interface SiteNavProps {
  sections: SectionRow[];
  settings: SettingsRow;
  profile: ProfileRow;
}

function splitCompactName(fullName: string) {
  const tokens = fullName.trim().split(/\s+/);
  if (tokens.length <= 1) return { first: fullName, rest: "" };
  const compact = tokens.slice(0, -1);
  return { first: compact[0], rest: compact.slice(1).join(" ") };
}

export function SiteNav({ sections, settings, profile }: SiteNavProps) {
  const navItems = sections
    .filter((s) => s.is_published && s.nav_label)
    .sort((a, b) => a.position - b.position);
  const { first, rest } = splitCompactName(profile.full_name);
  const pathname = usePathname();
  const [scrolledTo, setScrolledTo] = useState<string>(navItems[0]?.key ?? "");
  // On a section's own page that section is current; on the home page, whichever is in view.
  const active = navItems.find((item) => SECTION_PAGES[item.key] === pathname)?.key ?? scrolledTo;

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setScrolledTo(entry.target.id);
        });
      },
      { rootMargin: "-40% 0px -55% 0px" },
    );
    navItems.forEach((item) => {
      const el = document.getElementById(item.key);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
    // The nav lives in the layout and survives client navigation, so re-observe whenever
    // the route changes — arriving on the home page from /volunteering must find the
    // section elements that page renders. navItems is derived from props fixed per request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return (
    <header className="sticky top-0 z-40 backdrop-blur-md bg-background/80 border-b border-[color:var(--hairline)]">
      <div className="mx-auto max-w-6xl px-4 md:px-10 h-14 flex items-center gap-4 md:gap-6">
        <Link href="/#top" className="font-display text-lg md:text-xl tracking-tight shrink-0">
          {first}
          {rest && <span className="hidden sm:inline"> {rest}</span>}
          <span className="text-primary">.</span>
        </Link>
        <nav
          aria-label="Section navigation"
          className="ml-auto flex items-center gap-5 md:gap-8 text-sm overflow-x-auto no-scrollbar min-w-0"
        >
          {navItems.map((item) => (
            <Link
              key={item.key}
              href={sectionHref(item.key)}
              className={cn(
                "shine-on-hover group relative inline-block shrink-0 px-1 py-1 rounded-md transition-colors",
                active === item.key
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span className="relative inline-block transition-transform duration-500 group-hover:translate-x-0.5">
                {item.nav_label}
              </span>
              <span
                aria-hidden
                className={cn(
                  "absolute left-1 right-1 -bottom-0.5 h-px bg-primary origin-left transition-transform duration-500",
                  active === item.key ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100",
                )}
              />
            </Link>
          ))}
        </nav>
        <a
          href={settings.nav_cta_href}
          className="group hidden sm:inline-flex items-center gap-2 shrink-0 text-sm border border-foreground rounded-full px-3.5 py-1.5 hover:bg-primary hover:border-primary hover:text-primary-foreground transition-colors"
        >
          {settings.nav_cta_label}
          <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </a>
      </div>
    </header>
  );
}
