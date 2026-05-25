import { Button } from "@/components/ui/button";
import { Home, ArrowRight, MapPin } from "lucide-react";
import { Link } from "wouter";
import propertyImage from "@assets/generated_images/Elegant_modern_villa_exterior_5da80952.png";

export default function NotFound() {
  return (
    <>
      <style>
        {`
          body {
            overflow: hidden;
          }
          ::-webkit-scrollbar {
            display: none;
          }
          * {
            scrollbar-width: none;
            -ms-overflow-style: none;
          }
        `}
      </style>
      <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-gray-50 via-blue-50/30 to-purple-50/20 relative overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-[#3350a3]/5 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-400/5 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-blue-400/3 rounded-full blur-3xl animate-pulse delay-500"></div>
      </div>

      <div className="w-full max-w-2xl mx-4 relative z-10">
        <div className="pt-12 pb-12 px-8 text-center">
          {/* Property Image with enhanced styling */}
          <div className="mb-8 relative">
            <div className="relative inline-block">
              <img 
                src={propertyImage} 
                alt="Beautiful property" 
                className="w-64 h-80 object-cover rounded-2xl mx-auto shadow-2xl transform hover:scale-105 transition-transform duration-300"
              />
              {/* Floating elements around the image */}
              <div className="absolute -top-4 -right-4 w-8 h-8 bg-[#3350a3] rounded-full flex items-center justify-center shadow-lg animate-bounce">
                <MapPin className="w-4 h-4 text-white" />
              </div>
              <div className="absolute -bottom-4 -left-4 w-12 h-12 bg-gradient-to-r from-[#3350a3] to-purple-600 rounded-full flex items-center justify-center shadow-lg animate-pulse">
                <Home className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
          
          {/* Enhanced typography */}
          <div className="space-y-6">
            <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-gray-900 via-[#3350a3] to-purple-700 bg-clip-text text-transparent leading-relaxed pb-2">
              Landed wrongly?
            </h1>
            <p className="text-xl md:text-2xl text-gray-700 font-medium">
              We make sure you land at right home.
            </p>
            
          </div>
          
          {/* Enhanced buttons */}
          <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link href="/">
              <Button className="bg-[#3350a3] hover:bg-[#2a4082] text-white px-8 py-3 text-lg rounded-full shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 group">
                <Home className="w-5 h-5 mr-3 group-hover:rotate-12 transition-transform duration-200" />
                Go Back Home
                <ArrowRight className="w-5 h-5 ml-3 group-hover:translate-x-1 transition-transform duration-200" />
              </Button>
            </Link>
          </div>

        </div>
      </div>
    </div>
    </>
  );
}
