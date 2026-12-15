import { Hr, Text } from "@react-email/components";

/** `source` names what sent the email, e.g. "the photo access form". */
export function EmailFooter({ siteUrl, source = "the contact form" }: { siteUrl: string; source?: string }) {
  return (
    <>
      <Hr style={{ borderColor: "#e4e4e7", margin: "24px 0" }} />
      <Text style={{ color: "#71717a", fontSize: "12px", margin: 0 }}>
        Sent from {source} at{" "}
        <a href={siteUrl} style={{ color: "#71717a" }}>
          {siteUrl.replace(/^https?:\/\//, "")}
        </a>
        .
      </Text>
    </>
  );
}
