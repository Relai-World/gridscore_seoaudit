import ThankYouPage from "@/components/ui/ThankYouPage";

export default function ThankYouPropertyWizardPage() {
  return (
    <ThankYouPage
      title="Property Wizard Completed!"
      message="Thank you for using our Property Wizard. We've captured your preferences and our AI-powered system will curate the best property matches for your requirements."
      submissionType="Property Wizard"
      icon="check"
      nextSteps={[
        "Our AI system is analyzing properties based on your preferences",
        "You'll receive personalized property recommendations via email",
        "Get instant access to curated properties with GRID scores",
        "Our property consultant will call you to discuss your options"
      ]}
      backLink="/property-wizard"
      backLinkText="Back to Property Wizard"
      additionalActions={[
        {
          text: "View Recommended Properties",
          href: "/properties",
          variant: "default"
        },
        {
          text: "Try Different Preferences",
          href: "/property-wizard",
          variant: "outline"
        }
      ]}
    />
  );
}