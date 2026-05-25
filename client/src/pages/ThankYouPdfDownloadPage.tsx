import ThankYouPage from "@/components/ui/ThankYouPage";

export default function ThankYouPdfDownloadPage() {
  return (
    <ThankYouPage
      title="PDF Report Generated!"
      message="Your property report has been generated successfully and should have started downloading automatically. The report includes detailed information about your selected properties."
      submissionType="PDF Download"
      icon="file"
      nextSteps={[
        "Check your Downloads folder for the property report PDF",
        "Review the detailed property information and GRID scores",
        "Our team will follow up with additional insights via email",
        "Contact us if you need clarifications about any property details"
      ]}
      backLink="/properties"
      backLinkText="Back to Properties"
      additionalActions={[
        {
          text: "Book Expert Consultation",
          href: "/second-opinion-services",
          variant: "default"
        },
        {
          text: "Compare Properties",
          href: "/tools/comparison-tool",
          variant: "outline"
        }
      ]}
    />
  );
}