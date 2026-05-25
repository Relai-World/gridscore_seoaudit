import { CheckCircle, ArrowLeft, MessageCircle, Calendar, FileText } from "lucide-react";
import { Button } from "./button";
import { Card } from "./card";
import { motion } from "framer-motion";
import { Link } from "wouter";

interface ThankYouPageProps {
  title: string;
  message: string;
  submissionType: string;
  icon?: "check" | "calendar" | "message" | "file";
  nextSteps?: string[];
  backLink?: string;
  backLinkText?: string;
  additionalActions?: {
    text: string;
    href: string;
    variant?: "default" | "outline";
  }[];
}

const iconComponents = {
  check: CheckCircle,
  calendar: Calendar,
  message: MessageCircle,
  file: FileText,
};

export default function ThankYouPage({
  title,
  message,
  submissionType,
  icon = "check",
  nextSteps = [],
  backLink = "/",
  backLinkText = "Back to Home",
  additionalActions = []
}: ThankYouPageProps) {
  const IconComponent = iconComponents[icon];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50 flex items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="max-w-2xl mx-auto"
      >
        <Card className="p-8 text-center shadow-lg border-0">
          {/* Success Icon */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="mb-6"
          >
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <IconComponent className="w-10 h-10 text-green-600" />
            </div>
          </motion.div>

          {/* Title */}
          <motion.h1
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-3xl font-bold text-gray-900 mb-4"
          >
            {title}
          </motion.h1>

          {/* Message */}
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="text-lg text-gray-600 mb-8 leading-relaxed"
          >
            {message}
          </motion.p>

          {/* Submission Type Badge */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mb-8"
          >
            <span className="inline-block px-4 py-2 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
              {submissionType}
            </span>
          </motion.div>

          {/* Next Steps */}
          {nextSteps.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="mb-8 text-left"
            >
              <h3 className="text-lg font-semibold text-gray-900 mb-4 text-center">
                What's Next?
              </h3>
              <div className="space-y-3">
                {nextSteps.map((step, index) => (
                  <div key={index} className="flex items-start space-x-3">
                    <div className="w-6 h-6 bg-[#3350a3] text-white rounded-full flex items-center justify-center text-sm font-medium flex-shrink-0 mt-0.5">
                      {index + 1}
                    </div>
                    <p className="text-gray-700">{step}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Action Buttons */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
            className="space-y-4"
          >
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {additionalActions.map((action, index) => (
                <Link key={index} href={action.href}>
                  <Button
                    variant={action.variant || "default"}
                    className="w-full sm:w-auto"
                  >
                    {action.text}
                  </Button>
                </Link>
              ))}
              
              <Link href={backLink}>
                <Button variant="outline" className="w-full sm:w-auto">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  {backLinkText}
                </Button>
              </Link>
            </div>
          </motion.div>
        </Card>

        {/* Additional Info */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="mt-8 text-center"
        >
          <p className="text-sm text-gray-500">
            Need help? Contact our support team at{" "}
            <a href="mailto:support@relai.world" className="text-[#3350a3] hover:underline">
              support@relai.world
            </a>{" "}
            or call{" "}
            <a href="tel:+919876543210" className="text-[#3350a3] hover:underline">
              +91 98765 43210
            </a>
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
}