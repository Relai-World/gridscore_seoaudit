import { Link } from "wouter";
import Container from "@/components/ui/container";
import { Button } from "@/components/ui/button";
import { Search, Play, X } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";

import { motion } from "framer-motion";

export default function HeroSection() {
  const [isVideoOpen, setIsVideoOpen] = useState(false);
  return (
    <section className="pt-20 md:pt-28 pb-8 md:pb-10 overflow-hidden bg-gradient-to-br from-slate-50 via-white to-blue-50/40">
      <Container>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-4 items-center">
          {/* Left Column - Text Content */}
          <div className="col-span-1 md:col-span-6 text-center md:text-left px-4 md:px-0 md:pr-8">
            {/* Certifications Bar */}
            <div className="flex flex-wrap items-center justify-center md:justify-start mb-4 md:mb-6 gap-2 md:gap-3">
              <div className="flex items-center">
                <img
                  src="/rera-logo.png"
                  alt="RERA Certification"
                  className="h-20 md:h-24 w-auto"
                  decoding="async"
                />
              </div>
              <div className="flex items-center">
                <img
                  src="/karnataka-rera-logo.png"
                  alt="Karnataka RERA Certification"
                  className="h-20 md:h-24 w-auto"
                  decoding="async"
                />
              </div>
              <div className="flex items-center">
                <img
                  src="/iso-logo.png"
                  alt="ISO Certification"
                  className="h-20 md:h-24 w-auto"
                  decoding="async"
                />
              </div>
              <div className="flex items-center">
                <a
                  href="https://startupstorymedia.com/relai-building-a-system-led-unbiased-home-buying-infrastructure/?amp=1"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative flex flex-col items-center justify-center h-20 w-20 md:h-24 md:w-24 cursor-pointer transition-all duration-300 hover:scale-105"
                >
                  <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 96 96" fill="none">
                    <circle cx="48" cy="48" r="44" stroke="#FF9933" strokeWidth="2.5" strokeDasharray="46 230" strokeDashoffset="-10" strokeLinecap="round" fill="none"/>
                    <circle cx="48" cy="48" r="44" stroke="#138808" strokeWidth="2.5" strokeDasharray="46 230" strokeDashoffset="-56" strokeLinecap="round" fill="none"/>
                    <circle cx="48" cy="48" r="44" stroke="#e5e7eb" strokeWidth="2.5" strokeDasharray="130 146" strokeDashoffset="-102" strokeLinecap="round" fill="none"/>
                  </svg>
                  <div className="relative flex flex-col items-center justify-center w-[76px] h-[76px] md:w-[90px] md:h-[90px] rounded-full bg-white"
                    style={{ boxShadow: '0 2px 12px rgba(249,115,22,0.12), 0 0 0 1.5px #f9731622' }}>
                    <span className="text-[7px] font-bold tracking-widest text-gray-400 uppercase mb-0.5">Featured in</span>
                    <img
                      src="/startup-story-logo.webp"
                      alt="Startup Story"
                      className="h-8 md:h-10 w-auto object-contain group-hover:scale-105 transition-transform duration-200"
                      decoding="async"
                    />
                  </div>
                </a>
              </div>
              <div className="flex items-center">
                <div className="relative flex flex-col items-center justify-center h-20 w-20 md:h-24 md:w-24">
                  <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 96 96" fill="none">
                    <circle cx="48" cy="48" r="44" stroke="#FF9933" strokeWidth="2.5" strokeDasharray="46 230" strokeDashoffset="-10" strokeLinecap="round" fill="none"/>
                    <circle cx="48" cy="48" r="44" stroke="#138808" strokeWidth="2.5" strokeDasharray="46 230" strokeDashoffset="-56" strokeLinecap="round" fill="none"/>
                    <circle cx="48" cy="48" r="44" stroke="#e5e7eb" strokeWidth="2.5" strokeDasharray="130 146" strokeDashoffset="-102" strokeLinecap="round" fill="none"/>
                  </svg>
                  <div className="relative flex flex-col items-center justify-center w-[76px] h-[76px] md:w-[90px] md:h-[90px] rounded-full bg-white"
                    style={{ boxShadow: '0 2px 12px rgba(249,115,22,0.12), 0 0 0 1.5px #f9731622' }}>
                    <span className="text-[7px] font-bold tracking-widest text-gray-400 uppercase mb-0.5">Featured in</span>
                    <img
                      src="/startup-india-new-logo.png"
                      alt="Startup India"
                      className="h-8 md:h-10 w-auto object-contain"
                      decoding="async"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Hero Heading */}
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-4 md:mb-5 leading-tight tracking-tight text-gray-900">
              Not Just Any<br className="hidden md:block" /> Home.<br className="hidden md:block" />{" "}
              <span className="bg-gradient-to-r from-[#3350a3] to-[#3350a3] bg-clip-text text-transparent">The Right Home.</span>
            </h1>

            <p className="text-base md:text-lg text-gray-500 mb-5 max-w-md mx-auto md:mx-0 leading-relaxed">
              Property buying now simplified through expert guidance and personalized service.
            </p>

            {/* CTA Button - centered on mobile, left-aligned on desktop */}
            <div className="flex justify-center md:justify-start">
              <Link href="/property-wizard">
                <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  <Button className="px-6 py-3 text-base rounded-full group bg-gradient-to-r from-[#3350a3] to-[#3350a3] hover:from-[#3350a3] hover:to-[#3350a3]">
                    <Search className="mr-2 h-5 w-5 group-hover:scale-110 transition-transform" />
                    Find Your Suitable Property
                  </Button>
                </motion.div>
              </Link>
            </div>
          </div>

          {/* Right Column - Video Button */}
          <div className="col-span-1 md:col-span-6 flex justify-center md:justify-end mt-8 md:mt-0">
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="relative w-full max-w-[500px] h-[300px] cursor-pointer group z-0"
              onClick={() => setIsVideoOpen(true)}
            >
              {/* Decorative Background Bloom */}
              {/* Decorative Background Bloom */}
              {/* Decorative Background Bloom */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[180%] h-[180%] -z-10 pointer-events-none flex items-center justify-center opacity-30">
                <img
                  src="/hero-bg-pattern.png"
                  alt=""
                  className="w-full h-full object-contain"
                  loading="lazy"
                  decoding="async"
                />
              </div>

              <div className="relative w-full h-full rounded-2xl overflow-hidden shadow-2xl">
                {/* Background Image */}
                <div
                  className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
                  style={{ backgroundImage: 'url(/right-home-journey-cover.png)' }}
                />

                {/* Overlay */}
                <div className="absolute inset-0 bg-blue-900/10 group-hover:bg-blue-900/5 transition-colors duration-300" />

                {/* Content */}
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                  <motion.div
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                    className="bg-white rounded-full p-4 md:p-5 shadow-lg flex items-center justify-center cursor-pointer"
                  >
                    <Play className="h-8 w-8 text-[#3350a3] fill-[#3350a3] ml-1" />
                  </motion.div>
                </div>
              </div>
            </motion.div>
          </div>

        </div>

        {/* Video Modal */}
        <Dialog open={isVideoOpen} onOpenChange={setIsVideoOpen}>
          <DialogContent className="sm:max-w-[1060px] p-0 bg-black border-none overflow-visible text-white [&>button]:hidden">
            <div className="relative aspect-video w-full">
              <iframe
                className="absolute inset-0 w-full h-full rounded-lg"
                src="https://www.youtube.com/embed/B6ciUM1Zrtc?autoplay=1"
                title="Relai - Right Home Journey"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              ></iframe>

              {/* Custom Close Button */}
              <button
                onClick={() => setIsVideoOpen(false)}
                className="absolute top-4 right-4 bg-white rounded-full p-2 shadow-lg hover:bg-gray-100 transition-colors z-50"
                aria-label="Close video"
              >
                <X className="h-5 w-5 text-gray-900" />
              </button>
            </div>
          </DialogContent>
        </Dialog>
      </Container>
    </section>
  );
}
