
import Container from "@/components/ui/container";
import { motion } from "framer-motion";
import {
  ShieldCheck,
  IndianRupee,
  Handshake,
  Truck,
  Star,
  FileText,
  Gift,
  ClipboardCheck,
  TrendingUp
} from "lucide-react";

// Custom Interior Design Icon
const InteriorDesignIcon = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    {/* House outline */}
    <path d="M3 9.5L12 3l9 6.5V20a1 1 0 01-1 1H4a1 1 0 01-1-1V9.5z" />

    {/* Armchair inside house */}
    <g strokeWidth="1.3">
      {/* Chair seat and back */}
      <rect x="8.5" y="13" width="4" height="3" rx="0.5" />
      <path d="M8.5 13V11.5a1 1 0 011-1h2a1 1 0 011 1V13" />
      {/* Armrests */}
      <path d="M8 13v3M13 13v3" />
      {/* Legs */}
      <path d="M8.5 16v2M12.5 16v2" />
    </g>

    {/* Paintbrush with sparkles */}
    <g transform="translate(14, 5)">
      {/* Brush handle */}
      <path d="M2 2l3-3" strokeWidth="1.2" />
      {/* Brush head */}
      <path d="M2 2l-1.5 1.5a1 1 0 001.5 1.5L4 3.5z" strokeWidth="1.2" fill="none" />
      {/* Sparkles */}
      <path d="M5 0l.4-1.2L6.6-1.6 5.4-2 5-3.2l-.4 1.2-1.2.4 1.2.4L5 0z" fill="currentColor" strokeWidth="0" />
      <path d="M7.5 1.5l.3-.9.9-.3-.9-.3-.3-.9-.3.9-.9.3.9.3.3.9z" fill="currentColor" strokeWidth="0" />
      <path d="M6 3l.2-.6.6-.2-.6-.2-.2-.6-.2.6-.6.2.6.2.2.6z" fill="currentColor" strokeWidth="0" />
    </g>
  </svg>
);




const benefitItems = [
  {
    icon: <ShieldCheck className="h-8 w-8 text-white" />,
    title: "Buyer Protection & Legal",
    description: "End-to-end legal due diligence and compliance checks to safeguard buyer interests throughout the transaction.",
  },
  {
    icon: <Handshake className="h-8 w-8 text-white" />,
    title: "Builder Negotiation Support",
    description: "Relai-led negotiation on pricing, inventory allocation, payment terms, and documentation until registration",
  },
  {
    icon: (
      <div className="relative">
        {/* Glow effect */}
        <div className="absolute inset-0 bg-white/20 blur-xl rounded-full" />

        {/* Main Icon */}
        <FileText className="h-9 w-9 text-white relative z-0" strokeWidth={1.5} />

        {/* Gold Sparkle Accent */}
        <div className="absolute -top-1 -right-1 animate-pulse">
          <Star className="h-3 w-3 text-yellow-300 fill-yellow-400" />
        </div>
      </div>
    ),
    title: "Registration Support",
    subtitle: "Upto 20K",
    description: "End-to-end coordination and documentation support for property registration and closure.",
  },
  {
    icon: <ClipboardCheck className="h-8 w-8 text-white" />,
    title: "Post-Delivery Home Verification Report",
    description: "Partner-led  post-handover inspection and condition report covering construction quality and handover gaps at preferential rates.",
  },
  {
    icon: (
      <div className="relative">
        <div className="absolute inset-0 bg-white/20 blur-xl rounded-full" />
        <IndianRupee className="h-9 w-9 text-white relative z-0" strokeWidth={1.5} />
        <div className="absolute -top-1 -right-1 animate-pulse">
          <Star className="h-3 w-3 text-yellow-300 fill-yellow-400" />
        </div>
      </div>
    ),
    title: "EMI Support Coverage",
    // subtitle: "Upto 1 Lac",
    description: "Structured financial support coverage towards the first EMI upto 1 Lac, administered through Relai.",
  },
  {
    icon: <Truck className="h-8 w-8 text-white" />,
    title: "Relocation Assistance & Home Services Maintenance",
    description: "Partner-led Assisted relocation, moving coordination, and post-move home services support for a defined period at preferential rates.",
  },
  {
    icon: <InteriorDesignIcon className="h-8 w-8 text-white" />,
    title: "Interior Discounts including Smart Home Tech",
    description: "Partner-led interior design benefits and smart home technology enablement at preferential rates.",
  },
  {
    icon: (
      <div className="relative">
        <div className="absolute inset-0 bg-white/20 blur-xl rounded-full" />
        <Gift className="h-9 w-9 text-white relative z-0" strokeWidth={1.5} />
        <div className="absolute -top-1 -right-1 animate-pulse">
          <Star className="h-3 w-3 text-yellow-300 fill-yellow-400" />
        </div>
      </div>
    ),
    title: "Referral Rewards",
    // subtitle: "Upto 1 Lac",
    description: "Relai advisory credit earned through successful referrals upto 1 Lac.",
  },
  {
    icon: <TrendingUp className="h-8 w-8 text-white" />,
    title: "100% Guaranteed Resale Support",
    description: "Dedicated resale advisory and execution support when the buyer decides to exit or upgrade.",
  },
];

export default function BenefitsSection() {
  return (
    <section id="benefits-section" className="py-12 bg-[#f8fafc] relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-0 right-0 w-1/3 h-1/3 bg-[#3350a3]/5 rounded-bl-[100%] z-0" />
      <div className="absolute bottom-0 left-0 w-1/4 h-1/4 bg-[#3350a3]/5 rounded-tr-[100%] z-0" />

      <Container className="relative z-10">
        <div className="flex flex-col items-center justify-center mb-16 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#3350a3]/10 text-[#3350a3] text-sm font-semibold mb-4">
            <Star className="w-4 h-4 fill-current text-blue-100" />
            <span>Relai Privileges</span>
          </div>
          <h2 className="text-4xl md:text-5xl font-bold text-slate-900 mb-6 font-display leading-[1.1]">
            Exclusive Relai <span className="text-[#3350a3]">Benefits Package</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {benefitItems.map((item, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              whileHover={{ y: -5 }}
              className="group relative bg-white rounded-xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col h-full border border-slate-200"
            >
              {/* Top Section - Blue */}
              <div className="bg-gradient-to-br from-[#3350a3] to-[#3350a3] p-8 flex flex-col items-center justify-center text-center h-[200px] relative overflow-hidden">
                {/* Subtle Pattern Overlay */}
                <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white to-transparent" />

                <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center mb-4 border border-white/30 group-hover:scale-110 transition-transform duration-300 relative">
                  {item.icon}
                </div>
                <h3 className="text-xl font-bold text-white relative z-10">
                  {item.title}
                </h3>
                {(item as any).subtitle && (
                  <p className="text-yellow-400 text-sm font-semibold mt-1 relative z-10">
                    {(item as any).subtitle}
                  </p>
                )}
              </div>

              {/* Bottom Section - White */}
              <div className="p-6 bg-white flex-grow flex items-center justify-center text-center">
                <p className="text-slate-600 leading-relaxed text-sm">
                  {item.description}
                </p>
              </div>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.5 }}
          className="mt-12 text-center"
        >
          <p className="text-slate-500 text-sm md:text-base font-medium">
            Benefits applicable only when transaction is routed end-to-end through <span className="text-[#3350a3] font-bold">Relai</span>.
          </p>
        </motion.div>
      </Container>
    </section >
  );
}