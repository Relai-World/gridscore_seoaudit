import ThankYouPage from "@/components/ui/ThankYouPage";

export default function ThankYouSecondOpinionPage() {
  return (
    <ThankYouPage
      title="Second Opinion Request Submitted!"
      message="Thank you for requesting a second opinion on your shortlisted properties. Our expert analysts will provide you with comprehensive insights and recommendations."
      submissionType="Second Opinion Request"
      icon="file"
      nextSteps={[
        "Our property analysts will evaluate your shortlisted properties",
        "You'll receive a detailed comparison report within 24-48 hours",
        "Get GRID scores, market analysis, and investment potential for each property",
        "Schedule a consultation call to discuss findings and recommendations"
      ]}
      backLink="/second-opinion-services"
      backLinkText="Back to Second Opinion"
      additionalActions={[
        {
          text: "View More Services",
          href: "/services",
          variant: "default"
        },
        {
          text: "Book Expert Session",
          href: "/second-opinion-services",
          variant: "outline"
        }
      ]}
    />
  );
}