import Container from "@/components/ui/container";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useEffect, useState } from "react";
import { Helmet } from "react-helmet";
import { 
  MapPin, 
  Clock, 
  Users, 
  Briefcase, 
  TrendingUp, 
  Heart, 
  Award, 
  Coffee,
  Lightbulb,
  Target,
  Mail,
  Send
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function CareersPage() {
  const HR_EMAIL = "hr@relai.world";

  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
  const [pendingMailtoUrl, setPendingMailtoUrl] = useState<string | null>(null);
  const [emailContext, setEmailContext] = useState<string>("Application");
  const [hasCopied, setHasCopied] = useState(false);

  // Set page title and meta description when component mounts
  useEffect(() => {
    document.title = "Careers at Relai | Join Our Real Estate Revolution";
    
    // Set meta description
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute('content', 'Join Relai\'s growing team and help revolutionize real estate in Hyderabad. Explore exciting career opportunities in technology, sales, operations, and more.');
    } else {
      const meta = document.createElement('meta');
      meta.name = 'description';
      meta.content = 'Join Relai\'s growing team and help revolutionize real estate in Hyderabad. Explore exciting career opportunities in technology, sales, operations, and more.';
      document.getElementsByTagName('head')[0].appendChild(meta);
    }
    
    // Restore title when component unmounts
    return () => {
      document.title = "Genuine, Smarter, and End to End Real Estate Services in Hyderabad";
      // Restore original meta description
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) {
        metaDesc.setAttribute('content', 'Discover smarter real estate with Relai. Buy RERA verified properties with expert real estate guidance—all in one place');
      }
    };
  }, []);

  const jobOpenings = [
    {
      id: 1,
      title: "Sales Expert",
      department: "Sales",
      location: "Hyderabad, India",
      type: "Full-time (Office)",
      experience: "3+ years",
      salary: "",
      description: "Conduct Right Home Exploration sessions and help customers find their perfect property. Stay updated on Hyderabad's real estate zones.",
      requirements: [
        "3+ years experience in Real Estate",
        "Excellent communication skills",
        "Stay updated on Hyderabad's real estate zones",
        "Understanding of financial regulations"
      ],
      benefits: ["Performance Bonuses", "Career Growth", "Training Programs", "Health Insurance"]
    },
    {
      id: 2,
      title: "Builder Relations Associate",
      department: "Builder Relations & Commercials (BRC)",
      location: "Hyderabad, India",
      type: "Full-time (Hybrid - Field + Office)",
      experience: "1-4 years",
      salary: "",
      description: "Build and maintain strong, long-term relationships with builders. Handle builder onboarding and data collection.",
      requirements: [
        "1-4 years experience in real estate, CP Management, or Business Development",
        "Builder Onboarding & Data Collection experience",
        "Comfortable with field visits",
        "Strong relationship building skills"
      ],
      benefits: ["Travel Allowance", "Performance Incentives", "Networking Events", "Health Insurance"]
    },
    {
      id: 3,
      title: "Data Associate",
      department: "Data",
      location: "Hyderabad, India",
      type: "Full-time (Office)",
      experience: "1-3 years",
      salary: "",
      description: "Collect data from builders, websites, and government portals (like RERA). Verify, validate, and maintain complete datasets for projects.",
      requirements: [
        "Collect data from builders, websites, government portals (RERA)",
        "Verify and validate all incoming data",
        "Maintain complete and updated datasets for projects",
        "Coordinate with Builder Relations and Advisory teams",
        "Generate reports or dashboards"
      ],
      benefits: ["Learning Opportunities", "Career Growth", "Training Programs", "Health Insurance"]
    },
    {
      id: 4,
      title: "Graphic Designer",
      department: "Design",
      location: "Hyderabad, India",
      type: "Full-time (Office)",
      experience: "3-5 years",
      salary: "",
      description: "Create compelling visual content for our property platform including graphics and video editing for marketing materials.",
      requirements: [
        "3-5 years experience in graphic design and video editing",
        "Proficiency in Adobe Creative Suite",
        "Experience with Canva and video editing tools",
        "Prior experience or strong interest in real estate industry"
      ],
      benefits: ["Creative Freedom", "Design Tools License", "Portfolio Building", "Health Insurance"]
    }
  ];

  const companyPerks = [
    {
      icon: Heart,
      title: "Health & Wellness",
      description: "Comprehensive health insurance for you and your family, plus wellness programs and mental health support."
    },
    {
      icon: Clock,
      title: "Work-Life Balance",
      description: "Flexible working hours, work-from-home options, and unlimited leave policy to maintain healthy balance."
    },
    {
      icon: TrendingUp,
      title: "Growth Opportunities",
      description: "Clear career progression paths, skill development programs, and leadership training opportunities."
    },
    {
      icon: Coffee,
      title: "Great Office Culture",
      description: "Modern office in Hyderabad with free meals, gaming zones, and regular team building activities."
    },
    {
      icon: Lightbulb,
      title: "Innovation Time",
      description: "20% time for personal projects, hackathons, and exploring new ideas that could benefit the company."
    },
    {
      icon: Award,
      title: "Recognition & Rewards",
      description: "Performance bonuses, employee of the month awards, and stock options for outstanding contributors."
    }
  ];

  const departments = [
    { name: "Sales", openings: 1, description: "Sales Expert" },
    { name: "Builder Relations & Commercials", openings: 1, description: "Builder Relations Associate" },
    { name: "Data", openings: 1, description: "Data Associate" },
    { name: "Design", openings: 1, description: "Graphic Designer" }
  ];

  const openEmailDialog = (mailtoUrl: string, contextLabel: string) => {
    setPendingMailtoUrl(mailtoUrl);
    setEmailContext(contextLabel);
    setHasCopied(false);
    setIsEmailDialogOpen(true);
  };

  const handleApply = (jobId: number) => {
    const job = jobOpenings.find(j => j.id === jobId);
    const subject = `Application for ${job?.title} position`;
    const body = `Hi Relai Team,\n\nI'm interested in applying for the ${job?.title} position in the ${job?.department} department.\n\nPlease find my resume attached.\n\nBest regards,\n[Your Name]`;
    const mailtoUrl = `mailto:${HR_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    openEmailDialog(mailtoUrl, job?.title ?? "Application");
  };

  return (
    <>
      <Helmet>
        <title>Careers at Relai | Join Our Real Estate Revolution in Hyderabad</title>
        <meta name="description" content="Join Relai's growing team and help revolutionize real estate in Hyderabad. Explore exciting career opportunities in sales, data, design, and builder relations. Apply now." />
        <link rel="canonical" href="https://www.relai.world/careers" />
      </Helmet>
      <div className="pt-24">
      {/* Hero Section */}
      <section className="py-12 md:py-20 bg-gradient-to-br from-[#3350a3]/5 to-[#3350a3]/10">
        <Container>
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 text-gray-900">
              Be a part of the next big think
            </h1>
            <p className="text-xl text-gray-600 mb-8 leading-relaxed">
              Join our mission to revolutionize property buying in Hyderabad. 
              Work with passionate people, cutting-edge technology, and make a real impact.
            </p>
            <div className="flex flex-wrap justify-center gap-8 mt-10">
              <div className="text-center">
                <div className="text-3xl font-bold text-[#3350a3] mb-2">10+</div>
                <div className="text-sm text-gray-600">Team Members</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-[#3350a3] mb-2">4</div>
                <div className="text-sm text-gray-600">Open Positions</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-[#3350a3] mb-2">100%</div>
                <div className="text-sm text-gray-600">Employee Satisfaction</div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* Departments Overview */}
      {/* <section className="py-16 bg-white">
        <Container>
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Open Departments</h2>
            <p className="text-gray-600 text-lg max-w-2xl mx-auto">
              We're hiring across multiple departments. Find the perfect role that matches your skills and passion.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {departments.map((dept, index) => (
              <Card 
                key={index} 
                className="hover:shadow-lg transition-shadow"
              >
                <CardContent className="p-6 text-center">
                  <div className="w-12 h-12 bg-[#3350a3]/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <Users className="h-6 w-6 text-[#3350a3]" />
                  </div>
                  <h3 className="font-bold text-xl mb-2">{dept.name}</h3>
                  <p className="text-gray-600 mb-3">{dept.description}</p>
                  <Badge variant="secondary" className="bg-[#3350a3]/10 text-[#3350a3]">
                    {dept.openings} open positions
                  </Badge>
                </CardContent>
              </Card>
            ))}
          </div>
          

        </Container>
      </section> */}

      {/* Company Perks */}
      <section className="py-16 bg-white">
        <Container>
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Why Work at Relai?</h2>
            <p className="text-gray-600 text-lg max-w-2xl mx-auto">
              We believe in taking care of our team so they can take care of our customers.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {companyPerks.map((perk, index) => {
              const IconComponent = perk.icon;
              return (
                <div key={index} className="text-center">
                  <div className="w-16 h-16 bg-[#3350a3]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                    <IconComponent className="h-8 w-8 text-[#3350a3]" />
                  </div>
                  <h3 className="text-xl font-bold mb-3">{perk.title}</h3>
                  <p className="text-gray-600 leading-relaxed">{perk.description}</p>
                </div>
              );
            })}
          </div>
        </Container>
      </section>

      {/* Job Openings */}
      <section className="py-16 bg-gray-50">
        <Container>
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Current Openings</h2>
            <p className="text-gray-600 text-lg max-w-2xl mx-auto">
              Explore our current job opportunities and find your next career move.
            </p>
          </div>
          <div className="space-y-6">
            {jobOpenings.map((job) => (
              <Card key={job.id} className="hover:shadow-lg transition-all duration-300">
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className="text-xl font-bold text-gray-900 mb-2">{job.title}</h3>
                          <div className="flex flex-wrap items-center gap-3 text-sm text-gray-600 mb-3">
                            <div className="flex items-center gap-1">
                              <Briefcase className="h-4 w-4" />
                              {job.department}
                            </div>
                            <div className="flex items-center gap-1">
                              <MapPin className="h-4 w-4" />
                              {job.location}
                            </div>
                            <div className="flex items-center gap-1">
                              <Clock className="h-4 w-4" />
                              {job.type}
                            </div>
                            <Badge variant="outline">{job.experience}</Badge>
                            {job.salary && <Badge className="bg-green-100 text-green-800">{job.salary}</Badge>}
                          </div>
                        </div>
                      </div>
                      <p className="text-gray-700 mb-4 leading-relaxed">{job.description}</p>
                      
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
                        <div>
                          <h4 className="font-semibold mb-2">Requirements:</h4>
                          <ul className="text-sm text-gray-600 space-y-1">
                            {job.requirements.map((req, idx) => (
                              <li key={idx} className="flex items-start">
                                <Target className="h-3 w-3 text-[#3350a3] mr-2 mt-1 flex-shrink-0" />
                                {req}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <h4 className="font-semibold mb-2">Benefits:</h4>
                          <div className="flex flex-wrap gap-1">
                            {job.benefits.map((benefit, idx) => (
                              <Badge key={idx} variant="secondary" className="text-xs">
                                {benefit}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-3">
                      <Button 
                        onClick={() => handleApply(job.id)}
                        className="bg-[#3350a3] hover:bg-[#284080]"
                      >
                        <Send className="h-4 w-4 mr-2" />
                        Apply Now
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </Container>
      </section>

      {/* Application Process */}
      <section className="py-16 bg-gray-50">
        <Container>
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Our Hiring Process</h2>
            <p className="text-gray-600 text-lg max-w-2xl mx-auto">
              Simple, transparent, and designed to find the best fit for both you and us.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="w-12 h-12 bg-[#3350a3] text-white rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold">
                1
              </div>
              <h3 className="font-bold mb-2">Apply Online</h3>
              <p className="text-gray-600 text-sm">Submit your application and resume through email or our portal.</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-[#3350a3] text-white rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold">
                2
              </div>
              <h3 className="font-bold mb-2">Phone Screening</h3>
              <p className="text-gray-600 text-sm">Quick 30-minute call to discuss your background and the role.</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-[#3350a3] text-white rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold">
                3
              </div>
              <h3 className="font-bold mb-2">Technical/Skill Assessment</h3>
              <p className="text-gray-600 text-sm">Role-specific assessment to evaluate your skills and approach.</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-[#3350a3] text-white rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold">
                4
              </div>
              <h3 className="font-bold mb-2">Final Interview</h3>
              <p className="text-gray-600 text-sm">Meet the team and discuss how we can grow together.</p>
            </div>
          </div>
        </Container>
      </section>

      {/* Contact CTA */}
      <section className="py-16 bg-[#3350a3]">
        <Container>
          <div className="text-center text-white max-w-3xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-bold mb-6">Ready to Join Us?</h2>
            <p className="text-xl mb-8 opacity-90">
              Don't see the perfect role? We're always looking for talented individuals 
              who share our passion for revolutionizing real estate.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                size="lg" 
                variant="secondary"
                onClick={() => {
                  const subject = "General Application";
                  const mailtoUrl = `mailto:${HR_EMAIL}?subject=${encodeURIComponent(subject)}`;
                  openEmailDialog(mailtoUrl, "General Application");
                }}
                className="bg-white text-[#3350a3] hover:bg-gray-100"
              >
                <Mail className="h-4 w-4 mr-2" />
                Send Your Resume
              </Button>
              <Button 
                size="lg" 
                variant="secondary"
                onClick={() => window.location.href = '/teams'}
                className="bg-white text-[#3350a3] hover:bg-gray-100"
              >
                <Users className="h-4 w-4 mr-2" />
                Meet the Team
              </Button>
            </div>
          </div>
        </Container>
      </section>

      {/* FAQ Section */}
      <section className="py-16 bg-white">
        <Container>
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold mb-4">Frequently Asked Questions</h2>
            </div>
            <div className="space-y-6">
              <Card>
                <CardContent className="p-6">
                  <h3 className="font-bold mb-2">What is the work culture like at Relai?</h3>
                  <p className="text-gray-600">We foster a collaborative, innovative, and inclusive environment where every team member's ideas are valued. We believe in work-life balance and continuous learning.</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <h3 className="font-bold mb-2">Do you offer remote work options?</h3>
                  <p className="text-gray-600">Yes, we offer flexible working arrangements including hybrid options for suitable roles. We believe in results over location.</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <h3 className="font-bold mb-2">What growth opportunities are available?</h3>
                  <p className="text-gray-600">We provide clear career progression paths, mentorship programs, skill development budgets, and opportunities to lead projects and teams.</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6">
                  <h3 className="font-bold mb-2">How long is the hiring process?</h3>
                  <p className="text-gray-600">Our hiring process typically takes 2-3 weeks from application to offer, depending on the role and candidate availability.</p>
                </CardContent>
              </Card>
            </div>
          </div>
        </Container>
      </section>

      {/* Email popup */}
      <Dialog open={isEmailDialogOpen} onOpenChange={setIsEmailDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Share your profile</DialogTitle>
            <DialogDescription>
              Please email your profile to{" "}
              <span className="font-medium text-[#3350a3]">{HR_EMAIL}</span>
              {emailContext ? ` for ${emailContext}.` : "."}
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 text-sm text-muted-foreground">
            You can attach your latest resume and a brief note about your experience.
          </div>
          <DialogFooter className="mt-6">
            <Button
              variant="outline"
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(HR_EMAIL);
                setHasCopied(true);
              }}
            >
              {hasCopied ? "Copied!" : "Copy email"}
            </Button>
            <Button
              type="button"
              onClick={() => {
                if (pendingMailtoUrl) {
                  window.location.href = pendingMailtoUrl;
                }
                setIsEmailDialogOpen(false);
              }}
            >
              Open email app
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </>
  );
}