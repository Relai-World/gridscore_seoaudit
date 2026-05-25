import { useEffect } from "react";
import { Link, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle, Calendar, Phone, MessageCircle } from "lucide-react";
import { Helmet } from "react-helmet";

export default function PaymentSuccessPage() {
  const [location] = useLocation();
  const searchParams = new URLSearchParams(location.split('?')[1] || '');
  const txnid = searchParams.get('txnid');

  useEffect(() => {
    // Optional: Track payment success event
    console.log('Payment successful for transaction:', txnid);
  }, [txnid]);


  return (
    <>
      <Helmet>
        <title>Payment Successful - Webinar Registration | Relai</title>
        <meta name="description" content="Your payment was successful! You're now registered for the Home Buying Webinar + FREE consultation." />
      </Helmet>
      
      <div className="h-screen overflow-hidden bg-gradient-to-br from-green-50 to-green-100 flex items-center justify-center p-4">
        <Card className="max-w-2xl w-full mx-auto">
          <CardHeader className="text-center bg-gradient-to-r from-green-500 to-green-600 text-white">
            <CheckCircle className="h-16 w-16 mx-auto mb-4" />
            <CardTitle className="text-3xl mb-2">Payment Successful! 🎉</CardTitle>
            <p className="text-green-100">
              Welcome to the Home Buying Webinar + FREE Expert Consultation
            </p>
            {txnid && (
              <p className="text-sm text-green-200 mt-2">
                Transaction ID: {txnid}
              </p>
            )}
          </CardHeader>
          
          <CardContent className="p-8 space-y-6">
            <div className="text-center">
              <h3 className="text-xl font-semibold mb-4 text-green-800">
                What You've Unlocked:
              </h3>
              <div className="grid md:grid-cols-2 gap-4 mb-6">
                <div className="bg-green-50 p-4 rounded-lg">
                  <Calendar className="h-8 w-8 text-green-600 mx-auto mb-2" />
                  <h4 className="font-semibold text-green-800">Live Webinar</h4>
                  <p className="text-sm text-green-600">90+ minutes of expert insights</p>
                  <p className="text-sm text-green-600">45+ Data Points Coverage</p>
                </div>
                <div className="bg-blue-50 p-4 rounded-lg">
                  <Phone className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                  <h4 className="font-semibold text-blue-800">FREE Consultation</h4>
                  <p className="text-sm text-blue-600">45-60 minutes one-on-one</p>
                  <p className="text-sm text-blue-600">Personalized property advice</p>
                </div>
              </div>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <h4 className="font-semibold text-yellow-800 mb-2">What's Next?</h4>
              <div className="text-sm text-yellow-700 space-y-2">
                <p>✅ Our team will contact you within 24 hours</p>
                <p>✅ You'll receive webinar joining details once you join the WhatsApp group below</p>
                <p>✅ We'll schedule your FREE consultation session</p>
                <p>✅ Prepare your property-related questions for maximum benefit</p>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="font-semibold text-center">Join Our WhatsApp group & Get Your Webinar details</h4>
              
              <Button
                onClick={() => window.open('https://chat.whatsapp.com/I79zfPtV0VAJWHrlzCO1qx?mode=ems_wa_t', '_blank')}
                className="w-full bg-green-600 hover:bg-green-700 text-white"
                data-testid="whatsapp-group-join"
              >
                <MessageCircle className="mr-2 h-5 w-5" />
                Join WhatsApp Group for Webinar
              </Button>
              
              
              <Link href="/">
                <Button 
                  variant="outline" 
                  className="w-full"
                  data-testid="back-home-button"
                >
                  Back to Home
                </Button>
              </Link>
            </div>
            
            <div className="text-center text-sm text-gray-500">
              <p>Keep this page bookmarked for your reference.</p>
              <p>For any issues, contact us at connect@relai.world</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}