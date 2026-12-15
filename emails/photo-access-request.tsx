import { Button, Heading, Section, Text } from "@react-email/components";
import { EmailFooter } from "./components/email-footer";
import { EmailLayout } from "./components/email-layout";

interface PhotoAccessRequestEmailProps {
  name: string;
  email: string;
  reason: string;
  pagePath: string | null;
  siteUrl: string;
}

const LABEL = { margin: "0 0 4px", color: "#71717a", fontSize: "12px", textTransform: "uppercase" } as const;

/** To the admin: someone asked to see locked photos. */
export function PhotoAccessRequestEmail({ name, email, reason, pagePath, siteUrl }: PhotoAccessRequestEmailProps) {
  return (
    <EmailLayout preview={`${name} asked to see your photos`}>
      <Heading style={{ fontSize: "20px", margin: "0 0 16px" }}>New photo access request</Heading>
      <Section>
        <Text style={LABEL}>From</Text>
        <Text style={{ margin: "0 0 16px", fontSize: "15px" }}>
          {name} &lt;{email}&gt;
        </Text>
        <Text style={LABEL}>Why they&rsquo;re asking</Text>
        <Text style={{ margin: "0 0 16px", fontSize: "15px", whiteSpace: "pre-wrap" }}>{reason}</Text>
        {pagePath && (
          <>
            <Text style={LABEL}>Asked from</Text>
            <Text style={{ margin: "0 0 16px", fontSize: "15px" }}>{pagePath}</Text>
          </>
        )}
      </Section>
      <Button
        href={`${siteUrl}/admin/photo-access`}
        style={{
          backgroundColor: "#18181b",
          color: "#ffffff",
          borderRadius: "6px",
          padding: "10px 16px",
          fontSize: "14px",
        }}
      >
        Review the request
      </Button>
      <EmailFooter siteUrl={siteUrl} source="the photo access form" />
    </EmailLayout>
  );
}

export default PhotoAccessRequestEmail;
