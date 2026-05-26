/**
 * Blog queries — Migrated to Backend-For-Frontend (BFF) pattern.
 * Securely calls the internal Express API instead of exposing Supabase directly.
 */

export interface BlogPostSummary {
  id: string;
  _id: string;
  title: string;
  slug: string;
  excerpt: string;
  featuredImage: string | null;
  publishedAt: string;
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
  try {
    const response = await fetch('/api/blog/posts');
    
    if (!response.ok) {
      throw new Error(`API returned status: ${response.status}`);
    }

    const posts = await response.json();
    return posts || [];
  } catch (error) {
    console.error('[BlogFetch] Error fetching posts:', error);
    return [];
  }
}

/** Fetch a single published blog post by slug. */
export async function fetchBlogPostBySlug(slug: string): Promise<BlogPostFull | null> {
  try {
    const response = await fetch(`/api/blog/posts/${slug}`);
    
    if (!response.ok) {
      if (response.status === 404) return null;
      throw new Error(`API returned status: ${response.status}`);
    }

    const post = await response.json();
    return post;
  } catch (error) {
    console.error('[BlogFetch] Error fetching post by slug:', error);
    return null;
  }
}
