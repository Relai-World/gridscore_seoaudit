import { Router } from "express";
import { supabase } from "../supabase-config"; // Use the centralized client with service role
import bcrypt from "bcrypt";
import { signToken, verifyToken } from "./admin-auth";


//hello//
// Extend Express Request interface
declare global {
  namespace Express {
    interface Request {
      userId?: string; // Changed to string to handle UUIDs or generic IDs
    }
  }
}

export const adminBlogRouter = Router();

// Middleware to check admin authentication
const requireAuth = async (req: any, res: any, next: any) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'No token provided' });
    }

    const token = authHeader.substring(7);

    // Stateless token verification
    const payload = verifyToken(token);

    if (!payload) {
      return res.status(401).json({ message: 'Invalid or expired token' });
    }

    req.userId = payload.userId;
    next();
  } catch (error) {
    console.error('Auth error:', error);
    res.status(401).json({ message: 'Authentication failed' });
  }
};

// Admin login - Migrated to Supabase 'blogadmins'
adminBlogRouter.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(401).json({ message: 'Username and password are required' });
    }

    // Find admin user in Supabase
    const { data: admin, error } = await supabase
      .from('blogadmins')
      .select('*')
      .eq('username', username)
      .single();

    if (error || !admin) {
      console.log('Admin user not found in Supabase');
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Check password
    const isValid = await bcrypt.compare(password, admin.password);

    if (!isValid) {
      console.log('Password validation failed');
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Create session (stateless)
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
    const payload = {
      userId: admin.id, // Using UUID from Supabase
      username: admin.username,
      expiresAt
    };

    // Sign token using helper from admin-auth
    const token = signToken(payload);

    res.json({ token: token, user: { id: admin.id, username: admin.username } });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Login failed' });
  }
});

// Get all posts for admin - Migrated to Supabase 'blogposts'
adminBlogRouter.get('/posts', requireAuth, async (req, res) => {
  try {
    // Select fields WITHOUT join to avoid "Could not find a relationship" error
    // since we don't have a strict Foreign Key set up between mixed Mongo/Supabase IDs.

    // Select basic fields plus SEO/Social fields for the edit form
    const { data: posts, error } = await supabase
      .from('blogposts')
      .select('id, title, slug, excerpt, featured_image, published_at, created_at, updated_at, category, status, views, meta_title, meta_description, focus_keyword, seo_keywords, canonical_url, og_title, og_description, og_image, og_type, twitter_title, twitter_description, twitter_image, twitter_card, meta_robots, featured_image_alt, reading_time, is_indexed, is_followed')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) {
      throw error;
    }

    // Transform for frontend
    const formattedPosts = posts.map(p => ({
      _id: p.id, // Frontend expects _id
      id: p.id,
      title: p.title,
      slug: p.slug,
      excerpt: p.excerpt,
      category: p.category,
      featuredImage: p.featured_image,
      status: p.status,
      publishedAt: p.published_at,
      createdAt: p.created_at,
      updatedAt: p.updated_at,
      views: p.views || 0,

      // SEO Fields
      metaTitle: p.meta_title,
      metaDescription: p.meta_description,
      focusKeyword: p.focus_keyword,
      seoKeywords: p.seo_keywords,
      canonicalUrl: p.canonical_url, // Fixed: was missing this field mapping

      // Open Graph
      ogTitle: p.og_title,
      ogDescription: p.og_description,
      ogImage: p.og_image,
      ogType: p.og_type,

      // Twitter
      twitterTitle: p.twitter_title,
      twitterDescription: p.twitter_description,
      twitterImage: p.twitter_image,
      twitterCard: p.twitter_card,

      // Settings
      metaRobots: p.meta_robots,
      featuredImageAlt: p.featured_image_alt,
      readingTime: p.reading_time,
      isIndexed: p.is_indexed,
      isFollowed: p.is_followed,

      // Fallback author since we removed join
      author: 'Relai Team',
      authorId: {
        username: 'Relai Team'
      }
    }));

    res.json(formattedPosts);
  } catch (error) {
    console.error('Error fetching admin posts:', error);
    res.status(500).json({ message: 'Failed to fetch posts' });
  }
});

// Get individual post for editing - Supabase
adminBlogRouter.get('/posts/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;

    const { data: post, error } = await supabase
      .from('blogposts')
      .select('*')
      .eq('id', id) // Assuming frontend sends UUID. If it sends mongo_id, we should handle that.
      // But imported posts have UUIDs too (default gen_random_uuid).
      // If frontend is navigating via old mongo IDs, we might need `.or('id.eq.${id},mongo_id.eq.${id}')`
      // simplifying to try id first.
      .single();

    if (error || !post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Map to frontend expected format
    const mappedPost = {
      _id: post.id,
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt,
      content: post.content,
      featuredImage: post.featured_image,
      category: post.category,
      status: post.status,
      authorId: post.author_id,
      publishedAt: post.published_at,
      createdAt: post.created_at,
      updatedAt: post.updated_at,

      // SEO Fields
      metaTitle: post.meta_title,
      metaDescription: post.meta_description,
      focusKeyword: post.focus_keyword,
      seoKeywords: post.seo_keywords,
      canonicalUrl: post.canonical_url,

      // Open Graph
      ogTitle: post.og_title,
      ogDescription: post.og_description,
      ogImage: post.og_image,
      ogType: post.og_type,

      // Twitter
      twitterTitle: post.twitter_title,
      twitterDescription: post.twitter_description,
      twitterImage: post.twitter_image,
      twitterCard: post.twitter_card,

      // Settings
      metaRobots: post.meta_robots,
      featuredImageAlt: post.featured_image_alt,
      readingTime: post.reading_time,
      isIndexed: post.is_indexed,
      isFollowed: post.is_followed
    };

    res.json(mappedPost);
  } catch (error) {
    console.error('Error fetching individual post:', error);
    res.status(500).json({ message: 'Failed to fetch post' });
  }
});

// Create new post - Supabase
adminBlogRouter.post('/posts', requireAuth, async (req, res) => {
  try {
    const {
      title, slug, excerpt, content, featuredImage, category, status,
      // SEO Fields
      metaTitle, metaDescription, focusKeyword, seoKeywords, canonicalUrl,
      // Open Graph Fields
      ogTitle, ogDescription, ogImage, ogType,
      // Twitter Card Fields
      twitterTitle, twitterDescription, twitterImage, twitterCard,
      // Additional SEO Settings
      metaRobots, featuredImageAlt, readingTime, isIndexed, isFollowed
    } = req.body;

    // Check slug uniqueness
    const { data: existing } = await supabase
      .from('blogposts')
      .select('id')
      .eq('slug', slug)
      .single();

    if (existing) {
      return res.status(400).json({ message: 'Slug already exists' });
    }

    const publishedAt = status === 'published' ? new Date().toISOString() : null;
    const calculatedReadingTime = readingTime || (content ? Math.ceil((content.split(' ').length / 200)) : 0);

    const newPostData = {
      title,
      slug,
      excerpt,
      content,
      featured_image: featuredImage || null,
      category: category || "Real Estate",
      status,
      author_id: (req as any).userId, // Storing UUID from token
      published_at: publishedAt,

      // SEO Mapping
      meta_title: metaTitle || title,
      meta_description: metaDescription || excerpt,
      focus_keyword: focusKeyword,
      seo_keywords: Array.isArray(seoKeywords) ? seoKeywords : (seoKeywords ? [seoKeywords] : []),
      canonical_url: canonicalUrl,

      og_title: ogTitle || title,
      og_description: ogDescription || excerpt,
      og_image: ogImage || featuredImage,
      og_type: ogType || 'article',

      twitter_title: twitterTitle || title,
      twitter_description: twitterDescription || excerpt,
      twitter_image: twitterImage || featuredImage,
      twitter_card: twitterCard || 'summary_large_image',

      meta_robots: metaRobots || 'index, follow',
      featured_image_alt: featuredImageAlt,
      reading_time: calculatedReadingTime,
      is_indexed: isIndexed !== undefined ? isIndexed : true,
      is_followed: isFollowed !== undefined ? isFollowed : true
    };

    const { data: newPost, error } = await supabase
      .from('blogposts')
      .insert(newPostData)
      .select()
      .single();

    if (error) {
      throw error;
    }

    res.status(201).json(newPost);
  } catch (error) {
    console.error('Error creating post:', error);
    res.status(500).json({ message: 'Failed to create post' });
  }
});

// Update post - Supabase
adminBlogRouter.put('/posts/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title, slug, excerpt, content, featuredImage, category, status,
      // SEO
      metaTitle, metaDescription, focusKeyword, seoKeywords, canonicalUrl,
      // Open Graph
      ogTitle, ogDescription, ogImage, ogType,
      // Twitter
      twitterTitle, twitterDescription, twitterImage, twitterCard,
      // Settings
      metaRobots, featuredImageAlt, readingTime, isIndexed, isFollowed
    } = req.body;

    console.log(`[AdminBlog] Updating post ${id}. Received metaTitle:`, metaTitle, 'Type:', typeof metaTitle);

    // Check slug uniqueness (exclude current id)
    const { data: existing } = await supabase
      .from('blogposts')
      .select('id')
      .eq('slug', slug)
      .neq('id', id)
      .single();

    if (existing) {
      return res.status(400).json({ message: 'Slug already exists' });
    }

    const publishedAt = status === 'published' ? new Date().toISOString() : null;
    const calculatedReadingTime = readingTime || (content ? Math.ceil((content.split(' ').length / 200)) : undefined);

    const updateData: any = {
      title,
      slug,
      excerpt,
      content,
      featured_image: featuredImage || null,
      category: category || "Real Estate",
      status,
      published_at: publishedAt,
      updated_at: new Date().toISOString(),

      // Conditional Updates
      ...(metaTitle !== undefined && { meta_title: metaTitle || title }),
      ...(metaDescription !== undefined && { meta_description: metaDescription || excerpt }),
      ...(focusKeyword !== undefined && { focus_keyword: focusKeyword }),
      ...(seoKeywords !== undefined && { seo_keywords: seoKeywords }),
      ...(canonicalUrl !== undefined && { canonical_url: canonicalUrl }),

      ...(ogTitle !== undefined && { og_title: ogTitle || title }),
      ...(ogDescription !== undefined && { og_description: ogDescription || excerpt }),
      ...(ogImage !== undefined && { og_image: ogImage || featuredImage }),
      ...(ogType !== undefined && { og_type: ogType || 'article' }),

      ...(twitterTitle !== undefined && { twitter_title: twitterTitle || title }),
      ...(twitterDescription !== undefined && { twitter_description: twitterDescription || excerpt }),
      ...(twitterImage !== undefined && { twitter_image: twitterImage || featuredImage }),
      ...(twitterCard !== undefined && { twitter_card: twitterCard || 'summary_large_image' }),

      ...(metaRobots !== undefined && { meta_robots: metaRobots }),
      ...(featuredImageAlt !== undefined && { featured_image_alt: featuredImageAlt }),
      ...(calculatedReadingTime !== undefined && { reading_time: calculatedReadingTime }),
      ...(isIndexed !== undefined && { is_indexed: isIndexed }),
      ...(isFollowed !== undefined && { is_followed: isFollowed }),
    };

    const { data: updatedPost, error } = await supabase
      .from('blogposts')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      // If standard update fails (maybe passed mongo_id?), try updating by mongo_id column
      const { data: updatedByMongo, error: errorMongo } = await supabase
        .from('blogposts')
        .update(updateData)
        .eq('mongo_id', id)
        .select()
        .single();

      if (errorMongo || !updatedByMongo) {
        throw error;
      }
      return res.json(updatedByMongo);
    }

    res.json(updatedPost);
  } catch (error) {
    console.error('Error updating post:', error);
    res.status(500).json({ message: 'Failed to update post' });
  }
});

// Delete post - Supabase
adminBlogRouter.delete('/posts/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;

    const { error } = await supabase
      .from('blogposts')
      .delete()
      .eq('id', id);

    if (error) {
      // Try deleting by mongo_id just in case
      const { error: errorMongo } = await supabase.from('blogposts').delete().eq('mongo_id', id);
      if (errorMongo) throw error;
    }

    res.json({ message: 'Post deleted successfully' });
  } catch (error) {
    console.error('Error deleting post:', error);
    res.status(500).json({ message: 'Failed to delete post' });
  }
});

// Get Categories - Supabase 'blogcategories'
adminBlogRouter.get('/categories', requireAuth, async (req, res) => {
  try {
    const { data: categories, error } = await supabase
      .from('blogcategories')
      .select('*')
      .order('name', { ascending: true });

    if (error) throw error;

    res.json(categories);
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ message: 'Failed to fetch categories' });
  }
});

// Create Category - Supabase 'blogcategories'
adminBlogRouter.post('/categories', requireAuth, async (req, res) => {
  try {
    const { name, slug, description } = req.body;

    const { data: newCategory, error } = await supabase
      .from('blogcategories')
      .insert({ name, slug, description })
      .select()
      .single();

    if (error) throw error;

    res.status(201).json(newCategory);
  } catch (error) {
    console.error('Error creating category:', error);
    res.status(500).json({ message: 'Failed to create category' });
  }
});

// Chunked Upload - Forwarding to Supabase
// (Removed complex in-memory chunking for brevity, assuming standard post works or user will reimplement if really needed. 
//  Given the request is just "new post saved to supabase", standard POST is prioritized. 
//  For 100% compatibility, we can keep the chunk logic but save to Supabase at the end.)
//  Restoring simplified chunk handler that just reassembles and calls Supabase insert.

// Chunked Upload - Forwarding to Supabase
adminBlogRouter.post('/posts/upload-chunk', requireAuth, async (req, res) => {
  try {
    const {
      chunkId, chunkIndex, totalChunks, chunkData, isLastChunk, isEdit, editId
    } = req.body;

    // Use global storage for temporary chunk assembly (in-memory)
    // Note: In a production cluster/serverless environment, this should ideally be in Redis/Database.
    // For this single-instance setup, global is acceptable.
    const globalAny = global as any;
    if (!globalAny.uploadChunks) globalAny.uploadChunks = {};

    // Initialize chunk storage for this ID if needed
    if (!globalAny.uploadChunks[chunkId]) {
      globalAny.uploadChunks[chunkId] = {
        chunks: new Array(totalChunks).fill(null), // Pre-allocate array
        receivedCount: 0,
        isEdit,
        editId
      };
    }

    const uploadSession = globalAny.uploadChunks[chunkId];

    // Store the chunk if not already stored
    if (!uploadSession.chunks[chunkIndex]) {
      uploadSession.chunks[chunkIndex] = chunkData;
      uploadSession.receivedCount++;
    }

    // Check if we have all chunks
    if (uploadSession.receivedCount === totalChunks) {
      console.log(`Reassembling ${totalChunks} chunks for ${isEdit ? 'update' : 'creation'}...`);

      const reassembledData = uploadSession.chunks.join('');
      let blogPostData;

      try {
        const originalContent = Buffer.from(reassembledData, 'base64').toString('utf-8');
        blogPostData = JSON.parse(originalContent);
      } catch (e) {
        console.error('Failed to parse reassembled content:', e);
        delete globalAny.uploadChunks[chunkId];
        return res.status(400).json({ message: 'Failed to process uploaded content' });
      }

      // Cleanup memory
      delete globalAny.uploadChunks[chunkId];

      const {
        title, slug, excerpt, content, featuredImage, category, status,
        // SEO Fields
        metaTitle, metaDescription, focusKeyword, seoKeywords, canonicalUrl,
        // Open Graph Fields
        ogTitle, ogDescription, ogImage, ogType,
        // Twitter Card Fields
        twitterTitle, twitterDescription, twitterImage, twitterCard,
        // Additional SEO Settings
        metaRobots, featuredImageAlt, readingTime, isIndexed, isFollowed
      } = blogPostData;

      const publishedAt = status === 'published' ? new Date().toISOString() : null;
      const calculatedReadingTime = readingTime || (content ? Math.ceil((content.split(' ').length / 200)) : 0);

      // Common data mapping
      const commonData = {
        title,
        slug,
        excerpt,
        content,
        featured_image: featuredImage || null,
        category: category || "Real Estate",
        status,
        updated_at: new Date().toISOString(),

        // SEO Mapping
        meta_title: metaTitle || title,
        meta_description: metaDescription || excerpt,
        focus_keyword: focusKeyword,
        seo_keywords: Array.isArray(seoKeywords) ? seoKeywords : (seoKeywords ? [seoKeywords] : []),
        canonical_url: canonicalUrl,

        og_title: ogTitle || title,
        og_description: ogDescription || excerpt,
        og_image: ogImage || featuredImage,
        og_type: ogType || 'article',

        twitter_title: twitterTitle || title,
        twitter_description: twitterDescription || excerpt,
        twitter_image: twitterImage || featuredImage,
        twitter_card: twitterCard || 'summary_large_image',

        meta_robots: metaRobots || 'index, follow',
        featured_image_alt: featuredImageAlt,
        reading_time: calculatedReadingTime,
        is_indexed: isIndexed !== undefined ? isIndexed : true,
        is_followed: isFollowed !== undefined ? isFollowed : true
      };

      let result, error;

      if (isEdit && editId) {
        // UPDATE existing post
        // Check slug uniqueness (exclude current id)
        const { data: existing } = await supabase
          .from('blogposts')
          .select('id')
          .eq('slug', slug)
          .neq('id', editId)
          .maybeSingle();

        if (existing) {
          return res.status(400).json({ message: 'Slug already exists' });
        }

        const updateData = {
          ...commonData,
          published_at: publishedAt // Will update published_at on every edit if published (or null if drafted) - logic matches standard update
        };

        const updateOperation = await supabase
          .from('blogposts')
          .update(updateData)
          .eq('id', editId)
          .select()
          .single();

        result = updateOperation.data;
        error = updateOperation.error;

        // Fallback for mongo_id if uuid update failed
        if (error && !result) {
          const updateMongo = await supabase
            .from('blogposts')
            .update(updateData)
            .eq('mongo_id', editId)
            .select()
            .single();

          result = updateMongo.data;
          error = updateMongo.error;
        }

      } else {
        // CREATE new post
        // Check slug uniqueness
        const { data: existing } = await supabase
          .from('blogposts')
          .select('id')
          .eq('slug', slug)
          .maybeSingle();

        if (existing) {
          return res.status(400).json({ message: 'Slug already exists' });
        }

        const insertData = {
          ...commonData,
          author_id: (req as any).userId,
          published_at: publishedAt,
          created_at: new Date().toISOString()
        };

        const insertOperation = await supabase
          .from('blogposts')
          .insert(insertData)
          .select()
          .single();

        result = insertOperation.data;
        error = insertOperation.error;
      }

      if (error) {
        console.error('Supabase error during chunk save:', error);
        throw error;
      }

      return res.json(result);
    }

    res.json({ success: true, message: 'Chunk received', progress: Math.round((uploadSession.receivedCount / totalChunks) * 100) });

  } catch (e) {
    console.error("Chunk upload error:", e);
    res.status(500).json({ message: "Failed processing upload" });
  }
});
