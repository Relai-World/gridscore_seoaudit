import { Link, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { XCircle, RefreshCw, Phone, ArrowLeft } from "lucide-react";
import { Helmet } from "react-helmet";

export default function PaymentFailurePage() {
  const [location] = useLocation();
  const searchParams = new URLSearchParams(location.split('?')[1] || '');
  const txnid = searchParams.get('txnid');

  const handleRetryPayment = () => {
    // Redirect back to webinar page to retry payment
    window.location.href = '/webinar';
  };

  const handleWhatsAppSupport = () => {
    const message = encodeURIComponent(
      "Hi! I faced an issue with payment for the Home Buying Webinar. Transaction ID: " + (txnid || 'N/A') + ". Can you help me complete the registration?"
    );
    window.open(`https://wa.me/919740492492?text=${message}`, '_blank');
  };

  return (
    <>
      <Helmet>
        <title>Payment Failed - Webinar Registration | Relai</title>
        <meta name="description" content="Payment failed. Please try again to register for the Home Buying Webinar." />
      </Helmet>
      
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-red-100 flex items-center justify-center p-4">
        <Card className="max-w-2xl w-full mx-auto">
          <CardHeader className="text-center bg-gradient-to-r from-red-500 to-red-600 text-white">
            <XCircle className="h-16 w-16 mx-auto mb-4" />
            <CardTitle className="text-3xl mb-2">Payment Failed</CardTitle>
            <p className="text-red-100">
              We couldn't process your payment for the webinar registration
            </p>
            {txnid && (
              <p className="text-sm text-red-200 mt-2">
                Transaction ID: {txnid}
              </p>
            )}
          </CardHeader>
          
          <CardContent className="p-8 space-y-6">
            <div className="text-center">
              <h3 className="text-xl font-semibold mb-4 text-red-800">
                Don't worry! You can try again.
              </h3>
              <p className="text-gray-600 mb-6">
                Payment failures can happen due to network issues, bank restrictions, or incorrect card details. 
                Your registration is not lost - simply try again.
              </p>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-semibold text-blue-800 mb-2">Common reasons for payment failure:</h4>
              <div className="text-sm text-blue-700 space-y-1">
                <p>• Insufficient balance in your account</p>
                <p>• Network connectivity issues</p>
                <p>• Incorrect card details or OTP</p>
                <p>• Daily transaction limit exceeded</p>
                <p>• Bank server temporarily down</p>
              </div>
            </div>

            <div className="space-y-4">
              <Button
                onClick={handleRetryPayment}
                className="w-full bg-[#3350a3] hover:bg-[#284080] text-white"
                data-testid="retry-payment-button"
              >
                <RefreshCw className="mr-2 h-5 w-5" />
                Try Payment Again
              </Button>
              
              <Button
                onClick={handleWhatsAppSupport}
                variant="outline"
                className="w-full border-green-500 text-green-600 hover:bg-green-50"
                data-testid="whatsapp-support-button"
              >
                <Phone className="mr-2 h-5 w-5" />
                Get Help on WhatsApp
              </Button>
              
              <Link href="/">
                <Button 
                  variant="ghost" 
                  className="w-full"
                  data-testid="back-home-button"
                >
                  <ArrowLeft className="mr-2 h-5 w-5" />
                  Back to Home
                </Button>
              </Link>
            </div>
            
            <div className="text-center">
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <h4 className="font-semibold text-yellow-800 mb-2">Still Interested?</h4>
                <p className="text-sm text-yellow-700 mb-3">
                  The webinar is still available! Don't miss out on:
                </p>
                <div className="text-sm text-yellow-700">
                  <p>✓ 45+ Data Points for Property Analysis</p>
                  <p>✓ Expert Insights on Home Buying Process</p>
                  <p>✓ FREE Personal Consultation Worth ₹999</p>
                  <p>✓ Interactive Q&A Session</p>
                </div>
              </div>
            </div>
            
            <div className="text-center text-sm text-gray-500">
              <p>For technical support, contact us at connect@relai.world</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}