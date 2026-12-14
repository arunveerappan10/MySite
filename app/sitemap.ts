import type { MetadataRoute } from "next";
import { SECTION_PAGES, personalProjectHref } from "@/lib/constants";
import { getPersonalProjects } from "@/lib/queries/personal-projects";
import { getSections } from "@/lib/queries/sections";
import { getSettings } from "@/lib/queries/settings";
import { getSiteUrl } from "@/lib/site-url";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const [settings, sections] = await Promise.all([getSettings(), getSections()]);
  const projectsShown = sections.some((section) => section.key === "personal_projects");
  const projects = projectsShown ? await getPersonalProjects() : [];

  return [
    {
      url: siteUrl,
      lastModified: new Date(settings.updated_at),
      changeFrequency: "monthly",
      priority: 1,
    },
    // Sections with their own page, while they are shown.
    ...sections.flatMap((section) => {
      const path = SECTION_PAGES[section.key];
      return path
        ? [{ url: new URL(path, siteUrl).toString(), lastModified: new Date(section.updated_at), priority: 0.6 }]
        : [];
    }),
    // Each published project's own page, while Projects & Hackathons is shown.
    ...projects.map((project) => ({
      url: new URL(personalProjectHref(project.slug), siteUrl).toString(),
      lastModified: new Date(project.updated_at),
      priority: 0.7,
    })),
  ];
}
