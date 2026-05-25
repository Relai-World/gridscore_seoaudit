import Container from "../ui/container";
import { Instagram, Linkedin, Facebook } from "lucide-react";
import { FOOTER_LINKS } from "@/lib/constants";
// Use the new Relai favicon as logo
const relaiWhiteLogo = "/relai-favicon.ico";
import ScrollToTopLink from "./ScrollToTopLink";
import { Helmet } from "react-helmet";

// X (Twitter) icon
const XIcon = ({ className }: { className?: string }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    className={className} 
    width="24" 
    height="24" 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round"
  >
    <path d="M4 4l11.733 16h4.267l-11.733 -16z"></path>
    <path d="M4 20l6.768 -6.768m2.46 -2.46l6.772 -6.772"></path>
  </svg>
);

export default function Footer() {
  return (
    <footer className="bg-[#2C2C2E] text-white py-6">
      <Helmet>
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "RealEstateAgent",
            "name": "Relai",
            "image": "https://www.relai.world/relai-favicon.ico",
            "@id": "https://www.relai.world/#realestateagent",
            "url": "https://www.relai.world",
            "telephone": "+91 88810 88890",
            "email": "connect@relai.world",
            "priceRange": "$$",
            "address": {
              "@type": "PostalAddress",
              "streetAddress": "Unit 5/2, 5th Floor, G Square Building, beside Raidurgam Police Station, Gachibowli, Rai Durg",
              "addressLocality": "Hyderabad",
              "addressRegion": "Telangana",
              "postalCode": "500032",
              "addressCountry": "IN"
            },
            "geo": {
              "@type": "GeoCoordinates",
              "latitude": 17.424156291496672,
              "longitude": 78.38005686348492
            },
            "areaServed": [
              {
                "@type": "AdministrativeArea",
                "name": "Hyderabad"
              },
              {
                "@type": "AdministrativeArea",
                "name": "Bengaluru"
              }
            ],
            "sameAs": [
              "https://www.facebook.com/profile.php?id=61575099697345",
              "https://x.com/relaiworld",
              "https://www.instagram.com/relai.world/",
              "https://www.linkedin.com/company/relaiworld/",
              "https://maps.app.goo.gl/relaiworld"
            ]
          })}
        </script>
      </Helmet>
      <Container>
        <div className="grid grid-cols-2 md:grid-cols-[160px_repeat(4,auto)] gap-x-10 gap-y-4 items-start">
          <div className="col-span-2 md:col-span-1 flex flex-col gap-3">
            <img
              src={relaiWhiteLogo}
              alt="relai"
              width="40"
              height="40"
              style={{ width: "40px", height: "40px", objectFit: "contain", borderRadius: "8px" }}
            />
            <div>
              <h3 className="font-semibold mb-1.5 text-sm">Connect With Us</h3>
              <div className="flex space-x-3">
                <a href="https://x.com/relaiworld" target="_blank" rel="noopener noreferrer" className="text-gray-300 hover:text-[#3350a3] transition">
                  <XIcon className="h-5 w-5" />
                </a>
                <a href="https://www.instagram.com/relai.world/" target="_blank" rel="noopener noreferrer" className="text-gray-300 hover:text-[#3350a3] transition">
                  <Instagram className="h-5 w-5" />
                </a>
                <a href="https://www.linkedin.com/company/relaiworld/" target="_blank" rel="noopener noreferrer" className="text-gray-300 hover:text-[#3350a3] transition">
                  <Linkedin className="h-5 w-5" />
                </a>
                <a href="https://www.facebook.com/profile.php?id=61575099697345" target="_blank" rel="noopener noreferrer" className="text-gray-300 hover:text-[#3350a3] transition">
                  <Facebook className="h-5 w-5" />
                </a>
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-semibold mb-2 text-sm">Property Services</h3>
            <ul className="space-y-1">
              {FOOTER_LINKS.propertyServices.map((link, index) => (
                <li key={index}>
                  <ScrollToTopLink href={link.href} className="text-gray-300 hover:text-[#3350a3] transition text-sm">
                    {link.label}
                  </ScrollToTopLink>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-2 text-sm">Resources</h3>
            <ul className="space-y-1">
              {FOOTER_LINKS.resources.map((link, index) => (
                <li key={index}>
                  <ScrollToTopLink href={link.href} className="text-gray-300 hover:text-[#3350a3] transition text-sm">
                    {link.label}
                  </ScrollToTopLink>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-2 text-sm">Guides</h3>
            <ul className="space-y-1">
              {FOOTER_LINKS.guides.map((link, index) => (
                <li key={index}>
                  <ScrollToTopLink href={link.href} className="text-gray-300 hover:text-[#3350a3] transition text-sm">
                    {link.label}
                  </ScrollToTopLink>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-2 text-sm">Company</h3>
            <ul className="space-y-1">
              {FOOTER_LINKS.company.map((link, index) => (
                <li key={index}>
                  <ScrollToTopLink href={link.href} className="text-gray-300 hover:text-[#3350a3] transition text-sm">
                    {link.label}
                  </ScrollToTopLink>
                </li>
              ))}
            </ul>
          </div>
        </div>
        
        <div className="mt-6 pt-4 border-t border-gray-700">
          <div className="flex flex-col md:flex-row justify-center items-center gap-4 mb-4">
            <ScrollToTopLink href="/terms" className="text-gray-300 hover:text-[#3350a3] transition text-sm">
              Terms and Conditions
            </ScrollToTopLink>
            <span className="hidden md:inline text-gray-500">|</span>
            <ScrollToTopLink href="/privacy-policy" className="text-gray-300 hover:text-[#3350a3] transition text-sm">
              Privacy Policy
            </ScrollToTopLink>
          </div>
          <p className="text-gray-400 text-sm text-center">
            © {new Date().getFullYear()} Relai.World Private Limited. All rights reserved.
          </p>
        </div>
      </Container>
    </footer>
  );
}
