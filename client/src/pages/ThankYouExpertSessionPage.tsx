import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CheckCircle, Home } from "lucide-react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";

export default function ThankYouExpertSessionPage() {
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50 flex items-center justify-center px-4 py-12">
      <Dialog open={showModal} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-[500px] max-w-[95vw] mx-4">
          <DialogHeader>
            <DialogTitle className="text-center text-2xl font-bold text-gray-900">
              Expert Session Booked Successfully!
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
                Thank you for booking your expert consultation session!
              </h3>
              
              <p className="text-gray-700 mb-4">
                Our certified property expert will contact you at your preferred time to discuss your property requirements and provide personalized guidance.
              </p>

              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200 mb-6">
                <h4 className="font-medium text-blue-900 mb-2">What happens next?</h4>
                <ul className="text-left text-sm text-blue-800 space-y-2">
                  <li className="flex items-start">
                    <CheckCircle className="h-4 w-4 text-blue-600 mr-2 mt-0.5 flex-shrink-0" />
                    <span>Our property expert will call you at your scheduled time</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="h-4 w-4 text-blue-600 mr-2 mt-0.5 flex-shrink-0" />
                    <span>You'll receive a WhatsApp confirmation with session details</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="h-4 w-4 text-blue-600 mr-2 mt-0.5 flex-shrink-0" />
                    <span>Prepare any specific questions about properties or locations</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="h-4 w-4 text-blue-600 mr-2 mt-0.5 flex-shrink-0" />
                    <span>Get personalized property recommendations based on your needs</span>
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
            className="flex justify-center pt-4"
          >
            <Button
              onClick={() => setLocation('/properties')}
              className="w-full bg-green-600 hover:bg-green-700 text-white"
              data-testid="button-browse-properties"
            >
              <Home className="mr-2 h-4 w-4" />
              Browse Properties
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