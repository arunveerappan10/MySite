import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Trophy } from "lucide-react";
import { FadeIn } from "@/components/motion/fade-in";
import { CredentialLink } from "@/components/site/credential-link";
import { SectionHeading } from "@/components/site/section-heading";
import { PROJECT_TYPE_LABELS, personalProjectHref } from "@/lib/constants";
import type { PersonalProjectRow, SectionRow } from "@/lib/types";

const MAX_ROW_TAGS = 6;

interface PersonalProjectsSectionProps {
  section: SectionRow;
  projects: PersonalProjectRow[];
}

/** Projects & Hackathons as an editorial index: one hairline-separated row per project,
 * a large number, a small cover and the facts on the left, the story and links on the
 * right. Every row leads to the project's own page, which carries no image. */
export function PersonalProjectsSection({ section, projects }: PersonalProjectsSectionProps) {
  if (projects.length === 0) return null;

  return (
    <section id={section.key} className="py-24 md:py-32 border-b border-[color:var(--hairline)]">
      <SectionHeading eyebrow={section.eyebrow} heading={section.heading} />
      <ol className="border-t border-[color:var(--hairline)]">
        {projects.map((project, i) => (
          <ProjectRow key={project.id} project={project} index={i} />
        ))}
      </ol>
    </section>
  );
}

function ProjectRow({ project, index }: { project: PersonalProjectRow; index: number }) {
  const href = personalProjectHref(project.slug);
  const extraTags = project.tech_stack.length - MAX_ROW_TAGS;

  return (
    <FadeIn
      as="li"
      delay={index * 0.08}
      className="group relative grid grid-cols-1 gap-6 border-b border-[color:var(--hairline)] py-10 md:grid-cols-12 md:gap-10 md:py-14"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute left-0 top-0 h-px w-full origin-left scale-x-0 bg-primary transition-transform duration-700 ease-out group-hover:scale-x-100"
      />

      <div className="md:col-span-4">
        <div className="font-display text-5xl md:text-6xl leading-none text-muted-foreground/40 transition-colors duration-500 group-hover:text-primary">
          {String(index + 1).padStart(2, "0")}
        </div>
        {project.image_url && (
          <Link
            href={href}
            tabIndex={-1}
            aria-hidden
            className="mt-6 inline-flex max-w-full rounded-xl border border-[color:var(--hairline)] bg-card p-3 transition-colors duration-500 group-hover:border-primary/40"
          >
            {/* Small, at its own shape: covers range from wide logos to screenshots, so the
                box fits the image rather than cropping it to a fixed frame. */}
            <Image
              src={project.image_url}
              alt=""
              width={384}
              height={216}
              className="block h-auto w-auto max-h-28 max-w-full rounded-md"
            />
          </Link>
        )}
        <div className="mt-6 font-mono-tight text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
          {PROJECT_TYPE_LABELS[project.project_type]} · {project.date_label}
        </div>
        {project.result && (
          <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/5 px-2.5 py-1 font-mono-tight text-[10px] uppercase tracking-[0.16em] text-primary">
            <Trophy aria-hidden className="h-3 w-3" />
            {project.result}
          </span>
        )}
        {project.event_name && (
          <p className="mt-3 text-sm text-muted-foreground">{project.event_name}</p>
        )}
      </div>

      <div className="md:col-span-8">
        <h3 className="font-display text-3xl md:text-4xl leading-tight tracking-tight">
          <Link
            href={href}
            className="transition-colors duration-500 hover:text-primary group-hover:text-primary"
          >
            {project.title}
          </Link>
        </h3>
        <p className="mt-4 max-w-2xl text-[15px] md:text-base text-muted-foreground leading-relaxed">
          {project.summary}
        </p>

        <ul className="mt-6 flex flex-wrap gap-2" aria-label="Tech stack">
          {project.tech_stack.slice(0, MAX_ROW_TAGS).map((tech) => (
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

        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link
            href={href}
            className="group/details inline-flex items-center gap-2 rounded-full border border-foreground px-4 py-2 text-sm transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
          >
            View details
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover/details:translate-x-0.5" />
          </Link>
          {project.github_url && (
            <CredentialLink href={project.github_url} label="GitHub" ariaLabel={`${project.title} on GitHub`} />
          )}
          {project.demo_url && (
            <CredentialLink href={project.demo_url} label="Live demo" ariaLabel={`Live demo of ${project.title}`} />
          )}
        </div>
      </div>
    </FadeIn>
  );
}
