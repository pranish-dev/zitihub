import type { Metadata } from "next";
import { GeneralReportSection } from "@/components/reports/report-form";

export const metadata: Metadata = {
  title: "Contact & Reports",
  description: "Contact the ZitiHub team or report a broken download, incorrect guide, or suspicious content.",
};

export default function ContactPage() {
  return (
    <div className="mx-auto shell px-4 py-12">
      <h1 className="text-3xl font-bold tracking-tight">Contact</h1>
      <p className="mt-2 max-w-xl text-muted-foreground">
        ZitiHub is run by volunteers. For content issues, use the report form —
        it goes straight to the moderation queue. For everything else, reach out
        on the community links of each ROM.
      </p>
      <div className="mt-8">
        <GeneralReportSection />
      </div>
    </div>
  );
}
