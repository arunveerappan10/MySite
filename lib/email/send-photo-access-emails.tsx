import "server-only";
import { PhotoAccessCodeEmail } from "@/emails/photo-access-code";
import { PhotoAccessRequestEmail } from "@/emails/photo-access-request";
import { logger } from "@/lib/logger";
import { getSiteUrl } from "@/lib/site-url";
import { formatAccessCode } from "@/lib/validations/photo-access";
import { getResendClient } from "./resend";

/** Best effort: the request is already saved, so a failed email only means the admin
 * finds it in /admin/photo-access instead of their inbox. */
export async function sendPhotoAccessRequestEmail(input: {
  name: string;
  email: string;
  reason: string;
  pagePath: string | null;
}) {
  try {
    const siteUrl = getSiteUrl();
    const { data, error } = await getResendClient().emails.send({
      from: process.env.RESEND_FROM_EMAIL!,
      to: process.env.ADMIN_NOTIFICATION_EMAIL!,
      replyTo: input.email,
      subject: `${input.name} asked to see your photos`,
      react: <PhotoAccessRequestEmail {...input} siteUrl={siteUrl} />,
    });
    if (error) throw new Error(error.message);
    logger.info("Sent photo access request email", { id: data.id });
  } catch (error) {
    logger.error("Failed to send photo access request email", {
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

/**
 * Emails a visitor their code. Returns whether it went: Resend's shared sandbox sender
 * only delivers to the account owner's own address, so until a domain is verified this
 * fails for every visitor, and the admin is shown the code to send it themselves.
 */
export async function sendPhotoAccessCodeEmail(input: {
  name: string;
  email: string;
  code: string;
  expiresAt: string;
  pagePath: string | null;
  fromName: string;
}): Promise<boolean> {
  try {
    const siteUrl = getSiteUrl();
    const expiresOn = new Date(input.expiresAt).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    });
    const { data, error } = await getResendClient().emails.send({
      from: process.env.RESEND_FROM_EMAIL!,
      to: input.email,
      subject: `Your code to view ${input.fromName}'s photos`,
      react: (
        <PhotoAccessCodeEmail
          name={input.name}
          code={formatAccessCode(input.code)}
          expiresOn={expiresOn}
          pageUrl={new URL(input.pagePath ?? "/", siteUrl).toString()}
          fromName={input.fromName}
          siteUrl={siteUrl}
        />
      ),
    });
    if (error) throw new Error(error.message);
    logger.info("Sent photo access code email", { id: data.id });
    return true;
  } catch (error) {
    logger.error("Failed to send photo access code email", {
      error: error instanceof Error ? error.message : String(error),
    });
    return false;
  }
}
