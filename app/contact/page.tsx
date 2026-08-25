import type { Metadata } from "next";
import { GeneralReportSection } from "@/components/reports/report-form";
import { ContactForm } from "@/components/site/contact-form";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Contact & Reports",
  description: "Contact the ZitiHub team or report a broken download, incorrect guide, or suspicious content.",
};

export default function ContactPage() {
  return (
    <div className="mx-auto shell px-4 py-12">
      <h1 className="text-3xl font-bold tracking-tight">Contact & Reports</h1>
      <p className="mt-2 max-w-xl text-muted-foreground">
        Questions, feedback, or partnership requests — send the team a message
        below. To report a broken download, incorrect guide, or suspicious
        content, use the report form instead; it goes straight to the
        moderation queue.
      </p>

      <div className="mt-10 grid items-start gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Card className="p-6">
          <h2 className="mb-4 text-lg font-semibold">Send us a message</h2>
          <ContactForm />
        </Card>

        <div>
          <h2 className="mb-4 text-lg font-semibold">Report content</h2>
          <GeneralReportSection />
        </div>
      </div>
    </div>
  );
}
