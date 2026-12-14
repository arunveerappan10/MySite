import Link from "next/link";
import { ArrowRight, Trophy } from "lucide-react";
import { FadeIn } from "@/components/motion/fade-in";
import { CredentialLink } from "@/components/site/credential-link";
import { SectionHeading } from "@/components/site/section-heading";
import { PROJECT_TYPE_LABELS, personalProjectHref } from "@/lib/constants";
import type { PersonalProjectRow, SectionRow } from "@/lib/types";

const MAX_CARD_TAGS = 6;

interface PersonalProjectsSectionProps {
  section: SectionRow;
  projects: PersonalProjectRow[];
}

/** Projects & Hackathons: medium cards, two per row, holding the basics only — no image.
 * The whole card opens the project's own page, where the cover and full write-up live. */
export function PersonalProjectsSection({ section, projects }: PersonalProjectsSectionProps) {
  if (projects.length === 0) return null;

  return (
    <section id={section.key} className="py-24 md:py-32 border-b border-[color:var(--hairline)]">
      <SectionHeading eyebrow={section.eyebrow} heading={section.heading} />
      <ul className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {projects.map((project, i) => (
          <ProjectCard key={project.id} project={project} index={i} />
        ))}
      </ul>
    </section>
  );
}

function ProjectCard({ project, index }: { project: PersonalProjectRow; index: number }) {
  const href = personalProjectHref(project.slug);
  const extraTags = project.tech_stack.length - MAX_CARD_TAGS;

  return (
    <FadeIn
      as="li"
      delay={index * 0.1}
      className="shine-on-hover group relative flex flex-col rounded-2xl border border-[color:var(--hairline)] bg-card p-6 md:p-8 transition-all duration-500 ease-out hover:-translate-y-1 hover:border-primary/50 hover:shadow-[0_20px_50px_-25px_var(--primary)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-mono-tight text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
          {PROJECT_TYPE_LABELS[project.project_type]} · {project.date_label}
        </span>
        {project.result && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/5 px-2.5 py-1 font-mono-tight text-[10px] uppercase tracking-[0.16em] text-primary">
            <Trophy aria-hidden className="h-3 w-3" />
            {project.result}
          </span>
        )}
      </div>

      <h3 className="mt-6 font-display text-2xl md:text-3xl leading-tight tracking-tight transition-colors duration-500 group-hover:text-primary">
        {/* Stretched over the whole card, so clicking anywhere opens the project. The
            GitHub/demo links below sit above it and still open on their own. */}
        <Link
          href={href}
          className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-primary"
        >
          {project.title}
        </Link>
      </h3>
      {project.event_name && (
        <p className="mt-2 text-sm text-muted-foreground">{project.event_name}</p>
      )}
      <p className="mt-4 text-[15px] text-muted-foreground leading-relaxed">{project.summary}</p>

      <ul className="mt-6 flex flex-wrap gap-2" aria-label="Tech stack">
        {project.tech_stack.slice(0, MAX_CARD_TAGS).map((tech) => (
          <li
            key={tech}
            className="text-[10px] font-mono-tight uppercase tracking-[0.15em] px-2.5 py-1 rounded-full border border-[color:var(--hairline)] text-muted-foreground group-hover:border-primary/40 group-hover:text-foreground transition-colors duration-500"
          >
            {tech}
          </li>
        ))}
        {extraTags > 0 && (
          <li className="text-[10px] font-mono-tight uppercase tracking-[0.15em] px-2.5 py-1 text-muted-foreground">
            +{extraTags}
          </li>
        )}
      </ul>

      <div className="mt-auto pt-7">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-[color:var(--hairline)] pt-5">
          <span
            aria-hidden
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary"
          >
            View details
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
          </span>
          {project.github_url && (
            <span className="relative z-10">
              <CredentialLink href={project.github_url} label="GitHub" ariaLabel={`${project.title} on GitHub`} />
            </span>
          )}
          {project.demo_url && (
            <span className="relative z-10">
              <CredentialLink href={project.demo_url} label="Live demo" ariaLabel={`Live demo of ${project.title}`} />
            </span>
          )}
        </div>
      </div>
    </FadeIn>
  );
}
