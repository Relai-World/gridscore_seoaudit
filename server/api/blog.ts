import { Router } from "express";
import { supabase } from "../supabase";

export const blogRouter = Router();

// Get all published posts for public viewing
blogRouter.get('/posts', async (req, res) => {
  try {
    const { data: posts, error } = await supabase
      .from('blogposts')
      .select('id, title, slug, excerpt, featured_image, published_at, category, status, views')
      .eq('status', 'published')
      .order('published_at', { ascending: false });

    if (error) {
      throw error;
    }

    // Transform posts to match frontend interface
    const transformedPosts = posts.map(post => ({
      id: post.id, // Frontend expects this ID
      _id: post.id, // Some components might check _id
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt,
      featuredImage: post.featured_image,
      publishedAt: post.published_at || '',
      author: 'Relai Team',
      category: post.category || 'Real Estate'
    }));

    res.json(transformedPosts);
  } catch (error) {
    console.error('Error fetching blog posts:', error);
    res.status(500).json({ message: 'Failed to fetch blog posts' });
  }
});

// Get single post by slug
blogRouter.get('/posts/:slug', async (req, res) => {
  try {
    const { slug } = req.params;

    // We only show published posts publicly
    const { data: post, error } = await supabase
      .from('blogposts')
      .select('*')
      .eq('slug', slug)
      .eq('status', 'published')
      .single();

    if (error || !post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Transform post to match frontend interface
    const transformedPost = {
      id: post.id,
      _id: post.id,
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt,
      content: post.content,
      featuredImage: post.featured_image,
      publishedAt: post.published_at || '',
      author: 'Relai Team',
      category: post.category || 'Real Estate',

      // SEO Fields
      metaTitle: post.meta_title,
      metaDescription: post.meta_description,
      focusKeyword: post.focus_keyword,
      seoKeywords: post.seo_keywords,
      canonicalUrl: post.canonical_url,

      // Open Graph Fields
      ogTitle: post.og_title,
      ogDescription: post.og_description,
      ogImage: post.og_image,
      ogType: post.og_type,

      // Twitter Card Fields
      twitterTitle: post.twitter_title,
      twitterDescription: post.twitter_description,
      twitterImage: post.twitter_image,
      twitterCard: post.twitter_card,

      // Additional SEO Settings
      metaRobots: post.meta_robots,
      featuredImageAlt: post.featured_image_alt,
      readingTime: post.reading_time,
      isIndexed: post.is_indexed,
      isFollowed: post.is_followed
    };

    res.json(transformedPost);
  } catch (error) {
    console.error('Error fetching blog post:', error);
    res.status(500).json({ message: 'Failed to fetch blog post' });
  }
});

// Get categories
blogRouter.get('/categories', async (req, res) => {
  try {
    const { data: categories, error } = await supabase
      .from('blogcategories')
      .select('*')
      .order('name', { ascending: true });

    if (error) throw error;

    // Transform categories to match frontend interface
    const transformedCategories = categories.map(category => ({
      id: category.id,
      // _id: category.id, // if needed
      name: category.name,
      slug: category.slug,
      description: category.description
    }));

    res.json(transformedCategories);
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ message: 'Failed to fetch categories' });
  }
});