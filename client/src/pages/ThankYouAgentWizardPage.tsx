import ThankYouPage from "@/components/ui/ThankYouPage";

export default function ThankYouAgentWizardPage() {
  return (
    <ThankYouPage
      title="Agent Search Completed!"
      message="Thank you for using our Agent Wizard. Your search criteria has been processed and property results are now available for your review."
      submissionType="Agent Property Search"
      icon="check"
      nextSteps={[
        "Review the curated properties based on your search criteria",
        "Access detailed property information and GRID scores",
        "Use advanced filters to refine your property selection",
        "Contact our support team for personalized assistance"
      ]}
      backLink="/agent/wizard"
      backLinkText="Back to Agent Wizard"
      additionalActions={[
        {
          text: "View Search Results",
          href: "/agent/results",
          variant: "default"
        },
        {
          text: "Start New Search",
          href: "/agent/wizard",
          variant: "outline"
        }
      ]}
    />
  );
}