import Container from "@/components/ui/container";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import TeamAvatar from "@/components/shared/TeamAvatar";
import { useEffect, useState } from "react";
import { Linkedin, Mail, Phone, Award, ChevronLeft, ChevronRight } from "lucide-react";
import { Helmet } from "react-helmet";

export default function TeamsPage() {

  const teamMembers = [
    {
      id: 1,
      name: "Raghavendra Maram",
      role: "Founder & CEO",
      department: "Leadership",
      bio: "Visionary leader driving Relai's mission to revolutionize property buying in Hyderabad through innovative technology and customer-first approach.",
      expertise: ["Strategic Leadership", "Real Estate Innovation", "Business Development"],
      email: "raghavendra@relai.world",
      linkedin: "https://www.linkedin.com/in/rmaram/",
      achievements: ["Founded Relai", "Real Estate Technology Pioneer", "Customer Experience Innovator"]
    },
    {
      id: 10,
      name: "Suswaram Sridhar",
      role: "Chief Growth & Strategy Officer",
      department: "Leadership",
      bio: "Suswaram drives Relai's growth and strategic direction, leveraging deep industry expertise to expand market presence and create lasting business value.",
      expertise: ["Growth Strategy", "Business Development", "Strategic Planning"],
      email: "suswaram@relai.world",
      linkedin: "https://www.linkedin.com/in/suswaramsridhar/",
      achievements: ["Strategic Leadership", "Growth Innovation", "Market Expansion"]
    },
    {
      id: 2,
      name: "Harshith Vuppala",
      role: "Head of Operations",
      department: "Operations",
      bio: "Harshith oversees all operational aspects at Relai, ensuring seamless customer experiences and efficient property transactions.",
      expertise: ["Operations Management", "Process Optimization", "Team Leadership"],
      email: "harshithv@relai.world",
      linkedin: "https://www.linkedin.com/in/harshith-vuppala-tickk/",
      achievements: ["Scaled operations efficiently", "Process Excellence", "Operational Innovation"]
    },
    {
      id: 3,
      name: "Navaneeth Monigari",
      role: "Head of Marketing & Tech",
      department: "Marketing & Technology",
      bio: "Navaneeth leads our marketing strategy and technology initiatives, combining technical expertise with market insights to drive growth.",
      expertise: ["Digital Marketing", "Technology Leadership", "Growth Strategy"],
      email: "navaneeth@relai.world",
      linkedin: "https://www.linkedin.com/in/navaneeth-monigari/",
      achievements: ["Marketing & Tech Integration", "Digital Growth Expert", "Technology Innovation"]
    },
    {
      id: 4,
      name: "Rishika Purella",
      role: "Tech Lead",
      department: "Technology",
      bio: "Rishika leads our technical development team, building innovative solutions that make property discovery and buying intelligent and user-friendly.",
      expertise: ["Technical Leadership", "Software Development", "System Architecture"],
      email: "rishika@relai.world",
      linkedin: "https://www.linkedin.com/in/purellarishika/",
      achievements: ["Technical Excellence", "Product Development", "Innovation Leadership"]
    },
    {
      id: 5,
      name: "Ehsan Mohammed",
      role: "AI/ML Engineer",
      department: "Technology",
      bio: "Ehsan specializes in artificial intelligence and machine learning, developing smart solutions that enhance the property discovery experience.",
      expertise: ["AI/ML Development", "Data Science", "Intelligent Systems"],
      email: "ehsan@relai.world",
      linkedin: "https://www.linkedin.com/in/this-is-ehsan",
      achievements: ["AI Innovation", "Machine Learning Expert", "Smart Property Algorithms"]
    },
    {
      id: 6,
      name: "Anulal",
      role: "Motion Graphics and Video Editor",
      department: "Creative",
      bio: "Anulal brings ideas to life through compelling motion graphics and video editing, crafting visual stories that elevate the Relai brand.",
      expertise: ["Motion Graphics", "Video Editing", "Visual Storytelling"],
      email: "virat@relai.world",
      linkedin: "https://www.linkedin.com/in/anulal-p-a50627149/?utm_source=share&utm_campaign=share_via&utm_content=profile&utm_medium=android_app",
      achievements: ["Creative Excellence", "Visual Innovation", "Brand Storytelling"]
    },
    {
      id: 7,
      name: "Vyshnavi",
      role: "Operation Associate",
      department: "Operations",
      bio: "Vyshnavi works closely with our operations team to ensure seamless customer experiences and efficient service delivery.",
      expertise: ["Customer Operations", "Service Excellence", "Quality Assurance"],
      email: "vyshnavi@relai.world",
      linkedin: "#",
      achievements: ["Operational Excellence", "Customer Satisfaction", "Process Efficiency"]
    },
    {
      id: 8,
      name: "Yashwanth",
      role: "Growth Marketing Manager",
      department: "Marketing",
      bio: "Yashwanth leads growth marketing strategies, driving user acquisition and brand expansion across digital channels to accelerate Relai's reach.",
      expertise: ["Growth Marketing", "Digital Strategy", "User Acquisition"],
      email: "ashutosh@relai.world",
      linkedin: "https://www.linkedin.com/in/yashwanth-gorenka-787b5617b/?originalSubdomain=in",
      achievements: ["Growth Leadership", "Brand Expansion", "Marketing Innovation"]
    },
    {
      id: 9,
      name: "Angaleena",
      role: "Customer Engage Executive",
      department: "Customer Success",
      bio: "Angaleena builds meaningful relationships with clients, ensuring every customer has an exceptional experience throughout their property journey with Relai.",
      expertise: ["Customer Engagement", "Relationship Management", "Client Support"],
      email: "angaleena@relai.world",
      linkedin: "https://www.linkedin.com/in/angeleena-j-375a14397?utm_source=share&utm_campaign=share_via&utm_content=profile&utm_medium=android_app",
      achievements: ["Customer Excellence", "Relationship Building", "Client Satisfaction"]
    }
  ];



  const teamPhotos = [
    {
      id: 1,
      image: "/team/team-photo-1.jpg",
      caption: "Our team at the office - Building the future of real estate"
    },
    {
      id: 2,
      image: "/team/team-photo-2.jpg",
      caption: "Team collaboration at our modern office space"
    },
    {
      id: 3,
      image: "/team/team-photo-3.jpg",
      caption: "Team gathering at our modern headquarters"
    },
    {
      id: 4,
      image: "/team/team-photo-4.jpg",
      caption: "Fun team outing - Sports and team bonding"
    }
  ];

  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    teamPhotos.forEach((photo) => {
      const img = new Image();
      img.src = photo.image;
    });
  }, []);

  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      setCurrentPhotoIndex((prev) => (prev + 1) % teamPhotos.length);
    }, 3500);
    return () => clearInterval(timer);
  }, [isPaused]);

  const nextPhoto = () => {
    setIsPaused(true);
    setCurrentPhotoIndex((prev) => (prev + 1) % teamPhotos.length);
  };

  const prevPhoto = () => {
    setIsPaused(true);
    setCurrentPhotoIndex((prev) => (prev - 1 + teamPhotos.length) % teamPhotos.length);
  };



  return (
    <>
      <Helmet>
        <title>Our Team | Meet the Experts Behind Relai</title>
        <meta name="description" content="Meet the passionate team of real estate experts at Relai. Get to know our leadership and specialists who make property buying seamless in Hyderabad." />
        <link rel="canonical" href="https://www.relai.world/teams" />
      </Helmet>
      <div className="pt-24">
      {/* Hero Section */}
      <section className="py-12 md:py-20 bg-gradient-to-br from-[#3350a3]/5 to-[#3350a3]/10">
        <Container>
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-12">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 text-gray-900">
                Meet Our Team
              </h1>
              <p className="text-xl text-gray-600 mb-8 leading-relaxed">
                The passionate experts behind Relai who make property buying seamless, 
                transparent, and successful for every customer.
              </p>
            </div>

            {/* Team Photo Carousel */}
            <div className="relative bg-white rounded-xl shadow-lg overflow-hidden" onMouseEnter={() => setIsPaused(true)} onMouseLeave={() => setIsPaused(false)}>
              <div className="relative h-64 md:h-80 lg:h-96">
                {teamPhotos.map((photo, index) => (
                  <picture
                    key={photo.id}
                    className="w-full h-full absolute inset-0 transition-opacity duration-300"
                    style={{ opacity: index === currentPhotoIndex ? 1 : 0, pointerEvents: index === currentPhotoIndex ? 'auto' : 'none' }}
                  >
                    <source srcSet={photo.image.replace(/\.jpg$/i, '.webp')} type="image/webp" />
                    <img
                      src={photo.image}
                      alt={photo.caption}
                      className="w-full h-full object-cover"
                      style={{ objectFit: photo.image.endsWith('.png') ? 'contain' : 'cover', backgroundColor: photo.image.endsWith('.png') ? '#f8f8f8' : 'transparent' }}
                      fetchPriority={index === 0 ? "high" : "low"}
                      decoding="async"
                      loading={index === 0 ? "eager" : "lazy"}
                    />
                  </picture>
                ))}
                
                {/* Navigation Buttons */}
                <button
                  onClick={prevPhoto}
                  className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-white/80 hover:bg-white rounded-full p-2 shadow-lg transition-all"
                >
                  <ChevronLeft className="h-6 w-6 text-gray-700" />
                </button>
                
                <button
                  onClick={nextPhoto}
                  className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-white/80 hover:bg-white rounded-full p-2 shadow-lg transition-all"
                >
                  <ChevronRight className="h-6 w-6 text-gray-700" />
                </button>

                {/* Photo Indicators */}
                <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2">
                  {teamPhotos.map((_, index) => (
                    <button
                      key={index}
                      onClick={() => setCurrentPhotoIndex(index)}
                      className={`w-3 h-3 rounded-full transition-all ${
                        index === currentPhotoIndex
                          ? 'bg-white' 
                          : 'bg-white/50 hover:bg-white/70'
                      }`}
                    />
                  ))}
                </div>
              </div>
              
              {/* Photo Caption */}
              <div className="p-4 text-center">
                <p className="text-gray-600 font-medium">
                  {teamPhotos[currentPhotoIndex].caption}
                </p>
              </div>
            </div>
          </div>
        </Container>
      </section>



      {/* Team Members */}
      <section className="py-16 bg-gray-50">
        <Container>
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Leadership & Key Team</h2>
            <p className="text-gray-600 text-lg max-w-2xl mx-auto">
              Get to know the people who drive our mission and make Relai the trusted choice for property buyers.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {teamMembers.map((member) => (
              <Card key={member.id} className="hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
                <CardContent className="p-6">
                  <div className="text-center mb-4">
                    <TeamAvatar
                      name={member.name}
                      linkedinUrl={member.linkedin}
                      className={member.name === "Angaleena" ? "w-32 h-32" : "w-24 h-24"}
                      imageClassName={member.name === "Angaleena" ? "w-full h-full object-cover object-top rounded-full" : "w-full h-full object-cover rounded-full"}
                    />
                    <h3 className="text-xl font-bold text-gray-900 mb-1">{member.name}</h3>
                    <p className="text-[#3350a3] font-medium mb-2">{member.role}</p>
                    <Badge variant="secondary" className="mb-4">{member.department}</Badge>
                  </div>
                  
                  <p className="text-gray-600 text-sm mb-4 leading-relaxed">
                    {member.bio}
                  </p>
                  
                  <div className="mb-4">
                    <h4 className="font-semibold text-gray-900 mb-2 text-sm">Expertise:</h4>
                    <div className="flex flex-wrap gap-1">
                      {member.expertise.map((skill, index) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="mb-4">
                    <h4 className="font-semibold text-gray-900 mb-2 text-sm">Key Responsibilities:</h4>
                    <ul className="text-xs text-gray-600 space-y-1">
                      {member.achievements.map((achievement, index) => (
                        <li key={index} className="flex items-start">
                          <Award className="h-3 w-3 text-[#3350a3] mr-2 mt-0.5 flex-shrink-0" />
                          {achievement}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex justify-center space-x-3 pt-4 border-t">
                    <Button
                      variant="ghost" 
                      size="sm"
                      onClick={() => window.open(member.linkedin, '_blank')}
                      className="hover:text-[#3350a3]"
                    >
                      <Linkedin className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </Container>
      </section>

      {/* Join Our Team CTA */}
      <section className="py-16 bg-[#3350a3]">
        <Container>
          <div className="text-center text-white max-w-3xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-bold mb-6">Join Our Growing Team</h2>
            <p className="text-xl mb-8 opacity-90">
              We're always looking for passionate professionals who want to revolutionize 
              the real estate industry and help families find their dream homes.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                size="lg" 
                variant="secondary"
                onClick={() => window.location.href = '/careers'}
                className="bg-white text-[#3350a3] hover:bg-gray-100"
              >
                View Open Positions
              </Button>
              <Button 
                size="lg" 
                variant="secondary"
                onClick={() => window.location.href = 'mailto:hr@relai.world'}
                className="bg-white text-[#3350a3] hover:bg-gray-100"
              >
                Send Your Resume
              </Button>
            </div>
          </div>
        </Container>
      </section>

      {/* Contact Section */}
      <section className="py-16 bg-gray-50">
        <Container>
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-3xl font-bold mb-6">Get in Touch</h2>
            <p className="text-gray-600 mb-8">
              Want to connect with our team? We'd love to hear from you and help 
              with your real estate journey.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                size="lg"
                onClick={() => window.location.href = '/contact'}
                className="bg-[#3350a3] hover:bg-[#284080]"
              >
                <Mail className="h-4 w-4 mr-2" />
                Contact Us
              </Button>
              <Button 
                size="lg" 
                variant="outline"
                onClick={() => window.open('tel:+917331112955', '_blank')}
              >
                <Phone className="h-4 w-4 mr-2" />
                Call Us Now
              </Button>
            </div>
          </div>
        </Container>
      </section>
    </div>
    </>
  );
}

