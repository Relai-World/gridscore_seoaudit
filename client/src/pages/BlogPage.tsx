import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Container from "@/components/ui/container";
import { Search, Calendar, ArrowRight, BookOpen } from "lucide-react";
import { Link } from "wouter";
import { Helmet } from "react-helmet";

interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  featuredImage?: string;
  publishedAt: string;
  author: string;
  category: string;
}

export default function BlogPage() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Set SEO metadata for blog page
    document.title = "Relai Real Estate Blog | Trends, Guides & Market Insights";

    const setMetaDescription = (content: string) => {
      const metaDescription = document.querySelector('meta[name="description"]');
      if (metaDescription) {
        metaDescription.setAttribute('content', content);
      } else {
        const meta = document.createElement('meta');
        meta.name = 'description';
        meta.content = content;
        document.getElementsByTagName('head')[0].appendChild(meta);
      }
    };

    setMetaDescription("Stay updated with Relai's real estate blog. Explore Hyderabad market trends, investment tips, NRI guides, and property insights from industry experts.");

    fetchPosts();

    // Cleanup - restore original title and meta description when component unmounts
    return () => {
      document.title = "Relai | The Ultimate Real Estate Buying Experience";
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) {
        metaDesc.setAttribute('content', 'Discover smarter real estate with Relai. Buy RERA verified properties with expert real estate guidance—all in one place');
      }
    };
  }, []);

  const fetchPosts = async () => {
    try {
      const { fetchBlogPosts } = await import('@/lib/supabaseBlog');
      let data = await fetchBlogPosts();
      
      // FALLBACK: If database is empty, show the sample post for preview
      if (!data || data.length === 0) {
        console.log('Using fallback sample post');
        data = [{
          id: '0f72ab34-7323-43c2-bdd8-9407dd5932dd' as any,
          title: "Why Property Portfolio Optimization Is the Secret to Long-Term Wealth in Real Estate",
          slug: "why-property-portfolio-optimization-is-the-secret-to-long-term-wealth-in-real-estate",
          excerpt: "That’s why our real estate investment advisory services in Hyderabad focus on helping you build not just a property collection, but a wealth-building portfolio.",
          featuredImage: null as any,
          publishedAt: "2025-09-24T10:50:52.608Z",
          author: "Relai Team",
          category: "Real Estate"
        }];
      }
      
      console.log('Blog posts data:', data);
      setPosts(data as any);
    } catch (error) {
      console.error('Error fetching blog posts:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredPosts = posts.filter(post => {
    const matchesSearch = post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      post.excerpt.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === "all" || post.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categories = ["all", ...Array.from(new Set(posts.map(post => post.category)))];

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <>
      <Helmet>
        <title>Relai Real Estate Blog | Trends, Guides &amp; Market Insights – Hyderabad</title>
        <meta name="description" content="Stay updated with Relai's expert real estate blog. Explore Hyderabad market trends, RERA verified property tips, NRI investment guides, and expert property insights." />
        <link rel="canonical" href="https://www.relai.world/blog" />
        {/* Schema.org Blog Structured Data */}
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Blog",
            "@id": "https://www.relai.world/blog#blog",
            "url": "https://www.relai.world/blog",
            "name": "Relai Real Estate Blog",
            "description": "Stay updated with Relai's expert real estate blog. Explore Hyderabad market trends, RERA verified property tips, NRI investment guides, and expert property insights.",
            "publisher": {
              "@type": "Organization",
              "name": "Relai",
              "logo": {
                "@type": "ImageObject",
                "url": "https://www.relai.world/relai-favicon.ico"
              }
            }
          })}
        </script>
      </Helmet>
      <div className="pt-24 pb-20">
        <Container>
          {/* Hero Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-12 text-center"
          >
            <div className="mb-8 flex justify-center">
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.6 }}
                className="rounded-full bg-[#3350a3] bg-opacity-10 p-5"
              >
                <BookOpen className="h-12 w-12 text-[#3350a3]" />
              </motion.div>
            </div>

            <h1 className="text-3xl md:text-4xl font-bold mb-4">
              Real Estate Insights & News
            </h1>
            <p className="text-gray-600 max-w-3xl mx-auto mb-8">
              Stay updated with the latest trends, market insights, and expert advice in the real estate industry.
              Discover valuable information to make informed property investment decisions.
            </p>
          </motion.div>

          {/* Search and Filter */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mb-12"
          >
            <div className="flex flex-col md:flex-row gap-4 mb-8">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                <Input
                  type="text"
                  placeholder="Search articles..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="flex gap-2 flex-wrap">
                {categories.map((category) => (
                  <Button
                    key={category}
                    variant={selectedCategory === category ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedCategory(category)}
                    className={selectedCategory === category ? "bg-[#3350a3] hover:bg-[#284080]" : ""}
                  >
                    {category === "all" ? "All" : category}
                  </Button>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Blog Posts Grid */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Card key={i} className="shadow-lg">
                  <div className="animate-pulse">
                    <div className="h-48 bg-gray-300 rounded-t-lg"></div>
                    <CardContent className="p-6">
                      <div className="h-4 bg-gray-300 rounded mb-2"></div>
                      <div className="h-4 bg-gray-300 rounded mb-4 w-3/4"></div>
                      <div className="h-20 bg-gray-300 rounded"></div>
                    </CardContent>
                  </div>
                </Card>
              ))}
            </div>
          ) : filteredPosts.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-12"
            >
              <BookOpen className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-600 mb-2">
                {posts.length === 0 ? "No blog posts yet" : "No posts found"}
              </h3>
              <p className="text-gray-500">
                {posts.length === 0
                  ? "Check back soon for real estate insights and updates."
                  : "Try adjusting your search or filter criteria."
                }
              </p>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
            >
              {filteredPosts.map((post, index) => (
                <motion.div
                  key={post.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                >
                  <Card className="shadow-lg hover:shadow-xl transition-shadow h-full">
                    {post.featuredImage && (
                      <div className="h-48 overflow-hidden rounded-t-lg">
                        <img
                          src={post.featuredImage}
                          alt={post.title}
                          className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                    )}
                    <CardContent className="p-6 flex flex-col h-full">
                      <div className="flex items-center text-sm text-gray-500 mb-3">
                        <Calendar className="h-4 w-4 mr-1" />
                        <span>{formatDate(post.publishedAt)}</span>
                        <span className="mx-2">•</span>
                        <span className="bg-[#3350a3] bg-opacity-10 text-[#3350a3] px-2 py-1 rounded-full text-xs">
                          {post.category}
                        </span>
                      </div>

                      <h3 className="text-xl font-semibold mb-3 line-clamp-2">
                        {post.title}
                      </h3>

                      <p className="text-gray-600 mb-4 flex-grow line-clamp-3">
                        {post.excerpt}
                      </p>

                      <div className="flex items-center justify-between mt-auto">
                        <span className="text-sm text-gray-500">By {post.author}</span>
                        <Link href={`/blog/${post.slug}`}>
                          <Button
                            variant="default"
                            size="sm"
                            className="bg-[#3350a3] hover:bg-[#284080] text-white"
                          >
                            Read More <ArrowRight className="h-4 w-4 ml-1" />
                          </Button>
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </motion.div>
          )}

          {/* Newsletter Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="mt-16"
          >
            <Card className="bg-gradient-to-r from-[#3350a3] to-[#3672ff] text-white">
              <CardContent className="p-8 text-center">
                <h2 className="text-2xl font-bold mb-4">Stay Updated</h2>
                <p className="mb-6 max-w-2xl mx-auto">
                  Get the latest real estate insights, market trends, and expert advice delivered to your inbox.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 max-w-md mx-auto">
                  <Input
                    type="email"
                    placeholder="Enter your email"
                    className="bg-white text-gray-900"
                  />
                  <Button variant="secondary" className="bg-white text-[#3350a3] hover:bg-gray-100">
                    Subscribe
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </Container>
      </div>
    </>
  );
}