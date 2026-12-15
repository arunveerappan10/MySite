import { ImageResponse } from "next/og";
import { getProfile } from "@/lib/queries/profile";
import { getSettings } from "@/lib/queries/settings";
import { getSiteUrl } from "@/lib/site-url";

/** The theme from app/globals.css, converted from oklch: the image renderer only takes
 * hex/rgb colours. Keep in step if the palette changes. */
const COLORS = {
  background: "#faf8f4",
  foreground: "#1f1915",
  muted: "#635c57",
  primary: "#b05139",
};

const SIZE = { width: 1200, height: 630 };

/** Shortens to at most `max` characters, ending on a whole word. */
function truncate(text: string, max: number) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max / 2 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:.\-–—]+$/, "")}…`;
}

/**
 * Generated link-preview image (1200×630) with the owner's name and the site's
 * description, in the site's colours. Used as the og:image whenever no image is set in
 * /admin → Settings, so shared links never go out without a picture. An uploaded image
 * always wins — see lib/seo.ts.
 */
export async function GET() {
  const [profile, settings] = await Promise.all([getProfile(), getSettings()]);
  const host = new URL(getSiteUrl()).host;
  const eyebrow = profile.hero_eyebrow || "Portfolio";
  const description = truncate(settings.site_description || profile.hero_subheading, 140);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: COLORS.background,
          color: COLORS.foreground,
          borderLeft: `16px solid ${COLORS.primary}`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 56, height: 3, background: COLORS.primary }} />
          <div
            style={{
              fontSize: 24,
              letterSpacing: 6,
              textTransform: "uppercase",
              color: COLORS.muted,
            }}
          >
            {truncate(eyebrow, 48)}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 96, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>
            {profile.full_name}
            <span style={{ color: COLORS.primary }}>.</span>
          </div>
          <div style={{ marginTop: 28, fontSize: 34, lineHeight: 1.35, color: COLORS.muted, maxWidth: 960 }}>
            {description}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            paddingTop: 28,
            borderTop: "2px solid rgba(31, 25, 21, 0.12)",
            fontSize: 26,
          }}
        >
          <div style={{ color: COLORS.primary, fontWeight: 600 }}>{host}</div>
          <div style={{ color: COLORS.muted }}>{truncate(settings.site_title, 48)}</div>
        </div>
      </div>
    ),
    {
      ...SIZE,
      // ImageResponse defaults to a year-long immutable cache, which would freeze an old
      // name or description in every preview. A day at the edge is plenty.
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" },
    },
  );
}
