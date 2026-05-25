import ThankYouPage from "@/components/ui/ThankYouPage";

export default function ThankYouPropertyInquiryPage() {
  return (
    <ThankYouPage
      title="Property Inquiry Submitted!"
      message="Thank you for your property inquiry. Our real estate experts will analyze your requirements and provide you with personalized property recommendations."
      submissionType="Property Inquiry Form"
      icon="check"
      nextSteps={[
        "Our property specialists will review your preferences",
        "You'll receive curated property suggestions within 2-4 hours",
        "We'll arrange property viewings based on your availability",
        "Get detailed GRID scores and market analysis for each property"
      ]}
      backLink="/property-form"
      backLinkText="Back to Property Form"
      additionalActions={[
        {
          text: "Browse All Properties",
          href: "/properties",
          variant: "default"
        },
        {
          text: "Try Property Wizard",
          href: "/property-wizard",
          variant: "outline"
        }
      ]}
    />
  );
}