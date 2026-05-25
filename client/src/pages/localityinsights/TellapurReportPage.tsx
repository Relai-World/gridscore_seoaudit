import React from "react";
import { RelaiLogo } from "@/assets/svg/logo";
import { Link } from "wouter";
import { Sparkles, Building2, Leaf } from "lucide-react";

const TellapurReportPage: React.FC = () => {
    const primaryFormUrl = "https://forms.gle/XQK8qnZD7H4XmGAHA";

    return (
        <div className="min-h-screen bg-white font-sans text-slate-900 selection:bg-slate-200">
            {/* Header */}
            <header className="border-b border-slate-100 py-4">
                <div className="container mx-auto px-4 md:px-12 max-w-[1400px] flex justify-start items-center">
                    <Link href="/">
                        <a className="block">
                            <RelaiLogo className="h-10" />
                        </a>
                    </Link>
                </div>
            </header>

            <main>
                {/* Hero Section */}
                <section className="py-12 md:py-20 bg-slate-50">
                    <div className="container mx-auto px-4 md:px-12 max-w-[1400px]">
                        <img
                            src="/assets/images/tena-logo.png"
                            alt="TeNA Logo"
                            className="h-24 md:h-32 w-auto object-contain mb-8"
                        />
                        <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-slate-900 font-display mb-8">
                            Tellapur Neighbourhood Association (TeNA) Community Awards in Association with Relai
                        </h1>
                        <p className="text-xl md:text-2xl text-slate-600 mb-10 leading-relaxed font-light">
                            To encourage best practices, the Tellapur Neighbourhood Association (TeNA) presents <strong>TeNA Community Awards</strong> every year during its Annual Carnival across various categories.
                        </p>
                        <a
                            href={primaryFormUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center px-8 py-4 bg-[#3350a3] text-white font-medium rounded-md hover:bg-[#284080] transition-colors"
                        >
                            Participate Anonymously
                        </a>
                        <p className="mt-4 text-sm text-slate-500 italic max-w-xl">
                            This initiative is resident-driven. No builder, broker, or association has any role in scoring or outcomes.
                        </p>
                    </div>
                </section>

                {/* Purpose Section */}
                <section className="py-12 border-t border-slate-100">
                    <div className="container mx-auto px-4 md:px-12 max-w-[1400px]">
                        <h2 className="text-2xl font-semibold mb-8 text-slate-900">Purpose</h2>
                        <div className="space-y-6 text-lg text-slate-600 leading-relaxed">
                            <p>
                                Tellapur has grown into one of Hyderabad’s most vibrant residential neighbourhoods, shaped by the people who live here every day. With families settling in, communities maturing, and daily life taking form, valuable insights emerge that only residents can share.
                            </p>
                            <p>
                                This initiative brings those lived experiences together—highlighting what works well, what residents value most, and how communities evolve after possession. By capturing real perspectives on infrastructure, community life, and long-term maintenance, we aim to present a grounded, resident-led view of living in Tellapur.
                            </p>
                            <p>
                                This year, TeNA has partnered with <strong>Relai</strong> to gather residents’ feedback on their communities. Based on the survey outcomes, TeNA’s expert team will visit shortlisted communities to assess the ground reality.
                            </p>
                            <p>
                                Our goal is to amplify authentic community voices, turn everyday experiences into shared knowledge, and help residents feel heard—while enabling future homeowners to make confident, well-informed decisions.
                            </p>
                            <p>
                                We request all TeNA residents to actively participate in the survey and regularly share it within your community groups, encouraging fellow residents to share their opinions.
                            </p>
                            <p>
                                <strong>Please note:</strong> The survey window will close on <strong>February 28, 2026</strong>.
                            </p>
                            <p>
                                <strong>Special highlight:</strong> This year, the awards will come with <strong>surprise gifts for the winning communities</strong>.
                            </p>
                        </div>
                    </div>
                </section>

                {/* Who this is for / Who this is not */}
                <section className="py-12 bg-slate-50 border-y border-slate-100">
                    <div className="container mx-auto px-4 md:px-12 max-w-[1400px]">
                        <div className="grid md:grid-cols-2 gap-8">
                            <div>
                                <h3 className="text-xl font-bold mb-6 text-slate-900 uppercase tracking-wider text-sm">Who this is for</h3>
                                <ul className="space-y-4">
                                    {[
                                        "Residents living in gated communities in Tellapur",
                                        "Homeowners who have completed handover and moved in",
                                        "Tenants living in Tellapur for more than 6 months",
                                        "Residents who have lived in the community for at least 6 months"
                                    ].map((item, i) => (
                                        <li key={i} className="flex items-start gap-3">
                                            <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#3350a3] shrink-0" />
                                            <span className="text-slate-600 leading-normal">{item}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            <div>
                                <h3 className="text-xl font-bold mb-6 text-slate-900 uppercase tracking-wider text-sm">Who this is not</h3>
                                <ul className="space-y-4">
                                    {[
                                        "Developers or builder marketing teams",
                                        "Real estate agents or brokers",
                                        "Prospective buyers who haven't lived in the area yet",
                                        "Suppliers or external service providers"
                                    ].map((item, i) => (
                                        <li key={i} className="flex items-start gap-3">
                                            <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-slate-300 shrink-0" />
                                            <span className="text-slate-600 leading-normal">{item}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Award Categories */}
                <section className="py-12 bg-white">
                    <div className="container mx-auto px-4 md:px-12 max-w-[1400px]">
                        <div className="text-center mb-10">
                            <h2 className="text-3xl font-bold text-slate-900 mb-4">Award categories</h2>
                            <p className="text-slate-600 max-w-2xl mx-auto">
                                Recognizing excellence across multiple dimensions of community living in Tellapur.
                            </p>
                        </div>

                        <div className="space-y-6">
                            {/* Lifestyle & Persona-Led Awards */}
                            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100">
                                <div className="flex items-center gap-4 mb-5">
                                    <div className="w-12 h-12 rounded-xl bg-orange-100 flex items-center justify-center text-orange-600">
                                        <Sparkles className="w-6 h-6" />
                                    </div>
                                    <h3 className="text-xl font-bold text-slate-900">Lifestyle & Persona-Led Awards</h3>
                                </div>
                                <div className="grid md:grid-cols-2 gap-6">
                                    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                                        <h4 className="font-bold text-[#3350a3] mb-2">Best Community for Balanced Living</h4>
                                        <p className="text-slate-600 text-sm italic">Healthy mix of privacy, facilities, and social life.</p>
                                    </div>
                                    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                                        <h4 className="font-bold text-[#3350a3] mb-2">Best Community for Children & Young Families</h4>
                                        <p className="text-slate-600 text-sm italic">Play areas, safety, schools proximity, and family engagement.</p>
                                    </div>
                                </div>
                            </div>

                            {/* Facilities & Infrastructure Awards */}
                            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100">
                                <div className="flex items-center gap-4 mb-5">
                                    <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600">
                                        <Building2 className="w-6 h-6" />
                                    </div>
                                    <h3 className="text-xl font-bold text-slate-900">Facilities & Infrastructure Awards</h3>
                                </div>
                                <div className="grid md:grid-cols-3 gap-6">
                                    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                                        <h4 className="font-bold text-[#3350a3] mb-2 text-sm">Best Maintained Community</h4>
                                        <p className="text-slate-600 text-xs italic">Consistent infrastructure upkeep and service quality.</p>
                                    </div>
                                    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                                        <h4 className="font-bold text-[#3350a3] mb-2 text-sm">Best Clubhouse & Amenities</h4>
                                        <p className="text-slate-600 text-xs italic">Quality, availability, and utilisation of shared facilities.</p>
                                    </div>
                                    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                                        <h4 className="font-bold text-[#3350a3] mb-2 text-sm">Best Open Spaces & Landscaping</h4>
                                        <p className="text-slate-600 text-xs italic">Green cover, walkability, and outdoor quality of life.</p>
                                    </div>
                                </div>
                            </div>

                            {/* Sustainability & Future-Readiness Awards */}
                            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100">
                                <div className="flex items-center gap-4 mb-5">
                                    <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center text-green-600">
                                        <Leaf className="w-6 h-6" />
                                    </div>
                                    <h3 className="text-xl font-bold text-slate-900">Sustainability & Future-Readiness Awards</h3>
                                </div>
                                <div className="max-w-md">
                                    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                                        <h4 className="font-bold text-[#3350a3] mb-2">Most Sustainable Community</h4>
                                        <p className="text-slate-600 text-sm italic">Water, waste, energy efficiency, and green initiatives.</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* How it works */}
                <section className="py-10 bg-slate-50 border-y border-slate-100">
                    <div className="container mx-auto px-4 md:px-12 max-w-[1400px]">
                        <div className="text-center mb-8">
                            <h2 className="text-3xl font-bold text-slate-900 mb-4 inline-block relative">
                                How it works
                                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 h-1 w-12 bg-[#3350a3] rounded-full"></div>
                            </h2>
                        </div>
                        {/* How it works grid with cards */}
                        <div className="grid md:grid-cols-4 gap-6">
                            {[
                                { step: "01", title: "Resident Input", desc: "Share your experience via our secure, anonymous form." },
                                { step: "02", title: "Aggregation", desc: "Data is cleaned and grouped by locality and theme." },
                                { step: "03", title: "Report Generation", desc: "A comprehensive Living Reality Report is drafted." },
                                { step: "04", title: "Resident-choice recognition", desc: "Resident choice communities receive recognition shared publicly." }
                            ].map((item, i) => (
                                <div
                                    key={i}
                                    className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col items-start gap-4"
                                >
                                    <div className="w-10 h-10 rounded-full bg-[#3350a3]/5 flex items-center justify-center text-[#3350a3] font-bold font-mono border border-[#3350a3]/10">
                                        {item.step}
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-slate-900 mb-2">{item.title}</h4>
                                        <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="mt-8 text-center">
                            <a
                                href={primaryFormUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center px-10 py-5 bg-[#3350a3] text-white font-medium rounded-md hover:bg-[#284080] transition-colors text-lg"
                            >
                                Participate Anonymously
                            </a>
                            <p className="mt-4 text-sm text-slate-500 italic max-w-xl mx-auto">
                                This initiative is resident-driven. No builder, broker, or association has any role in scoring or outcomes.
                            </p>
                        </div>
                    </div>
                </section>

                {/* What we collect / What we don't */}
                <section className="py-8 bg-slate-50 border-y border-slate-100">
                    <div className="container mx-auto px-4 md:px-12 max-w-[1400px] text-center">
                        <h2 className="text-2xl font-semibold mb-8 text-slate-900">Data Guidelines</h2>
                        <div className="grid md:grid-cols-2 gap-8 text-left bg-white p-6 rounded-lg border border-slate-200">
                            <div>
                                <h3 className="text-lg font-bold mb-6 text-[#3350a3]">What we collect</h3>
                                <ul className="space-y-4">
                                    {[
                                        "Community infrastructure satisfaction",
                                        "Maintenance and upkeep quality",
                                        "Water and electricity reliability",
                                        "Social and community environment",
                                        "Optional voice notes for context"
                                    ].map((item, i) => (
                                        <li key={i} className="flex items-start gap-3">
                                            <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#3350a3] shrink-0" />
                                            <span className="text-slate-700 leading-normal">{item}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            <div>
                                <h3 className="text-lg font-bold mb-6 text-slate-900">What we don't collect</h3>
                                <ul className="space-y-4">
                                    {[
                                        "Full names or personal identities",
                                        "Phone numbers or email addresses",
                                        "Property pricing or purchase details",
                                        "Marketing materials or builder inputs",
                                        "Sales leads for re-marketing"
                                    ].map((item, i) => (
                                        <li key={i} className="flex items-start gap-3">
                                            <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-slate-300 shrink-0" />
                                            <span className="text-slate-700 leading-normal">{item}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Anonymity & Ethics */}
                <section className="py-16 bg-[#3350a3] text-white">
                    <div className="container mx-auto px-4 md:px-12 max-w-[1400px] text-center">
                        <h2 className="text-2xl font-semibold mb-8">Anonymity & Ethics</h2>
                        <div className="space-y-8 text-white/80 text-lg leading-relaxed max-w-2xl mx-auto">
                            <p>
                                Your participation is anonymous by default. We do not track IP addresses, nor do we require sensitive personal identifiers.
                            </p>
                            <p>
                                Every feedback is analyzed in aggregate to identify trends. We follow a fixed, independent methodology that ensures no developer or commercial interest can influence the findings.
                            </p>
                            <div className="pt-4">
                                <div className="h-px w-20 bg-white/20 mx-auto" />
                            </div>
                        </div>
                    </div>
                </section>

                {/* Participation window */}
                <section className="py-12">
                    <div className="container mx-auto px-4 md:px-12 max-w-[1400px] text-center">
                        <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-[#3350a3] mb-4">Participation Window</h3>
                        <p className="text-xl text-slate-700 mb-8">
                            The feedback collection phase for the TeNA Community Awards In Association with Relai is currently open.
                            The participation window is open until February 28, 2026. Once a minimum number of resident responses is met, the community becomes eligible for award nominations.
                        </p>

                        <div className="space-y-6">
                            <a
                                href={primaryFormUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center px-10 py-5 bg-[#3350a3] text-white font-medium rounded-md hover:bg-[#284080] transition-colors text-lg"
                            >
                                Participate Anonymously
                            </a>
                            <p className="mt-4 text-sm text-slate-500 italic">
                                This initiative is resident-driven. No builder, broker, or association has any role in scoring or outcomes.
                            </p>
                            <p className="text-sm text-slate-500 italic">
                                Takes 2–3 minutes. Voice notes optional.
                            </p>
                        </div>


                    </div>
                </section>
            </main>

            <footer className="border-t border-slate-100 py-8 bg-white text-center">
                <div className="container mx-auto px-6 text-slate-400 text-xs">
                    Relai is a residential advisory platform dedicated to objective property insights and resident-first research.
                </div>
            </footer>
        </div>
    );
};

export default TellapurReportPage;
