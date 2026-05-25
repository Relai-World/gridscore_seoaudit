import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "wouter";
import { ChevronDown, Menu, Bot, Home, Building2, Building, MapPin, Calculator, MoveHorizontal, Globe, Search, Mail, Scale, Info, UserCheck, Briefcase, Headset } from "lucide-react";
import { useMobile } from "@/hooks/use-mobile";
import { RelaiLogo } from "@/assets/svg/logo";
import Container from "../ui/container";
import { Sheet, SheetTrigger, SheetContent, SheetClose } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { NAVIGATION } from "@/lib/constants";

const CITIES = {
  india: [
    { name: "Hyderabad", available: true },
    { name: "Bangalore", available: false },
    { name: "Pune", available: false },
    { name: "Lucknow", available: false },
  ],
  international: [
    { name: "Dubai", available: false },
    { name: "Riyadh", available: false },
  ]
};

export default function Header() {
  const isMobile = useMobile();
  const [openDropdowns, setOpenDropdowns] = useState<Record<string, boolean>>({});
  const [visible] = useState(true);
  const [selectedCity, setSelectedCity] = useState("Hyderabad");
  const headerRef = useRef<HTMLElement>(null);
  const dropdownRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [location] = useLocation();

  // Function to scroll to the AI chatbot section
  const scrollToAIChatbot = () => {
    // Only run this on homepage
    if (location === '/') {
      const chatbotSection = document.getElementById('property-chatbot-section');
      if (chatbotSection) {
        chatbotSection.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      // If not on homepage, navigate to homepage and then to chatbot section
      window.location.href = '/#property-chatbot-section';
    }
  };

  useEffect(() => {
    // Add click event listener to close dropdowns when clicking outside
    const handleClickOutside = (event: MouseEvent) => {
      for (const key in openDropdowns) {
        if (openDropdowns[key] && dropdownRefs.current[key] && !dropdownRefs.current[key]!.contains(event.target as Node)) {
          closeDropdown(key);
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);

    // Cleanup
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [openDropdowns]);

  const toggleDropdown = (key: string) => {
    setOpenDropdowns(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const closeDropdown = (key: string) => {
    setOpenDropdowns(prev => ({
      ...prev,
      [key]: false
    }));
  };

  return (
    <header
      ref={headerRef}
      className="fixed w-full top-0 z-50 bg-white shadow-sm"
    >
      <Container className="py-4 flex justify-between items-center">
        {/* Logo and City Selector */}
        <div className="flex items-center space-x-4">
          <Link href="/" className="flex flex-col items-start">
            <div style={{ height: '56px', width: '135px' }}>
              <RelaiLogo className="h-14" />
            </div>
          </Link>

          {/* City Dropdown */}
          <div
            className="relative hidden md:block"
            ref={(el) => { dropdownRefs.current['city'] = el; }}
          >
            <button
              className="flex items-center space-x-2 px-3 py-2 rounded-lg border border-gray-200 hover:border-[#3350a3] hover:bg-gray-50 transition"
              onClick={() => toggleDropdown('city')}
              data-testid="dropdown-city-selector"
            >
              <MapPin className="h-4 w-4 text-[#3350a3]" />
              <span className="font-medium text-gray-800">{selectedCity}</span>
              <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${openDropdowns['city'] ? 'rotate-180' : ''}`} />
            </button>
            {openDropdowns['city'] && (
              <div className="absolute left-0 mt-2 w-52 bg-white rounded-lg shadow-lg border border-gray-100 py-2 z-50">
                <div className="px-3 pb-1">
                  <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">India</p>
                </div>
                {CITIES.india.map((city) => (
                  <button
                    key={city.name}
                    className={`w-full px-3 py-1.5 text-left flex items-center justify-between transition-all ${selectedCity === city.name
                        ? 'bg-[#3350a3]/10'
                        : 'hover:bg-gray-50'
                      } ${!city.available ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                    onClick={() => {
                      if (city.available) {
                        setSelectedCity(city.name);
                        closeDropdown('city');
                      }
                    }}
                    disabled={!city.available}
                    data-testid={`city-option-${city.name.toLowerCase()}`}
                  >
                    <span className={`text-sm ${city.available ? 'text-gray-700' : 'text-gray-400'}`}>
                      {city.name}
                    </span>
                    {!city.available && (
                      <span className="text-[9px] font-medium text-[#3350a3] bg-[#3350a3]/10 px-1.5 py-0.5 rounded">
                        Soon
                      </span>
                    )}
                    {city.available && selectedCity === city.name && (
                      <div className="w-1.5 h-1.5 rounded-full bg-[#3350a3]" />
                    )}
                  </button>
                ))}

                <div className="px-3 pt-2 pb-1 border-t border-gray-100 mt-1">
                  <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">International</p>
                </div>
                {CITIES.international.map((city) => (
                  <button
                    key={city.name}
                    className="w-full px-3 py-1.5 text-left flex items-center justify-between cursor-not-allowed hover:bg-gray-50 transition-all"
                    disabled
                    data-testid={`city-option-${city.name.toLowerCase()}`}
                  >
                    <span className="text-sm text-gray-400">{city.name}</span>
                    <span className="text-[9px] font-medium text-[#3350a3] bg-[#3350a3]/10 px-1.5 py-0.5 rounded">
                      Soon
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Desktop Navigation Menu */}
        <nav className="hidden md:flex items-center space-x-6">
          {/* Properties Dropdown */}
          <div
            className="relative"
            ref={(el) => { dropdownRefs.current['properties'] = el; }}
          >
            <button
              className="flex items-center space-x-1 text-gray-800 hover:text-[#3350a3] transition"
              onClick={() => toggleDropdown('properties')}
            >
              <span>{NAVIGATION.properties.title}</span>
              <ChevronDown className="h-4 w-4" />
            </button>
            {openDropdowns['properties'] && (
              <div className="absolute left-0 mt-2 w-52 bg-white rounded-md shadow-lg py-2 z-10">
                {NAVIGATION.properties.items.map((item, index) => (
                  <Link
                    key={index}
                    href={item.href}
                    className="block px-4 py-2 text-sm text-gray-800 hover:bg-gray-100 flex items-center"
                    onClick={() => closeDropdown('properties')}
                  >
                    {index === 0 && <Building className="h-4 w-4 mr-2 text-[#3350a3]" />}
                    {index === 1 && <Home className="h-4 w-4 mr-2 text-[#3350a3]" />}
                    {index === 2 && <Building2 className="h-4 w-4 mr-2 text-[#3350a3]" />}
                    {index === 3 && <Scale className="h-4 w-4 mr-2 text-[#3350a3]" />}
                    {item.label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Services Dropdown */}
          <div
            className="relative"
            ref={(el) => { dropdownRefs.current['services'] = el; }}
          >
            <button
              className="flex items-center space-x-1 text-gray-800 hover:text-[#3350a3] transition"
              onClick={() => toggleDropdown('services')}
            >
              <span>{NAVIGATION.services.title}</span>
              <ChevronDown className="h-4 w-4" />
            </button>
            {openDropdowns['services'] && (
              <div
                className="absolute left-0 mt-2 w-56 bg-white rounded-md shadow-lg py-2 z-10"
              >
                {NAVIGATION.services.items.map((item, index) => (
                  <Link
                    key={index}
                    href={item.href}
                    className="block px-4 py-2 text-sm text-gray-800 hover:bg-gray-100 flex items-center"
                    onClick={() => closeDropdown('services')}
                  >
                    {index === 0 && <Globe className="h-4 w-4 mr-2 text-[#3350a3]" />}
                    {index === 1 && <UserCheck className="h-4 w-4 mr-2 text-[#3350a3]" />}
                    {index === 2 && <Headset className="h-4 w-4 mr-2 text-[#3350a3]" />}
                    {item.label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Tools Dropdown */}
          <div
            className="relative"
            ref={(el) => { dropdownRefs.current['tools'] = el; }}
          >
            <button
              className="flex items-center space-x-1 text-gray-800 hover:text-[#3350a3] transition"
              onClick={() => toggleDropdown('tools')}
            >
              <span>{NAVIGATION.tools.title}</span>
              <ChevronDown className="h-4 w-4" />
            </button>
            {openDropdowns['tools'] && (
              <div
                className="absolute left-0 mt-2 w-64 bg-white rounded-md shadow-lg py-2 z-10"
              >
                {NAVIGATION.tools.items.map((item, index) => (
                  <Link
                    key={index}
                    href={item.href}
                    className="block px-4 py-2 text-sm text-gray-800 hover:bg-gray-100 flex items-center"
                    onClick={() => closeDropdown('tools')}
                  >
                    {index === 0 && <Calculator className="h-4 w-4 mr-2 text-[#3350a3]" />}
                    {index === 1 && <MoveHorizontal className="h-4 w-4 mr-2 text-[#3350a3]" />}
                    {index === 2 && <Scale className="h-4 w-4 mr-2 text-[#3350a3]" />}
                    {item.label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Company Dropdown */}
          <div
            className="relative"
            ref={(el) => { dropdownRefs.current['company'] = el; }}
          >
            <button
              className="flex items-center space-x-1 text-gray-800 hover:text-[#3350a3] transition"
              onClick={() => toggleDropdown('company')}
            >
              <span>Company</span>
              <ChevronDown className="h-4 w-4" />
            </button>
            {openDropdowns['company'] && (
              <div
                className="absolute left-0 mt-2 w-48 bg-white rounded-md shadow-lg py-2 z-10"
              >
                <Link
                  href={NAVIGATION.aboutUs.href}
                  className="block px-4 py-2 text-sm text-gray-800 hover:bg-gray-100 flex items-center"
                  onClick={() => closeDropdown('company')}
                >
                  <Info className="h-4 w-4 mr-2 text-[#3350a3]" />
                  About Us
                </Link>
                <Link
                  href="/teams"
                  className="block px-4 py-2 text-sm text-gray-800 hover:bg-gray-100 flex items-center"
                  onClick={() => closeDropdown('company')}
                >
                  <UserCheck className="h-4 w-4 mr-2 text-[#3350a3]" />
                  Team
                </Link>
                <Link
                  href="/careers"
                  className="block px-4 py-2 text-sm text-gray-800 hover:bg-gray-100 flex items-center"
                  onClick={() => closeDropdown('company')}
                >
                  <Briefcase className="h-4 w-4 mr-2 text-[#3350a3]" />
                  Careers
                </Link>
              </div>
            )}
          </div>

          {/* Contact Us Link */}
          <Link
            href={NAVIGATION.contactUs.href}
            className="flex items-center text-gray-800 hover:text-[#3350a3] transition"
          >
            <Mail className="h-4 w-4 mr-1" />
            <span>{NAVIGATION.contactUs.title}</span>
          </Link>


        </nav>

        <div className="flex items-center space-x-3">
          {/* Rectangular WhatsApp and Web Bot Buttons */}
          <div className="hidden md:flex items-center space-x-2">
            {/* WhatsApp Rectangular Button */}
            <div className="relative">
              <Button
                size="sm"
                onClick={() => window.open('https://wa.me/917331112955?text=Hi! I need help with property recommendations.', '_blank')}
                className="px-3 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-medium shadow-md hover:shadow-lg transition-all duration-200 relative overflow-hidden"
                title="WhatsApp Bot"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4 mr-2"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                </svg>
                AI Relai Genie
              </Button>
              {/* Simplified 2-Star Sparkle Animation for WhatsApp Button */}
              <div className="absolute -top-2 -right-2 pointer-events-none animate-ping" style={{ animationDelay: '0s', animationDuration: '2s' }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="text-yellow-400">
                  <path d="M12 0l2.39 7.61L22 12l-7.61 2.39L12 22l-2.39-7.61L2 12l7.61-2.39L12 0z" />
                </svg>
              </div>
              <div className="absolute -bottom-2 -left-2 pointer-events-none animate-pulse" style={{ animationDelay: '1s', animationDuration: '2.5s' }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="text-yellow-300">
                  <path d="M12 0l2.39 7.61L22 12l-7.61 2.39L12 22l-2.39-7.61L2 12l7.61-2.39L12 0z" />
                </svg>
              </div>
            </div>

            {/* Web Bot Rectangular Button */}
            <div className="relative">
              <Link href="/chat-bot">
                <Button
                  size="sm"
                  className="px-3 py-2 rounded-lg bg-[#3350a3] hover:bg-[#284080] text-white font-medium shadow-md hover:shadow-lg transition-all duration-200 relative overflow-hidden"
                  title="Web Bot"
                >
                  <Bot className="h-4 w-4 mr-2" />
                  AI Chat
                </Button>
              </Link>
              {/* Simplified 2-Star Sparkle Animation for AI Chat Button */}
              <div className="absolute -top-2 -right-2 pointer-events-none animate-ping" style={{ animationDelay: '0.5s', animationDuration: '2s' }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="text-yellow-400">
                  <path d="M12 0l2.39 7.61L22 12l-7.61 2.39L12 22l-2.39-7.61L2 12l7.61-2.39L12 0z" />
                </svg>
              </div>
              <div className="absolute -bottom-2 -left-2 pointer-events-none animate-pulse" style={{ animationDelay: '1.5s', animationDuration: '2.5s' }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="text-yellow-300">
                  <path d="M12 0l2.39 7.61L22 12l-7.61 2.39L12 22l-2.39-7.61L2 12l7.61-2.39L12 0z" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Actions - Buttons + Menu */}
        {isMobile && (
          <div className="flex items-center space-x-2 md:hidden">
            {/* Mobile WhatsApp Button */}
            <div className="relative">
              <Button
                size="icon"
                onClick={() => window.open('https://wa.me/917331112955?text=Hi! I need help with property recommendations.', '_blank')}
                className="w-10 h-10 rounded-full bg-teal-500 hover:bg-teal-600 text-white shadow-md hover:shadow-lg transition-all duration-200"
                title="AI Relai Genie"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                </svg>
              </Button>
              {/* Simplified Mobile Sparkles for WhatsApp */}
              <div className="absolute -top-1 -right-1 pointer-events-none animate-ping" style={{ animationDelay: '0s', animationDuration: '2s' }}>
                <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" className="text-yellow-400">
                  <path d="M12 0l2.39 7.61L22 12l-7.61 2.39L12 22l-2.39-7.61L2 12l7.61-2.39L12 0z" />
                </svg>
              </div>
              <div className="absolute -bottom-1 -left-1 pointer-events-none animate-pulse" style={{ animationDelay: '1s', animationDuration: '2.5s' }}>
                <svg width="8" height="8" viewBox="0 0 24 24" fill="currentColor" className="text-yellow-300">
                  <path d="M12 0l2.39 7.61L22 12l-7.61 2.39L12 22l-2.39-7.61L2 12l7.61-2.39L12 0z" />
                </svg>
              </div>
            </div>

            {/* Mobile Web Bot Button */}
            <div className="relative">
              <Link href="/chat-bot">
                <Button
                  size="icon"
                  className="w-10 h-10 rounded-full bg-[#3350a3] hover:bg-[#284080] text-white shadow-md hover:shadow-lg transition-all duration-200"
                  title="AI Chat"
                >
                  <Bot className="h-5 w-5" />
                </Button>
              </Link>
              {/* Simplified Mobile Sparkles for AI Chat */}
              <div className="absolute -top-1 -right-1 pointer-events-none animate-ping" style={{ animationDelay: '0.5s', animationDuration: '2s' }}>
                <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" className="text-yellow-400">
                  <path d="M12 0l2.39 7.61L22 12l-7.61 2.39L12 22l-2.39-7.61L2 12l7.61-2.39L12 0z" />
                </svg>
              </div>
              <div className="absolute -bottom-1 -left-1 pointer-events-none animate-pulse" style={{ animationDelay: '1.5s', animationDuration: '2.5s' }}>
                <svg width="8" height="8" viewBox="0 0 24 24" fill="currentColor" className="text-yellow-300">
                  <path d="M12 0l2.39 7.61L22 12l-7.61 2.39L12 22l-2.39-7.61L2 12l7.61-2.39L12 0z" />
                </svg>
              </div>
            </div>

            {/* Mobile Menu Button */}
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Menu className="h-6 w-6" />
                  <span className="sr-only">Open menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[300px] sm:w-[400px] overflow-y-auto">
                <nav className="flex flex-col gap-4 mt-8">
                  <h3 className="font-bold text-lg mb-2">Menu</h3>

                  {/* Mobile City Selector */}
                  <div className="space-y-2 pb-4 border-b border-gray-200">
                    <h4 className="font-medium flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-[#3350a3]" />
                        <span>City: {selectedCity}</span>
                      </div>
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          toggleDropdown('mobileCity');
                        }}
                        className="focus:outline-none"
                      >
                        <ChevronDown className={`h-4 w-4 transition-transform ${openDropdowns['mobileCity'] ? 'rotate-180' : ''}`} />
                      </button>
                    </h4>
                    {openDropdowns['mobileCity'] && (
                      <div className="mt-3 space-y-3">
                        <div>
                          <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">India</p>
                          <div className="space-y-1">
                            {CITIES.india.map((city) => (
                              <button
                                key={city.name}
                                className={`w-full py-2 px-3 text-left flex items-center justify-between rounded-lg transition-all ${selectedCity === city.name
                                    ? 'bg-[#3350a3]/10'
                                    : 'hover:bg-gray-50'
                                  } ${!city.available ? 'opacity-70' : ''}`}
                                onClick={() => {
                                  if (city.available) {
                                    setSelectedCity(city.name);
                                    toggleDropdown('mobileCity');
                                  }
                                }}
                                disabled={!city.available}
                              >
                                <span className={`text-sm font-medium ${city.available ? 'text-gray-800' : 'text-gray-400'}`}>
                                  {city.name}
                                </span>
                                <div className="flex items-center gap-2">
                                  {!city.available && (
                                    <Badge className="bg-[#3350a3] text-white text-[10px] px-2 py-0.5">
                                      Coming Soon
                                    </Badge>
                                  )}
                                  {city.available && selectedCity === city.name && (
                                    <div className="w-2 h-2 rounded-full bg-[#3350a3]" />
                                  )}
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                        <div>
                          <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">International</p>
                          <div className="space-y-1">
                            {CITIES.international.map((city) => (
                              <button
                                key={city.name}
                                className="w-full py-2 px-3 text-left flex items-center justify-between rounded-lg opacity-70"
                                disabled
                              >
                                <span className="text-sm font-medium text-gray-400">{city.name}</span>
                                <Badge className="bg-[#3350a3] text-white text-[10px] px-2 py-0.5">
                                  Coming Soon
                                </Badge>
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Mobile Properties */}
                  <div className="space-y-2">
                    <h4 className="font-medium flex items-center justify-between">
                      <span>{NAVIGATION.properties.title}</span>
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          toggleDropdown('mobileProperties');
                        }}
                        className="focus:outline-none"
                      >
                        <ChevronDown className={`h-4 w-4 transition-transform ${openDropdowns['mobileProperties'] ? 'rotate-180' : ''}`} />
                      </button>
                    </h4>
                    {openDropdowns['mobileProperties'] && (
                      <div
                        className="ml-4 space-y-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {NAVIGATION.properties.items.map((item, index) => (
                          <SheetClose asChild key={index}>
                            <Link
                              href={item.href}
                              className="flex items-center py-1 text-sm text-gray-600 hover:text-[#3350a3]"
                            >
                              {index === 0 && <Building className="h-4 w-4 mr-2 text-[#3350a3]" />}
                              {index === 1 && <Home className="h-4 w-4 mr-2 text-[#3350a3]" />}
                              {index === 2 && <Building2 className="h-4 w-4 mr-2 text-[#3350a3]" />}
                              {index === 3 && <Scale className="h-4 w-4 mr-2 text-[#3350a3]" />}
                              {item.label}
                            </Link>
                          </SheetClose>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Mobile Services */}
                  <div className="space-y-2">
                    <h4 className="font-medium flex items-center justify-between">
                      <span>{NAVIGATION.services.title}</span>
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          toggleDropdown('mobileServices');
                        }}
                        className="focus:outline-none"
                      >
                        <ChevronDown className={`h-4 w-4 transition-transform ${openDropdowns['mobileServices'] ? 'rotate-180' : ''}`} />
                      </button>
                    </h4>
                    {openDropdowns['mobileServices'] && (
                      <div
                        className="ml-4 space-y-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {NAVIGATION.services.items.map((item, index) => (
                          <SheetClose asChild key={index}>
                            <Link
                              href={item.href}
                              className="flex items-center py-1 text-sm text-gray-600 hover:text-[#3350a3]"
                            >
                              {index === 0 && <Globe className="h-4 w-4 mr-2 text-[#3350a3]" />}
                              {index === 1 && <UserCheck className="h-4 w-4 mr-2 text-[#3350a3]" />}
                              {index === 2 && <Headset className="h-4 w-4 mr-2 text-[#3350a3]" />}
                              {item.label}
                            </Link>
                          </SheetClose>
                        ))}
                      </div>
                    )}
                  </div>


                  {/* Mobile Tools */}
                  <div className="space-y-2">
                    <h4 className="font-medium flex items-center justify-between">
                      <span>{NAVIGATION.tools.title}</span>
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          toggleDropdown('mobileTools');
                        }}
                        className="focus:outline-none"
                      >
                        <ChevronDown className={`h-4 w-4 transition-transform ${openDropdowns['mobileTools'] ? 'rotate-180' : ''}`} />
                      </button>
                    </h4>
                    {openDropdowns['mobileTools'] && (
                      <div
                        className="ml-4 space-y-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {NAVIGATION.tools.items.map((item, index) => (
                          <SheetClose asChild key={index}>
                            <Link
                              href={item.href}
                              className="flex items-center py-1 text-sm text-gray-600 hover:text-[#3350a3]"
                            >
                              {index === 0 && <Calculator className="h-4 w-4 mr-2 text-[#3350a3]" />}
                              {index === 1 && <MoveHorizontal className="h-4 w-4 mr-2 text-[#3350a3]" />}
                              {index === 2 && <Scale className="h-4 w-4 mr-2 text-[#3350a3]" />}
                              {item.label}
                            </Link>
                          </SheetClose>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Mobile Company Dropdown */}
                  <div
                    className="py-2 cursor-pointer"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toggleDropdown('mobileCompany');
                    }}
                  >
                    <h4 className="font-medium flex items-center justify-between">
                      <span>Company</span>
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          toggleDropdown('mobileCompany');
                        }}
                        className="focus:outline-none"
                      >
                        <ChevronDown className={`h-4 w-4 transition-transform ${openDropdowns['mobileCompany'] ? 'rotate-180' : ''}`} />
                      </button>
                    </h4>
                    {openDropdowns['mobileCompany'] && (
                      <div
                        className="ml-4 space-y-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <SheetClose asChild>
                          <Link
                            href={NAVIGATION.aboutUs.href}
                            className="flex items-center py-1 text-sm text-gray-600 hover:text-[#3350a3]"
                          >
                            <Info className="h-4 w-4 mr-2 text-[#3350a3]" />
                            About Us
                          </Link>
                        </SheetClose>
                        <SheetClose asChild>
                          <Link
                            href="/teams"
                            className="flex items-center py-1 text-sm text-gray-600 hover:text-[#3350a3]"
                          >
                            <UserCheck className="h-4 w-4 mr-2 text-[#3350a3]" />
                            Team
                          </Link>
                        </SheetClose>
                        <SheetClose asChild>
                          <Link
                            href="/careers"
                            className="flex items-center py-1 text-sm text-gray-600 hover:text-[#3350a3]"
                          >
                            <Briefcase className="h-4 w-4 mr-2 text-[#3350a3]" />
                            Careers
                          </Link>
                        </SheetClose>
                      </div>
                    )}
                  </div>

                  {/* Mobile Contact Us */}
                  <SheetClose asChild>
                    <Link
                      href={NAVIGATION.contactUs.href}
                      className="flex items-center text-gray-800 hover:text-[#3350a3] py-2 transition"
                    >
                      <Mail className="h-4 w-4 mr-2" />
                      {NAVIGATION.contactUs.title}
                    </Link>
                  </SheetClose>



                  {/* Mobile Find Your Suitable Property */}
                  <SheetClose asChild>
                    <Link href="/property-wizard">
                      <Button className="w-full mt-4 bg-[#3350a3] hover:bg-[#284080] rounded-full flex items-center justify-center">
                        <Search className="h-4 w-4 mr-2" />
                        Find Your Suitable Property
                      </Button>
                    </Link>
                  </SheetClose>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        )}
      </Container>
    </header>
  );
}
