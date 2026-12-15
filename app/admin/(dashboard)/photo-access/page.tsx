import Link from "next/link";
import {
  countPublicGalleryPhotos,
  getPhotoAccessCodesForAdmin,
  getPhotoAccessRequestsForAdmin,
} from "@/lib/queries/photo-access";
import { getSiteUrl } from "@/lib/site-url";
import { CodeList } from "./code-list";
import { MovePhotosBanner } from "./move-photos-banner";
import { RequestList } from "./request-list";

export default async function PhotoAccessAdminPage() {
  const [requests, codes, publicPhotos] = await Promise.all([
    getPhotoAccessRequestsForAdmin(),
    getPhotoAccessCodesForAdmin(),
    countPublicGalleryPhotos(),
  ]);
  const pending = requests.filter((request) => request.status === "pending").length;
  const siteUrl = getSiteUrl();
  // Read once per request on the server, so every row is judged against the same moment.
  const now = Date.now();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl">Photo access</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Who can open your locked photo galleries. Lock a gallery with the &ldquo;Lock photos&rdquo;
          switch on a{" "}
          <Link href="/admin/volunteering" className="underline underline-offset-2">
            volunteering entry
          </Link>{" "}
          or{" "}
          <Link href="/admin/personal-projects" className="underline underline-offset-2">
            personal project
          </Link>
          . Visitors then ask here for a code; you&rsquo;re signed in, so you always see every photo.
        </p>
      </div>

      {publicPhotos > 0 && <MovePhotosBanner count={publicPhotos} />}

      <section className="space-y-3">
        <h2 className="font-display text-xl">
          Requests{pending > 0 && <span className="text-muted-foreground"> · {pending} waiting</span>}
        </h2>
        <RequestList requests={requests} siteUrl={siteUrl} />
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl">Access codes</h2>
        <p className="text-sm text-muted-foreground">
          One per person. Revoking a code locks its holder out at once.
        </p>
        <CodeList codes={codes} siteUrl={siteUrl} now={now} />
      </section>
    </div>
  );
}
