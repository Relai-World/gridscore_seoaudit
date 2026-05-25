import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CheckCircle, ArrowLeft, Home, Phone, MessageCircle } from "lucide-react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";

export default function ThankYouAdvisoryProcessPage() {
  const [showModal, setShowModal] = useState(true);
  const [, setLocation] = useLocation();

  // Auto-show modal when page loads
  useEffect(() => {
    setShowModal(true);
  }, []);

  const handleClose = () => {
    setShowModal(false);
    // Redirect to home page after modal closes
    setTimeout(() => {
      setLocation('/');
    }, 300);
  };

  const handleContinue = () => {
    setShowModal(false);
    // Redirect to home page
    setLocation('/');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50 flex items-center justify-center px-4 py-12">
      <Dialog open={showModal} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-[500px] max-w-[95vw] mx-4">
          <DialogHeader>
            <DialogTitle className="text-center text-2xl font-bold text-gray-900">
              Advisory Process Started Successfully!
            </DialogTitle>
          </DialogHeader>
          
          <div className="text-center py-6">
            {/* Success Animation */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.5 }}
              className="mb-6"
            >
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle className="w-12 h-12 text-green-600" />
              </div>
            </motion.div>

            {/* Thank You Message */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.5 }}
              className="space-y-4"
            >
              <h3 className="text-xl font-semibold text-gray-900 mb-3">
                Thank you for starting your NRI advisory process!
              </h3>
              
              <p className="text-gray-700 mb-4">
                Our specialized NRI property advisor will contact you within 24 hours to guide you through your investment journey.
              </p>

              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200 mb-6">
                <h4 className="font-medium text-blue-900 mb-2">What happens next?</h4>
                <ul className="text-left text-sm text-blue-800 space-y-2">
                  <li className="flex items-start">
                    <CheckCircle className="h-4 w-4 text-blue-600 mr-2 mt-0.5 flex-shrink-0" />
                    <span>Our NRI advisor will call you at your scheduled time</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="h-4 w-4 text-blue-600 mr-2 mt-0.5 flex-shrink-0" />
                    <span>You'll receive WhatsApp confirmation with session details</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="h-4 w-4 text-blue-600 mr-2 mt-0.5 flex-shrink-0" />
                    <span>Get personalized FEMA compliance and investment guidance</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="h-4 w-4 text-blue-600 mr-2 mt-0.5 flex-shrink-0" />
                    <span>Receive curated property recommendations based on your needs</span>
                  </li>
                </ul>
              </div>
            </motion.div>
          </div>

          {/* Action Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.5 }}
            className="flex flex-col sm:flex-row gap-3 pt-4"
          >
            <Button
              onClick={handleContinue}
              className="flex-1 bg-green-600 hover:bg-green-700 text-white"
              data-testid="button-continue-exploring"
            >
              <Home className="mr-2 h-4 w-4" />
              Continue Exploring
            </Button>
            <Button
              variant="outline"
              onClick={() => setLocation('/contact-us')}
              className="flex-1 border-blue-600 text-blue-600 hover:bg-blue-50"
              data-testid="button-contact-support"
            >
              <Phone className="mr-2 h-4 w-4" />
              Contact Support
            </Button>
          </motion.div>
          
          <p className="text-xs text-gray-500 text-center mt-4">
            Need immediate assistance? Chat with us on WhatsApp or call our support team.
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
}