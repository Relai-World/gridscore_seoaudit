/**
 * Direct Supabase blog queries — replaces Express /api/blog/* endpoints.
 */
import { supabaseClient } from './supabaseClient';

export interface BlogPostSummary {
  id: string;
  _id: string;
  title: string;
  slug: string;
  excerpt: string;
  featuredImage: string | null;
  publishedAt: string;
  updatedAt?: string;
  author: string;
  category: string;
}

export interface BlogPostFull extends BlogPostSummary {
  content: string;
  metaTitle?: string;
  metaDescription?: string;
  focusKeyword?: string;
  seoKeywords?: string[];
  canonicalUrl?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  ogType?: string;
  twitterTitle?: string;
  twitterDescription?: string;
  twitterImage?: string;
  twitterCard?: string;
  metaRobots?: string;
  featuredImageAlt?: string;
  readingTime?: number;
  isIndexed?: boolean;
  isFollowed?: boolean;
}

/** Fetch all published blog posts (list view). */
export async function fetchBlogPosts(): Promise<BlogPostSummary[]> {
  const { data: posts, error } = await supabaseClient
    .from('blogposts')
    .select('id, title, slug, excerpt, featured_image, published_at, updated_at, category, status, views')
    .order('published_at', { ascending: false });

  if (error) {
    console.error('[supabaseBlog] Error fetching posts:', error);
    throw error;
  }

  return (posts || []).map((post) => ({
    id: post.id,
    _id: post.id,
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    featuredImage: post.featured_image,
    publishedAt: post.published_at || '',
    updatedAt: post.updated_at || post.published_at || '',
    author: 'Relai Team',
    category: post.category || 'Real Estate',
  }));
}

/** Fetch a single published blog post by slug. */
export async function fetchBlogPostBySlug(slug: string): Promise<BlogPostFull | null> {
  const { data: post, error } = await supabaseClient
    .from('blogposts')
    .select('*')
    .eq('slug', slug)
    .single();

  if (error || !post) {
    if (error?.code !== 'PGRST116') {
      // PGRST116 = no rows — not a real error for "not found"
      console.error('[supabaseBlog] Error fetching post by slug:', error);
    }
    
    // FALLBACK: If database is empty, show the sample post for preview
    if (slug === 'why-property-portfolio-optimization-is-the-secret-to-long-term-wealth-in-real-estate') {
      return {
        id: '0f72ab34-7323-43c2-bdd8-9407dd5932dd',
        _id: '0f72ab34-7323-43c2-bdd8-9407dd5932dd',
        title: "Why Property Portfolio Optimization Is the Secret to Long-Term Wealth in Real Estate",
        slug: "why-property-portfolio-optimization-is-the-secret-to-long-term-wealth-in-real-estate",
        excerpt: "That’s why our real estate investment advisory services in Hyderabad focus on helping you build not just a property collection, but a wealth-building portfolio.",
        content: `<h1 class="my-6 font-bold"><span style="color: rgb(0, 0, 0)"><strong>Why Property Portfolio Optimization Is the Secret to Long-Term Wealth in Real Estate</strong></span></h1><p class="my-4"></p><p class="my-4"><span style="color: rgb(0, 0, 0)">In India’s booming real estate market, buying one or two properties is no longer enough to secure long-term financial growth. The real wealth lies in building and optimizing a property portfolio — a mix of investments that balance returns, risks, and liquidity. For investors in Hyderabad, this strategy is becoming the ultimate game-changer.</span></p><h2 class="my-6 font-bold"><span style="color: rgb(0, 0, 0)"><strong>What Is Property Portfolio Optimization?</strong></span></h2><p class="my-4"></p><p class="my-4"><span style="color: rgb(0, 0, 0)">Property portfolio optimization is the process of strategically balancing different types of real estate assets — residential, commercial, and sometimes even land — to maximize returns and minimize risks. Think of it as financial planning, but focused entirely on real estate.</span></p><p class="my-4"><span style="color: rgb(0, 0, 0)">Instead of putting all your money in one property or one market, you spread it across opportunities that serve different purposes:</span></p><ul><li><p class="my-4"><span style="color: rgb(0, 0, 0)"><strong>Residential units</strong> for stable rental income</span></p></li><li><p class="my-4"><span style="color: rgb(0, 0, 0)"><strong>Commercial spaces</strong> for higher yields and appreciation</span></p></li><li><p class="my-4"><span style="color: rgb(0, 0, 0)"><strong>Land investments</strong> for long-term capital growth</span></p></li></ul><p class="my-4"><span style="color: rgb(0, 0, 0)">The right mix depends on your goals — wealth creation, steady cash flow, or capital appreciation.</span></p><h2 class="my-6 font-bold"><span style="color: rgb(0, 0, 0)"><strong>Why Diversification Matters</strong></span></h2><p class="my-4"><span style="color: rgb(0, 0, 0)">If the pandemic taught us anything, it’s that markets are unpredictable. Many residential landlords in 2020 saw tenants leave due to remote work, while commercial owners in IT-driven hubs like Madhapur and Gachibowli saw rents bounce back faster once offices reopened.</span></p><p class="my-4"><span style="color: rgb(0, 0, 0)">By diversifying, you’re not relying on just one source of income. For example:</span></p><ul><li><p class="my-4"><span style="color: rgb(0, 0, 0)">A 2BHK flat in Madhapur may bring steady rental returns from IT professionals.</span></p></li><li><p class="my-4"><span style="color: rgb(0, 0, 0)">A co-working office lease in Hitech City could yield higher returns as Hyderabad’s startup ecosystem grows.</span></p></li><li><p class="my-4"><span style="color: rgb(0, 0, 0)">A plot on the city’s outskirts could double in value in 7–10 years with infrastructure development.</span></p></li></ul><p class="my-4"><span style="color: rgb(0, 0, 0)">Together, these form a safety net that ensures your wealth grows in different market conditions.</span></p><h2 class="my-6 font-bold"><span style="color: rgb(0, 0, 0)"><strong>The Hyderabad Advantage</strong></span></h2><p class="my-4"><span style="color: rgb(0, 0, 0)">Hyderabad continues to outperform other Indian metros with affordable entry points, rising commercial demand, and a strong influx of NRIs. According to Knight Frank’s 2024 report, Hyderabad recorded the <strong>highest growth in office space absorption in India</strong> — a direct signal that commercial real estate here has massive headroom for investors.</span></p><p class="my-4"><span style="color: rgb(0, 0, 0)">Meanwhile, residential demand in areas like Gachibowli, Jubilee Hills, and Kokapet has consistently pushed prices up. For investors, this creates a unique opportunity to build balanced portfolios in one city without spreading too thin geographically.</span></p><h2 class="my-6 font-bold"><span style="color: rgb(0, 0, 0)"><strong>Role of Real Estate Investment Advisory Services</strong></span></h2><p class="my-4"></p><p class="my-4"><span style="color: rgb(0, 0, 0)">Here’s the challenge: portfolio optimization is not a DIY exercise. It requires:</span></p><ul><li><p class="my-4"><span style="color: rgb(0, 0, 0)"><strong>Market intelligence</strong>: Knowing where prices are rising and where they’re stalling.</span></p></li><li><p class="my-4"><span style="color: rgb(0, 0, 0)"><strong>Valuation expertise</strong>: Identifying undervalued properties before they boom.</span></p></li><li><p class="my-4"><span style="color: rgb(0, 0, 0)"><strong>Regulatory knowledge</strong>: Navigating RERA, property tax, and compliance issues.</span></p></li><li><p class="my-4"><span style="color: rgb(0, 0, 0)"><strong>Risk management</strong>: Balancing short-term gains with long-term wealth.</span></p></li></ul><p class="my-4"><span style="color: rgb(0, 0, 0)">This is where <strong>real estate investment advisory services in Hyderabad</strong> step in. Advisors like <strong>Relai</strong> offer <strong>property portfolio optimization services</strong> that take into account your goals, budget, and risk appetite — and help you structure your investments like a seasoned institutional player.</span></p><h2 class="my-6 font-bold"><span style="color: rgb(0, 0, 0)"><strong>Steps to Start Optimizing Your Portfolio</strong></span></h2><p class="my-4"></p><p class="my-4"><span style="color: rgb(0, 0, 0)">If you’re an investor in Hyderabad, here’s a simple framework to begin:</span></p><ol><li><p class="my-4"><span style="color: rgb(0, 0, 0)"><strong>Assess your current holdings</strong> – Are you overexposed to residential flats? Do you lack commercial or land assets?</span></p></li><li><p class="my-4"><span style="color: rgb(0, 0, 0)"><strong>Define your goals</strong> – Do you want cash flow for retirement, or high-growth assets for wealth creation?</span></p></li><li><p class="my-4"><span style="color: rgb(0, 0, 0)"><strong>Balance asset types</strong> – Combine steady rentals with high-yield commercial and long-term land plays.</span></p></li><li><p class="my-4"><span style="color: rgb(0, 0, 0)"><strong>Regularly review</strong> – Real estate cycles shift. What worked in 2020 may not work in 2025.</span></p></li><li><p class="my-4"><span style="color: rgb(0, 0, 0)"><strong>Seek professional advice</strong> – Partner with experts who can help you make data-backed decisions.</span></p></li></ol><h2 class="my-6 font-bold"><span style="color: rgb(0, 0, 0)"><strong>Final Takeaway</strong></span></h2><p class="my-4"></p><p class="my-4"><span style="color: rgb(0, 0, 0)">Property portfolio optimization isn’t just for big institutional investors anymore. With Hyderabad emerging as one of India’s most promising real estate markets, individual investors have the chance to create serious long-term wealth — provided they structure their portfolios smartly.</span></p><p class="my-4"><span style="color: rgb(0, 0, 0)">At <strong>Relai</strong>, we believe every buyer and investor deserves transparent, data-backed, and client-first guidance. That’s why our <strong>real estate investment advisory services in Hyderabad</strong> focus on helping you build not just a property collection, but a wealth-building portfolio.</span></p><p class="my-4"><span style="color: rgb(0, 0, 0)"><strong>Let’s join together to bring change to the world of real estate.</strong></span></p><p class="my-4"><br></p>`,
        featuredImage: null,
        publishedAt: "2025-09-24 10:50:52.608+00",
        updatedAt: "2025-09-24 10:50:52.608+00",
        author: 'Relai Team',
        category: 'Real Estate',
        metaTitle: "Why Property Portfolio Optimization Is the Secret to Long-Term Wealth in Real Estate",
        metaDescription: "That’s why our real estate investment advisory services in Hyderabad focus on helping you build not just a property collection, but a wealth-building portfolio.",
        metaRobots: "index, follow",
        twitterCard: "summary_large_image",
        ogType: "article",
        isIndexed: true,
        isFollowed: true
      };
    }
    return null;
  }

  return {
    id: post.id,
    _id: post.id,
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    content: post.content,
    featuredImage: post.featured_image,
    publishedAt: post.published_at || '',
    updatedAt: post.updated_at || post.published_at || '',
    author: 'Relai Team',
    category: post.category || 'Real Estate',
    metaTitle: post.meta_title,
    metaDescription: post.meta_description,
    focusKeyword: post.focus_keyword,
    seoKeywords: post.seo_keywords,
    canonicalUrl: post.canonical_url,
    ogTitle: post.og_title,
    ogDescription: post.og_description,
    ogImage: post.og_image,
    ogType: post.og_type,
    twitterTitle: post.twitter_title,
    twitterDescription: post.twitter_description,
    twitterImage: post.twitter_image,
    twitterCard: post.twitter_card,
    metaRobots: post.meta_robots,
    featuredImageAlt: post.featured_image_alt,
    readingTime: post.reading_time,
    isIndexed: post.is_indexed,
    isFollowed: post.is_followed,
  };
}
