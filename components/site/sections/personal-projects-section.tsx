import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Trophy } from "lucide-react";
import { FadeIn } from "@/components/motion/fade-in";
import { CredentialLink } from "@/components/site/credential-link";
import { SectionHeading } from "@/components/site/section-heading";
import { PROJECT_TYPE_LABELS, personalProjectHref } from "@/lib/constants";
import type { PersonalProjectRow, SectionRow } from "@/lib/types";
import { cn } from "@/lib/utils";

const MAX_ROW_TAGS = 6;

interface PersonalProjectsSectionProps {
  section: SectionRow;
  projects: PersonalProjectRow[];
}

/** Projects & Hackathons as showcase rows: a large screenshot beside the project's story,
 * swapping sides row by row. A project without a cover keeps its text at full width
 * rather than leaving an empty frame. Every row leads to the project's own page. */
export function PersonalProjectsSection({ section, projects }: PersonalProjectsSectionProps) {
  if (projects.length === 0) return null;

  return (
    <section id={section.key} className="py-24 md:py-32 border-b border-[color:var(--hairline)]">
      <SectionHeading eyebrow={section.eyebrow} heading={section.heading} />
      <ol className="space-y-16 md:space-y-24">
        {projects.map((project, i) => (
          <ShowcaseRow key={project.id} project={project} index={i} />
        ))}
      </ol>
    </section>
  );
}

function ShowcaseRow({ project, index }: { project: PersonalProjectRow; index: number }) {
  const href = personalProjectHref(project.slug);
  const extraTags = project.tech_stack.length - MAX_ROW_TAGS;
  const imageOnRight = index % 2 === 1;

  return (
    <FadeIn
      as="li"
      delay={0.05}
      className={cn(
        "group grid grid-cols-1 items-center gap-8",
        project.image_url && "lg:grid-cols-12 lg:gap-14",
      )}
    >
      {project.image_url && (
        <Link
          href={href}
          tabIndex={-1}
          aria-hidden
          className={cn(
            "shine-on-hover relative block aspect-[16/10] overflow-hidden rounded-2xl border border-[color:var(--hairline)] bg-card transition-all duration-500 group-hover:border-primary/50 group-hover:shadow-[0_28px_70px_-36px_var(--primary)] lg:col-span-7",
            imageOnRight && "lg:order-2",
          )}
        >
          <Image
            src={project.image_url}
            alt=""
            fill
            sizes="(min-width: 1024px) 640px, 100vw"
            className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
          />
        </Link>
      )}

      <div className={cn(project.image_url ? "lg:col-span-5" : "max-w-3xl", imageOnRight && "lg:order-1")}>
        <div className="flex flex-wrap items-center gap-3">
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

        <h3 className="mt-5 font-display text-3xl md:text-4xl leading-tight tracking-tight">
          <Link href={href} className="transition-colors duration-500 hover:text-primary group-hover:text-primary">
            {project.title}
          </Link>
        </h3>
        {project.event_name && (
          <p className="mt-2 text-sm text-muted-foreground">{project.event_name}</p>
        )}
        <p className="mt-5 text-[15px] md:text-base text-muted-foreground leading-relaxed">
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
