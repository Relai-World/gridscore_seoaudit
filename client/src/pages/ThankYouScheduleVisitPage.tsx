import ThankYouPage from "@/components/ui/ThankYouPage";

export default function ThankYouScheduleVisitPage() {
  return (
    <ThankYouPage
      title="Property Visit Scheduled!"
      message="Your property visit has been scheduled successfully. Our team will coordinate with you to ensure a smooth and informative property viewing experience."
      submissionType="Property Visit Scheduling"
      icon="calendar"
      nextSteps={[
        "You'll receive a confirmation call within 2 hours",
        "Our property expert will coordinate the visit timing",
        "Get WhatsApp updates about your scheduled visit",
        "Receive property insights and neighborhood information before the visit"
      ]}
      backLink="/"
      backLinkText="Back to Home"
      additionalActions={[
        {
          text: "View Property Details",
          href: "/properties",
          variant: "default"
        },
        {
          text: "Schedule Another Visit",
          href: "/properties",
          variant: "outline"
        }
      ]}
    />
  );
}