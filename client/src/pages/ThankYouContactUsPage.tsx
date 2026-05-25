import ThankYouPage from "@/components/ui/ThankYouPage";

export default function ThankYouContactUsPage() {
  return (
    <ThankYouPage
      title="Message Sent Successfully!"
      message="Thank you for contacting us. We've received your message and our team will get back to you within 24 hours."
      submissionType="Contact Us Form"
      icon="message"
      nextSteps={[
        "Our customer support team will review your message",
        "You'll receive a response within 24 hours",
        "Check your email for our reply including next steps",
        "For urgent matters, feel free to call us directly"
      ]}
      backLink="/contact-us"
      backLinkText="Back to Contact Us"
      additionalActions={[
        {
          text: "Explore Properties",
          href: "/properties",
          variant: "default"
        },
        {
          text: "Chat with AI Assistant",
          href: "/ai-assistant",
          variant: "outline"
        }
      ]}
    />
  );
}