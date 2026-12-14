import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Trophy } from "lucide-react";
import { FadeIn } from "@/components/motion/fade-in";
import { CredentialLink } from "@/components/site/credential-link";
import { SectionHeading } from "@/components/site/section-heading";
import { PROJECT_TYPE_LABELS, personalProjectHref } from "@/lib/constants";
import type { PersonalProjectRow, SectionRow } from "@/lib/types";

const MAX_CARD_TAGS = 5;

interface PersonalProjectsSectionProps {
  section: SectionRow;
  projects: PersonalProjectRow[];
}

/** Projects & Hackathons: one card per build, each leading to its own page. */
export function PersonalProjectsSection({ section, projects }: PersonalProjectsSectionProps) {
  if (projects.length === 0) return null;

  return (
    <section id={section.key} className="py-24 md:py-32 border-b border-[color:var(--hairline)]">
      <SectionHeading eyebrow={section.eyebrow} heading={section.heading} />
      <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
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
      delay={index * 0.11}
      className="shine-on-hover group relative flex flex-col overflow-hidden border border-[color:var(--hairline)] rounded-2xl bg-card hover:border-primary/50 hover:-translate-y-1 hover:shadow-[0_20px_50px_-25px_var(--primary)] transition-all duration-500 ease-out"
    >
      {project.image_url && (
        <Link
          href={href}
          tabIndex={-1}
          aria-hidden
          className="relative block aspect-[16/9] overflow-hidden border-b border-[color:var(--hairline)]"
        >
          <Image
            src={project.image_url}
            alt=""
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
            className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
          />
        </Link>
      )}

      <div className="flex flex-1 flex-col p-6 md:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono-tight text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            {PROJECT_TYPE_LABELS[project.project_type]} · {project.date_label}
          </span>
          {project.result && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/5 px-2.5 py-1 font-mono-tight text-[10px] uppercase tracking-[0.16em] text-primary">
              <Trophy aria-hidden className="h-3 w-3" />
              {project.result}
            </span>
          )}
        </div>

        <h3 className="mt-5 font-display text-xl md:text-2xl leading-snug tracking-tight">
          <Link href={href} className="transition-colors duration-500 hover:text-primary group-hover:text-primary">
            {project.title}
          </Link>
        </h3>
        {project.event_name && (
          <p className="mt-1 text-xs text-muted-foreground">{project.event_name}</p>
        )}
        <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{project.summary}</p>

        <ul className="mt-5 flex flex-wrap gap-2" aria-label="Tech stack">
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

        <div className="mt-auto pt-6">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-[color:var(--hairline)] pt-4">
            <Link
              href={href}
              className="group/details inline-flex items-center gap-1.5 text-sm font-medium text-primary"
            >
              View details
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover/details:translate-x-0.5" />
            </Link>
            {project.github_url && (
              <CredentialLink
                href={project.github_url}
                label="GitHub"
                ariaLabel={`${project.title} on GitHub`}
              />
            )}
            {project.demo_url && (
              <CredentialLink
                href={project.demo_url}
                label="Live demo"
                ariaLabel={`Live demo of ${project.title}`}
              />
            )}
          </div>
        </div>
      </div>
    </FadeIn>
  );
}
