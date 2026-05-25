import { useState, useEffect } from "react";
import { useRoute } from "wouter";
import { motion } from "framer-motion";
import { ArrowLeft, Calendar, User, Clock, Share2, Instagram, Linkedin, Facebook } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Container from "@/components/ui/container";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { fetchBlogPostBySlug, fetchBlogPosts } from "@/lib/supabaseBlog";
import { Helmet } from "react-helmet";
import Breadcrumbs from "@/components/layout/Breadcrumbs";

// X (Twitter) icon component
const XIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
  </svg>
);

interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  featuredImage?: string;
  publishedAt: string;
  updatedAt?: string;
  author: string;
  category: string;
  
  // SEO Fields
  metaTitle?: string;
  metaDescription?: string;
  focusKeyword?: string;
  seoKeywords?: string[];
  canonicalUrl?: string;
  
  // Open Graph Fields
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  ogType?: string;
  
  // Twitter Card Fields
  twitterTitle?: string;
  twitterDescription?: string;
  twitterImage?: string;
  twitterCard?: string;
  
  // Additional SEO Settings
  metaRobots?: string;
  featuredImageAlt?: string;
  readingTime?: number;
  isIndexed?: boolean;
  isFollowed?: boolean;
}

export default function BlogPostPage() {
  const [, params] = useRoute("/blog/:slug");
  const slug = params?.slug;

  const { data: post, isLoading, error } = useQuery<BlogPost>({
    queryKey: ['supabase-blog-post', slug],
    queryFn: () => fetchBlogPostBySlug(slug!) as Promise<any>,
    enabled: !!slug,
  });

  // Fetch related posts (same category, excluding current post)
  const { data: relatedPosts } = useQuery<BlogPost[]>({
    queryKey: ['supabase-blog-related', post?.category, slug],
    queryFn: async () => {
      const all = await fetchBlogPosts() as any[];
      return all
        .filter((p: any) => p.slug !== slug && p.category === post?.category)
        .slice(0, 3);
    },
    enabled: !!post,
  });

  // SEO Meta Tag Management
  useEffect(() => {
    if (post) {
      // Set document title
      document.title = post.metaTitle || `${post.title} | Relai Blog`;
      
      // Set meta description
      const metaDescription = document.querySelector('meta[name="description"]');
      const description = post.metaDescription || post.excerpt;
      if (metaDescription) {
        metaDescription.setAttribute('content', description);
      } else {
        const meta = document.createElement('meta');
        meta.name = 'description';
        meta.content = description;
        document.getElementsByTagName('head')[0].appendChild(meta);
      }
      
      // Set meta robots
      const metaRobots = document.querySelector('meta[name="robots"]');
      const robots = post.metaRobots || 'index, follow';
      if (metaRobots) {
        metaRobots.setAttribute('content', robots);
      } else {
        const meta = document.createElement('meta');
        meta.name = 'robots';
        meta.content = robots;
        document.getElementsByTagName('head')[0].appendChild(meta);
      }
      
      // Set canonical URL
      const canonical = document.querySelector('link[rel="canonical"]');
      const canonicalUrl = post.canonicalUrl || `https://www.relai.world/blog/${post.slug}`;
      if (canonical) {
        canonical.setAttribute('href', canonicalUrl);
      } else {
        const link = document.createElement('link');
        link.rel = 'canonical';
        link.href = canonicalUrl;
        document.getElementsByTagName('head')[0].appendChild(link);
      }
      
      // Open Graph tags
      const setOrUpdateOGTag = (property: string, content: string) => {
        let ogTag = document.querySelector(`meta[property="${property}"]`);
        if (ogTag) {
          ogTag.setAttribute('content', content);
        } else {
          const meta = document.createElement('meta');
          meta.setAttribute('property', property);
          meta.content = content;
          document.getElementsByTagName('head')[0].appendChild(meta);
        }
      };
      
      setOrUpdateOGTag('og:title', post.ogTitle || post.title);
      setOrUpdateOGTag('og:description', post.ogDescription || post.excerpt);
      setOrUpdateOGTag('og:image', post.ogImage || post.featuredImage || '');
      setOrUpdateOGTag('og:type', post.ogType || 'article');
      setOrUpdateOGTag('og:url', `https://www.relai.world/blog/${post.slug}`);
      setOrUpdateOGTag('og:site_name', 'Relai');
      
      // Twitter Card tags
      const setOrUpdateTwitterTag = (name: string, content: string) => {
        let twitterTag = document.querySelector(`meta[name="${name}"]`);
        if (twitterTag) {
          twitterTag.setAttribute('content', content);
        } else {
          const meta = document.createElement('meta');
          meta.name = name;
          meta.content = content;
          document.getElementsByTagName('head')[0].appendChild(meta);
        }
      };
      
      setOrUpdateTwitterTag('twitter:card', post.twitterCard || 'summary_large_image');
      setOrUpdateTwitterTag('twitter:title', post.twitterTitle || post.title);
      setOrUpdateTwitterTag('twitter:description', post.twitterDescription || post.excerpt);
      setOrUpdateTwitterTag('twitter:image', post.twitterImage || post.featuredImage || '');
      setOrUpdateTwitterTag('twitter:site', '@relaiworld');
      
      // SEO Keywords
      if (post.seoKeywords && post.seoKeywords.length > 0) {
        const keywordsTag = document.querySelector('meta[name="keywords"]');
        const keywords = post.seoKeywords.join(', ');
        if (keywordsTag) {
          keywordsTag.setAttribute('content', keywords);
        } else {
          const meta = document.createElement('meta');
          meta.name = 'keywords';
          meta.content = keywords;
          document.getElementsByTagName('head')[0].appendChild(meta);
        }
      }
    }
    
    // Cleanup function to restore original meta tags
    return () => {
      document.title = "Genuine, Smarter, and End to End Real Estate Services in Hyderabad";
      
      const metaDescription = document.querySelector('meta[name="description"]');
      if (metaDescription) {
        metaDescription.setAttribute('content', 'Discover smarter real estate with Relai. Buy RERA verified properties with expert real estate guidance—all in one place');
      }
      
      const metaRobots = document.querySelector('meta[name="robots"]');
      if (metaRobots) {
        metaRobots.setAttribute('content', 'index, follow');
      }
    };
  }, [post]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const estimateReadingTime = (content: string) => {
    const wordsPerMinute = 200;
    const words = content.split(' ').length;
    return Math.ceil(words / wordsPerMinute);
  };
  
  const getReadingTime = () => {
    return post?.readingTime || estimateReadingTime(post?.content || '');
  };

  const handleShare = async () => {
    if (navigator.share && post) {
      try {
        await navigator.share({
          title: post.title,
          text: post.excerpt,
          url: window.location.href,
        });
      } catch (error) {
        // Fallback to copying URL
        navigator.clipboard.writeText(window.location.href);
      }
    } else {
      // Fallback to copying URL
      navigator.clipboard.writeText(window.location.href);
    }
  };

  if (isLoading) {
    return (
      <div className="pt-24 pb-20">
        <Container>
          <div className="max-w-4xl mx-auto">
            <div className="animate-pulse">
              <div className="h-8 bg-gray-300 rounded mb-4 w-1/4"></div>
              <div className="h-12 bg-gray-300 rounded mb-6"></div>
              <div className="h-64 bg-gray-300 rounded mb-6"></div>
              <div className="space-y-4">
                <div className="h-4 bg-gray-300 rounded"></div>
                <div className="h-4 bg-gray-300 rounded w-5/6"></div>
                <div className="h-4 bg-gray-300 rounded w-4/6"></div>
              </div>
            </div>
          </div>
        </Container>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="pt-24 pb-20">
        <Container>
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-2xl font-bold mb-4">Post Not Found</h1>
            <p className="text-gray-600 mb-6">The blog post you're looking for doesn't exist.</p>
            <Link href="/blog">
              <Button>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Blog
              </Button>
            </Link>
          </div>
        </Container>
      </div>
    );
  }

  return (
    <div className="pt-24 pb-20">
      <Helmet>
        <title>{post.metaTitle || `${post.title} | Relai Blog`}</title>
        <meta name="description" content={post.metaDescription || post.excerpt} />
        <link rel="canonical" href={post.canonicalUrl || `https://www.relai.world/blog/${post.slug}`} />
        
        {/* Article Schema */}
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            "headline": post.title,
            "description": post.excerpt,
            "image": post.featuredImage,
            "author": {
              "@type": "Person",
              "name": post.author || "Relai Team",
              "url": `https://www.relai.world/blog/author/${(post.author || 'Relai Team').toLowerCase().replace(/\s+/g, '-')}`
            },
            "publisher": {
              "@type": "Organization",
              "name": "Relai",
              "logo": {
                "@type": "ImageObject",
                "url": "https://www.relai.world/relai-logo-new.png"
              }
            },
            "datePublished": post.publishedAt ? new Date(post.publishedAt).toISOString() : new Date().toISOString(),
            "dateModified": post.updatedAt ? new Date(post.updatedAt).toISOString() : (post.publishedAt ? new Date(post.publishedAt).toISOString() : new Date().toISOString())
          })}
        </script>

        {/* Breadcrumb Schema */}
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            "itemListElement": [
              {
                "@type": "ListItem",
                "position": 1,
                "name": "Home",
                "item": "https://www.relai.world/"
              },
              {
                "@type": "ListItem",
                "position": 2,
                "name": "Blog",
                "item": "https://www.relai.world/blog"
              },
              {
                "@type": "ListItem",
                "position": 3,
                "name": post.title,
                "item": `https://www.relai.world/blog/${post.slug}`
              }
            ]
          })}
        </script>
      </Helmet>
      
      <Breadcrumbs 
        items={[
          { label: "Blog", href: "/blog" },
          { label: post.title }
        ]} 
      />
      
      <Container>
        <div className="max-w-4xl mx-auto">
          {/* Back Button */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-8"
          >
            <Link href="/blog">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Blog
              </Button>
            </Link>
          </motion.div>

          {/* Article Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mb-8"
          >
            <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500 mb-4">
              <span className="bg-[#3350a3] bg-opacity-10 text-[#3350a3] px-3 py-1 rounded-full">
                {post.category}
              </span>
              <div className="flex items-center gap-1">
                <Calendar className="h-4 w-4" />
                <span>Published {formatDate(post.publishedAt)}</span>
              </div>
              {post.updatedAt && post.updatedAt !== post.publishedAt && (
                <div className="flex items-center gap-1 px-2.5 py-0.5 bg-emerald-50 text-emerald-700 rounded-full border border-emerald-100 text-xs font-semibold">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Updated {formatDate(post.updatedAt)}</span>
                </div>
              )}
              <div className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                <span>{getReadingTime()} min read</span>
              </div>
            </div>

            <h1 className="text-3xl md:text-4xl font-bold mb-4 leading-tight">
              {post.title}
            </h1>

            <div className="flex items-center justify-between">
              <div className="flex items-center text-gray-600">
                <User className="h-4 w-4 mr-2" />
                <Link href={`/blog/author/${(post.author || 'Relai Team').toLowerCase().replace(/\s+/g, '-')}`}>
                  <a className="hover:text-[#3350a3] transition-colors font-medium">
                    By {post.author}
                  </a>
                </Link>
              </div>
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleShare}
                  className="flex items-center gap-2"
                >
                  <Share2 className="h-4 w-4" />
                  Share
                </Button>
                <div className="flex items-center gap-2 pl-3 border-l border-gray-200">
                  <a 
                    href={`https://x.com/intent/tweet?text=${encodeURIComponent(post.title)}&url=${encodeURIComponent(window.location.href)}`}
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="text-gray-400 hover:text-[#3350a3] transition-colors p-1 rounded hover:bg-gray-100"
                    title="Share on X (Twitter)"
                  >
                    <XIcon className="h-4 w-4" />
                  </a>
                  <a 
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`}
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="text-gray-400 hover:text-[#3350a3] transition-colors p-1 rounded hover:bg-gray-100"
                    title="Share on Facebook"
                  >
                    <Facebook className="h-4 w-4" />
                  </a>
                  <a 
                    href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(window.location.href)}`}
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="text-gray-400 hover:text-[#3350a3] transition-colors p-1 rounded hover:bg-gray-100"
                    title="Share on LinkedIn"
                  >
                    <Linkedin className="h-4 w-4" />
                  </a>
                  <a 
                    href={`https://www.instagram.com/relai.world/`}
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="text-gray-400 hover:text-[#3350a3] transition-colors p-1 rounded hover:bg-gray-100"
                    title="Follow us on Instagram"
                  >
                    <Instagram className="h-4 w-4" />
                  </a>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Featured Image */}
          {post.featuredImage && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="mb-8"
            >
              <div className="rounded-lg overflow-hidden shadow-lg">
                <img
                  src={post.featuredImage}
                  alt={post.featuredImageAlt || post.title}
                  className="w-full h-64 md:h-96 object-cover"
                />
              </div>
            </motion.div>
          )}

          {/* Article Content */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <Card>
              <CardContent className="p-8">
                {/* Excerpt */}
                <div className="text-lg text-gray-700 mb-6 p-4 bg-gray-50 rounded-lg border-l-4 border-[#3350a3]">
                  {post.excerpt}
                </div>

                {/* Content */}
                <div 
                  className="prose prose-lg max-w-none prose-headings:text-gray-900 prose-p:text-gray-700 prose-a:text-[#3350a3] prose-strong:text-gray-900 prose-ul:text-gray-700 prose-ol:text-gray-700 prose-blockquote:text-gray-600 prose-code:text-gray-800 prose-pre:bg-gray-100"
                  dangerouslySetInnerHTML={{ 
                    __html: post.content
                      .replace(/<h1([^>]*)>/gi, '<h2$1>')
                      .replace(/<\/h1>/gi, '</h2>')
                  }}
                />
              </CardContent>
            </Card>
          </motion.div>

          {/* Internal Service Links — L7: promote service pages from blog posts */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.38 }}
            className="mt-10 mb-4"
          >
            <div className="rounded-2xl border border-[#3350a3]/15 bg-gradient-to-br from-[#3350a3]/5 via-white to-blue-50/30 p-7">
              <p className="text-xs font-bold uppercase tracking-widest text-[#3350a3] mb-4">Explore Relai Services</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  { label: "NRI Property Services", sub: "Buy property from abroad", href: "/nri-services", emoji: "🌏" },
                  { label: "Second Opinion", sub: "Expert property review", href: "/second-opinion", emoji: "🔍" },
                  { label: "Expert Session", sub: "1-on-1 advisory call", href: "/expert-session", emoji: "📞" },
                  { label: "Browse Properties", sub: "RERA verified listings", href: "/properties-hyderabad", emoji: "🏡" },
                ].map((item) => (
                  <Link key={item.href} href={item.href}>
                    <a className="flex items-start gap-3 p-3.5 rounded-xl bg-white border border-gray-100 hover:border-[#3350a3]/30 hover:shadow-sm transition-all group">
                      <span className="text-xl leading-none mt-0.5">{item.emoji}</span>
                      <span className="flex flex-col">
                        <span className="text-sm font-bold text-gray-900 group-hover:text-[#3350a3] transition-colors">{item.label}</span>
                        <span className="text-xs text-gray-400 mt-0.5">{item.sub}</span>
                      </span>
                    </a>
                  </Link>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Related Articles Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="mt-12"
          >
            <h3 className="text-2xl font-bold mb-6">Related Articles</h3>
            {relatedPosts && relatedPosts.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {relatedPosts.map((related) => (
                  <Link key={related.id} href={`/blog/${related.slug}`}>
                    <Card className="h-full hover:shadow-lg transition-shadow cursor-pointer">
                      {related.featuredImage && (
                        <div className="h-40 overflow-hidden rounded-t-lg">
                          <img
                            src={related.featuredImage}
                            alt={related.featuredImageAlt || related.title}
                            className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                      )}
                      <CardContent className="p-4">
                        <span className="text-xs text-[#3350a3] font-medium uppercase tracking-wider">
                          {related.category}
                        </span>
                        <h4 className="font-semibold mt-1 line-clamp-2 text-gray-900 hover:text-[#3350a3] transition-colors">
                          {related.title}
                        </h4>
                        <p className="text-xs text-gray-500 mt-2 line-clamp-2">{related.excerpt}</p>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center">
                <Link href="/blog">
                  <Button size="lg" className="bg-[#3350a3] hover:bg-[#284080]">
                    View All Articles
                  </Button>
                </Link>
              </div>
            )}
          </motion.div>
        </div>
      </Container>
    </div>
  );
}