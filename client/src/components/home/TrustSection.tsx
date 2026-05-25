import Container from "@/components/ui/container";
import { Home, TrendingUp, Building, ShieldCheck } from "lucide-react";

export default function TrustSection() {
  const testimonials = [
    {
      id: 1,
      name: "Building",
      quote: "Wow, I instantly connected with the perfect owner. Thank you to Relai for introducing me to an ideal match who truly values my potential.",
      icon: <Building className="h-5 w-5 text-[#3350a3]" />,
      accent: "bg-blue-50 text-blue-600",
    },
    {
      id: 2,
      name: "Money",
      quote: "I was sitting in bank for nothing. Because of Relai I am at a better place now.",
      icon: <TrendingUp className="h-5 w-5 text-emerald-600" />,
      accent: "bg-emerald-50 text-emerald-600",
    },
    {
      id: 3,
      name: "Asset",
      quote: "Wow I am Green, rising everyday, Thanks to Relai. My value continues to appreciate steadily, providing financial security and growth opportunities for my investors.",
      icon: <Home className="h-5 w-5 text-purple-600" />,
      accent: "bg-purple-50 text-purple-600",
    },
    {
      id: 4,
      name: "Trust",
      quote: "With Relai, I'm no longer just a concept but a reality. Their transparency and expertise have made me the foundation of every client relationship.",
      icon: <ShieldCheck className="h-5 w-5 text-amber-600" />,
      accent: "bg-amber-50 text-amber-600",
    },
  ];

  return (
    <section className="py-8 md:py-12 bg-[#F8F8F8]">
      <Container>
        <div className="text-center mb-8">
          <span className="inline-block text-xs font-semibold tracking-widest text-[#3350a3] uppercase bg-[#3350a3]/10 px-3 py-1 rounded-full mb-3">What they say</span>
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">If Real Estate Could Speak</h2>
          <p className="text-gray-500 text-sm max-w-xl mx-auto">
            If the core elements of real estate could express themselves, this is what they'd say about Relai.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {testimonials.map((t) => (
            <div
              key={t.id}
              className="bg-white rounded-xl border border-gray-100 p-5 flex flex-col gap-3 hover:shadow-md transition-shadow duration-200"
            >
              <div className="flex items-center gap-2">
                <span className={`inline-flex items-center justify-center rounded-lg p-2 ${t.accent}`}>
                  {t.icon}
                </span>
                <span className="font-semibold text-gray-800 text-sm">{t.name}</span>
              </div>
              <p className="text-gray-600 text-sm leading-relaxed border-l-2 border-gray-200 pl-3">
                "{t.quote}"
              </p>
              <p className="text-xs text-[#3350a3] font-medium">Powered by Relai Experience</p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
