import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Helmet } from "react-helmet";
import { motion } from "framer-motion";
import { User, Calendar, ArrowLeft, BookOpen, Tag } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import Container from "@/components/ui/container";
import Breadcrumbs from "@/components/layout/Breadcrumbs";
import { fetchBlogPosts, BlogPostSummary } from "@/lib/supabaseBlog";

// Static author profiles — extend this registry as new authors are added
const AUTHOR_PROFILES: Record<
  string,
  {
    id: string;
    name: string;
    title: string;
    bio: string;
    avatar?: string;
    expertise: string[];
    socialLinks?: { platform: string; url: string }[];
  }
> = {
  "relai-team": {
    id: "relai-team",
    name: "Relai Team",
    title: "Real Estate Advisory Experts",
    bio: "The Relai team comprises RERA-registered advisors, legal experts, and data analysts dedicated to delivering transparent, data-backed real estate guidance for homebuyers and investors in Hyderabad.",
    expertise: [
      "Property Investment",
      "RERA Compliance",
      "Hyderabad Real Estate Market",
      "NRI Property Services",
      "Market Analytics",
    ],
    socialLinks: [
      { platform: "Instagram", url: "https://www.instagram.com/relai.world/" },
      { platform: "LinkedIn", url: "https://www.linkedin.com/company/relai-world/" },
    ],
  },
};

export default function BlogAuthorPage() {
  const params = useParams<{ authorId: string }>();
  const [, setLocation] = useLocation();

  const authorId = params.authorId || "relai-team";
  const author = AUTHOR_PROFILES[authorId] || AUTHOR_PROFILES["relai-team"];

  // Fetch all blog posts and filter by this author
  const { data: allPosts, isLoading } = useQuery<BlogPostSummary[]>({
    queryKey: ["supabase-blog-posts"],
    queryFn: fetchBlogPosts,
  });

  const authorPosts = (allPosts || []).filter(
    (post) =>
      post.author?.toLowerCase().replace(/\s+/g, "-") === authorId ||
      authorId === "relai-team"
  );

  const canonicalUrl = `https://www.relai.world/blog/author/${authorId}`;
  const pageTitle = `${author.name} — Blog Author Profile | Relai`;
  const metaDesc = `Read articles and real estate insights by ${author.name} on the Relai blog. ${author.bio.slice(0, 120)}...`;

  const personSchema = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: author.name,
    jobTitle: author.title,
    description: author.bio,
    url: canonicalUrl,
    worksFor: {
      "@type": "Organization",
      name: "Relai",
      url: "https://www.relai.world",
    },
    knowsAbout: author.expertise,
    ...(author.socialLinks && {
      sameAs: author.socialLinks.map((l) => l.url),
    }),
  };

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

  return (
    <>
      <Helmet>
        <title>{pageTitle}</title>
        <meta name="description" content={metaDesc} />
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:title" content={pageTitle} />
        <meta property="og:description" content={metaDesc} />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:type" content="profile" />
        <meta name="twitter:title" content={pageTitle} />
        <meta name="twitter:description" content={metaDesc} />
        <script type="application/ld+json">{JSON.stringify(personSchema)}</script>
      </Helmet>

      <Breadcrumbs
        items={[
          { label: "Blog", href: "/blog" },
          { label: `Author: ${author.name}` },
        ]}
      />

      <div className="pt-8 pb-20 bg-slate-50/50 min-h-screen">
        <Container>
          {/* Back button */}
          <div className="mb-8">
            <Link href="/blog">
              <Button variant="ghost" size="sm" className="gap-2 text-[#3350a3]">
                <ArrowLeft className="h-4 w-4" />
                Back to Blog
              </Button>
            </Link>
          </div>

          {/* Author Profile Hero */}
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="bg-white rounded-3xl border border-gray-100 shadow-sm p-8 md:p-12 mb-12"
          >
            <div className="flex flex-col md:flex-row items-start md:items-center gap-8">
              {/* Avatar */}
              <div className="shrink-0">
                {author.avatar ? (
                  <img
                    src={author.avatar}
                    alt={author.name}
                    className="h-28 w-28 rounded-full object-cover border-4 border-[#3350a3]/10"
                  />
                ) : (
                  <div className="h-28 w-28 rounded-full bg-gradient-to-br from-[#3350a3]/20 to-[#3672ff]/20 flex items-center justify-center border-4 border-[#3350a3]/10">
                    <User className="h-14 w-14 text-[#3350a3]" />
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="flex-1">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#3350a3]/10 text-[#3350a3] rounded-full text-xs font-bold mb-3">
                  <BookOpen className="h-3.5 w-3.5" />
                  Blog Contributor
                </div>
                <h1 className="text-3xl md:text-4xl font-black text-gray-900 mb-2">
                  {author.name}
                </h1>
                <p className="text-[#3350a3] font-semibold mb-4">{author.title}</p>
                <p className="text-gray-500 leading-relaxed max-w-2xl">{author.bio}</p>

                {/* Expertise Tags */}
                <div className="flex flex-wrap gap-2 mt-5">
                  {author.expertise.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1 px-3 py-1 bg-slate-100 text-gray-600 rounded-full text-xs font-semibold"
                    >
                      <Tag className="h-3 w-3 text-[#3350a3]" />
                      {skill}
                    </span>
                  ))}
                </div>

                {/* Social Links */}
                {author.socialLinks && author.socialLinks.length > 0 && (
                  <div className="flex gap-3 mt-5">
                    {author.socialLinks.map((link) => (
                      <a
                        key={link.platform}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 bg-[#3350a3]/10 text-[#3350a3] rounded-xl text-xs font-bold hover:bg-[#3350a3]/20 transition-colors"
                      >
                        {link.platform}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.section>

          {/* Author's Posts */}
          <section>
            <h2 className="text-2xl font-extrabold text-gray-900 mb-6">
              Articles by {author.name}
            </h2>

            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-56 rounded-2xl bg-slate-100 animate-pulse border border-slate-200/50"
                  />
                ))}
              </div>
            ) : authorPosts.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-200">
                <BookOpen className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-600 font-semibold text-lg">No articles found</p>
                <p className="text-gray-400 text-sm mt-1 max-w-sm mx-auto">
                  Check back soon — new content is published regularly.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {authorPosts.map((post, i) => (
                  <motion.article
                    key={post.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: i * 0.07 }}
                    onClick={() => setLocation(`/blog/${post.slug}`)}
                    className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer overflow-hidden group"
                  >
                    {post.featuredImage && (
                      <img
                        src={post.featuredImage}
                        alt={post.title}
                        className="w-full h-44 object-cover group-hover:scale-105 transition-transform duration-500"
                        loading="lazy"
                      />
                    )}
                    <div className="p-5">
                      <span className="inline-block px-2.5 py-0.5 bg-[#3350a3]/10 text-[#3350a3] rounded-full text-xs font-bold mb-3">
                        {post.category}
                      </span>
                      <h3 className="text-base font-bold text-gray-900 leading-snug mb-3 line-clamp-2 group-hover:text-[#3350a3] transition-colors">
                        {post.title}
                      </h3>
                      <p className="text-sm text-gray-500 line-clamp-2 mb-4">{post.excerpt}</p>
                      <div className="flex items-center text-xs text-gray-400 gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>{formatDate(post.publishedAt)}</span>
                      </div>
                    </div>
                  </motion.article>
                ))}
              </div>
            )}
          </section>
        </Container>
      </div>
    </>
  );
}
