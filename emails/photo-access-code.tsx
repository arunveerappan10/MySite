import { Button, Heading, Section, Text } from "@react-email/components";
import { EmailFooter } from "./components/email-footer";
import { EmailLayout } from "./components/email-layout";

interface PhotoAccessCodeEmailProps {
  name: string;
  /** Already formatted for reading, e.g. "ABCD-EFGH-JKMN". */
  code: string;
  expiresOn: string;
  pageUrl: string;
  fromName: string;
  siteUrl: string;
}

/** To the visitor: their request was approved, here is the code. */
export function PhotoAccessCodeEmail({ name, code, expiresOn, pageUrl, fromName, siteUrl }: PhotoAccessCodeEmailProps) {
  return (
    <EmailLayout preview={`Your code to view ${fromName}'s photos`}>
      <Heading style={{ fontSize: "20px", margin: "0 0 16px" }}>Hi {name}, here&rsquo;s your code.</Heading>
      <Text style={{ margin: "0 0 16px", fontSize: "15px", color: "#3f3f46" }}>
        Open any &ldquo;View Photos&rdquo; link on my site and enter this code when asked:
      </Text>
      <Section style={{ backgroundColor: "#f4f4f5", borderRadius: "6px", padding: "16px", margin: "0 0 16px" }}>
        <Text
          style={{
            margin: 0,
            fontSize: "22px",
            letterSpacing: "0.12em",
            fontFamily: "Menlo, Consolas, monospace",
            textAlign: "center",
          }}
        >
          {code}
        </Text>
      </Section>
      <Text style={{ margin: "0 0 20px", fontSize: "14px", color: "#52525b" }}>
        It works until {expiresOn}. Please don&rsquo;t share it: it was made for you.
      </Text>
      <Button
        href={pageUrl}
        style={{
          backgroundColor: "#18181b",
          color: "#ffffff",
          borderRadius: "6px",
          padding: "10px 16px",
          fontSize: "14px",
        }}
      >
        Open the photos
      </Button>
      <Text style={{ margin: "20px 0 0", fontSize: "15px", color: "#3f3f46" }}>— {fromName}</Text>
      <EmailFooter siteUrl={siteUrl} source="the photo access form" />
    </EmailLayout>
  );
}

export default PhotoAccessCodeEmail;
