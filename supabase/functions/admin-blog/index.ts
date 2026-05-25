import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { handleCors, jsonResponse, errorResponse, corsHeaders } from '../_shared/cors.ts';
import { getSupabaseClient } from '../_shared/supabase.ts';

const SECRET_KEY = Deno.env.get('SESSION_SECRET') || 'relai-admin-secret-key-change-in-prod';

async function verifyToken(token: string): Promise<Record<string, unknown> | null> {
  try {
    const [data, signature] = token.split('.');
    if (!data || !signature) return null;
    const encoder = new TextEncoder();
    const keyData = encoder.encode(SECRET_KEY);
    const msgData = encoder.encode(data);
    const cryptoKey = await crypto.subtle.importKey('raw', keyData, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sig = await crypto.subtle.sign('HMAC', cryptoKey, msgData);
    const expected = btoa(String.fromCharCode(...new Uint8Array(sig)));
    if (expected !== signature) return null;
    const payload = JSON.parse(atob(data));
    if (new Date(payload.expiresAt) < new Date()) return null;
    return payload;
  } catch { return null; }
}

async function requireAuth(req: Request): Promise<{ userId: string } | Response> {
  const authHeader = req.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) return errorResponse('No token provided', 401);
  const payload = await verifyToken(authHeader.substring(7));
  if (!payload) return errorResponse('Invalid or expired token', 401);
  return { userId: payload.userId as string };
}

serve(async (req: Request) => {
  const cors = handleCors(req);
  if (cors) return cors;

  const auth = await requireAuth(req);
  if (auth instanceof Response) return auth;

  const supabase = getSupabaseClient();
  const url = new URL(req.url);
  const pathParts = url.pathname.split('/').filter(Boolean);
  // Edge function path: /admin-blog or /admin-blog/posts or /admin-blog/posts/:id etc.
  // We use the body to determine action instead
  
  try {
    const body = req.method !== 'GET' ? await req.json() : {};
    const action = body.action || url.searchParams.get('action') || 'list-posts';

    // LIST POSTS
    if (action === 'list-posts') {
      const { data: posts, error } = await supabase
        .from('blogposts')
        .select('id, title, slug, excerpt, featured_image, published_at, created_at, updated_at, category, status, views, meta_title, meta_description, focus_keyword, seo_keywords, canonical_url, og_title, og_description, og_image, og_type, twitter_title, twitter_description, twitter_image, twitter_card, meta_robots, featured_image_alt, reading_time, is_indexed, is_followed')
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      const formatted = (posts || []).map((p: any) => ({
        _id: p.id, id: p.id, title: p.title, slug: p.slug, excerpt: p.excerpt,
        category: p.category, featuredImage: p.featured_image, status: p.status,
        publishedAt: p.published_at, createdAt: p.created_at, updatedAt: p.updated_at,
        views: p.views || 0, metaTitle: p.meta_title, metaDescription: p.meta_description,
        focusKeyword: p.focus_keyword, seoKeywords: p.seo_keywords, canonicalUrl: p.canonical_url,
        ogTitle: p.og_title, ogDescription: p.og_description, ogImage: p.og_image, ogType: p.og_type,
        twitterTitle: p.twitter_title, twitterDescription: p.twitter_description,
        twitterImage: p.twitter_image, twitterCard: p.twitter_card,
        metaRobots: p.meta_robots, featuredImageAlt: p.featured_image_alt,
        readingTime: p.reading_time, isIndexed: p.is_indexed, isFollowed: p.is_followed,
        author: 'Relai Team', authorId: { username: 'Relai Team' },
      }));
      return jsonResponse(formatted);
    }

    // GET SINGLE POST
    if (action === 'get-post') {
      const id = body.id;
      const { data: post, error } = await supabase.from('blogposts').select('*').eq('id', id).single();
      if (error || !post) return errorResponse('Post not found', 404);
      return jsonResponse({
        _id: post.id, title: post.title, slug: post.slug, excerpt: post.excerpt,
        content: post.content, featuredImage: post.featured_image, category: post.category,
        status: post.status, publishedAt: post.published_at, createdAt: post.created_at,
        metaTitle: post.meta_title, metaDescription: post.meta_description,
        focusKeyword: post.focus_keyword, seoKeywords: post.seo_keywords,
        canonicalUrl: post.canonical_url, ogTitle: post.og_title, ogDescription: post.og_description,
        ogImage: post.og_image, ogType: post.og_type, twitterTitle: post.twitter_title,
        twitterDescription: post.twitter_description, twitterImage: post.twitter_image,
        twitterCard: post.twitter_card, metaRobots: post.meta_robots,
        featuredImageAlt: post.featured_image_alt, readingTime: post.reading_time,
        isIndexed: post.is_indexed, isFollowed: post.is_followed,
      });
    }

    // Helper for creating a post
    async function doCreatePost(d: any) {
      const { data: existing } = await supabase.from('blogposts').select('id').eq('slug', d.slug).maybeSingle();
      if (existing) throw new Error('Slug already exists');
      
      const publishedAt = d.status === 'published' ? (d.publishedAt || new Date().toISOString()) : null;
      const readingTime = d.readingTime || (d.content ? Math.ceil(d.content.split(' ').length / 200) : 0);
      const { data: newPost, error } = await supabase.from('blogposts').insert({
        title: d.title, slug: d.slug, excerpt: d.excerpt, content: d.content,
        featured_image: d.featuredImage || null, category: d.category || 'Real Estate',
        status: d.status, author_id: auth.userId, published_at: publishedAt,
        meta_title: d.metaTitle || d.title, meta_description: d.metaDescription || d.excerpt,
        focus_keyword: d.focusKeyword, seo_keywords: Array.isArray(d.seoKeywords) ? d.seoKeywords : (d.seoKeywords ? [d.seoKeywords] : []),
        canonical_url: d.canonicalUrl, og_title: d.ogTitle || d.title, og_description: d.ogDescription || d.excerpt,
        og_image: d.ogImage || d.featuredImage, og_type: d.ogType || 'article',
        twitter_title: d.twitterTitle || d.title, twitter_description: d.twitterDescription || d.excerpt,
        twitter_image: d.twitterImage || d.featuredImage, twitter_card: d.twitterCard || 'summary_large_image',
        meta_robots: d.metaRobots || 'index, follow', featured_image_alt: d.featuredImageAlt,
        reading_time: readingTime, is_indexed: d.isIndexed !== undefined ? d.isIndexed : true,
        is_followed: d.isFollowed !== undefined ? d.isFollowed : true,
      }).select().single();
      if (error) throw error;
      return newPost;
    }

    // Helper for updating a post
    async function doUpdatePost(d: any) {
      const id = d.id;
      const { data: current } = await supabase.from('blogposts').select('id, slug, published_at').eq('id', id).maybeSingle();
      
      const { data: existing } = await supabase.from('blogposts').select('id').eq('slug', d.slug).neq('id', id).maybeSingle();
      if (existing) throw new Error('Slug already exists');
      
      let publishedAt = current?.published_at || d.publishedAt;
      if (d.status === 'published' && !publishedAt) {
        publishedAt = new Date().toISOString();
      } else if (d.status === 'draft') {
        publishedAt = null;
      }

      const updateData: Record<string, unknown> = {
        title: d.title, slug: d.slug, excerpt: d.excerpt, content: d.content,
        featured_image: d.featuredImage || null, category: d.category || 'Real Estate',
        status: d.status, published_at: publishedAt, updated_at: new Date().toISOString(),
      };
      if (d.metaTitle !== undefined) updateData.meta_title = d.metaTitle || d.title;
      if (d.metaDescription !== undefined) updateData.meta_description = d.metaDescription || d.excerpt;
      if (d.focusKeyword !== undefined) updateData.focus_keyword = d.focusKeyword;
      if (d.seoKeywords !== undefined) updateData.seo_keywords = d.seoKeywords;
      if (d.canonical_url !== undefined) updateData.canonical_url = d.canonicalUrl;
      if (d.ogTitle !== undefined) updateData.og_title = d.ogTitle || d.title;
      if (d.ogDescription !== undefined) updateData.og_description = d.ogDescription || d.excerpt;
      if (d.ogImage !== undefined) updateData.og_image = d.ogImage || d.featuredImage;
      if (d.ogType !== undefined) updateData.og_type = d.ogType || 'article';
      if (d.twitterTitle !== undefined) updateData.twitter_title = d.twitterTitle || d.title;
      if (d.twitterDescription !== undefined) updateData.twitter_description = d.twitterDescription || d.excerpt;
      if (d.twitterImage !== undefined) updateData.twitter_image = d.twitterImage || d.featuredImage;
      if (d.twitterCard !== undefined) updateData.twitter_card = d.twitterCard || 'summary_large_image';
      if (d.metaRobots !== undefined) updateData.meta_robots = d.metaRobots;
      if (d.featuredImageAlt !== undefined) updateData.featured_image_alt = d.featuredImageAlt;
      if (d.readingTime !== undefined) updateData.reading_time = d.readingTime;
      if (d.isIndexed !== undefined) updateData.is_indexed = d.isIndexed;
      if (d.isFollowed !== undefined) updateData.is_followed = d.isFollowed;

      const { data: updated, error } = await supabase.from('blogposts').update(updateData).eq('id', id).select().single();
      if (error) {
        const { data: updatedMongo, error: errMongo } = await supabase.from('blogposts').update(updateData).eq('mongo_id', id).select().single();
        if (errMongo) throw error;
        return updatedMongo;
      }
      return updated;
    }

    // CREATE POST
    if (action === 'create-post') {
      const newPost = await doCreatePost(body);
      return jsonResponse(newPost, 201);
    }

    // UPDATE POST
    if (action === 'update-post') {
      const updated = await doUpdatePost(body);
      return jsonResponse(updated);
    }

    // UPLOAD CHUNK
    if (action === 'upload-chunk') {
      const { chunkId, chunkIndex, totalChunks, chunkData, isLastChunk, isEdit, editId } = body;
      
      // Ensure bucket exists
      const { data: buckets } = await supabase.storage.listBuckets();
      if (!buckets?.find(b => b.name === 'blog-chunks')) {
        await supabase.storage.createBucket('blog-chunks', { public: false });
      }

      // Save chunk
      const fileName = `${chunkId}/${chunkIndex.toString().padStart(5, '0')}.chunk`;
      const { error: uploadError } = await supabase.storage.from('blog-chunks').upload(fileName, chunkData, {
        contentType: 'text/plain',
        upsert: true
      });
      if (uploadError) throw uploadError;

      if (isLastChunk) {
        // Reassemble
        const { data: files, error: listError } = await supabase.storage.from('blog-chunks').list(chunkId);
        if (listError) throw listError;

        const sortedFiles = (files || []).sort((a, b) => a.name.localeCompare(b.name));
        let fullBase64 = '';
        
        for (const file of sortedFiles) {
          const { data: blob, error: downloadError } = await supabase.storage.from('blog-chunks').download(`${chunkId}/${file.name}`);
          if (downloadError) throw downloadError;
          fullBase64 += await blob.text();
        }

        // Decode from Base64 (using browser-safe method)
        const binString = atob(fullBase64);
        const bytes = Uint8Array.from(binString, (m) => m.codePointAt(0)!);
        const decoded = new TextDecoder().decode(bytes);
        const submissionData = JSON.parse(decoded);

        // Process final operation
        let result;
        if (isEdit) {
          result = await doUpdatePost({ ...submissionData, id: editId });
        } else {
          result = await doCreatePost(submissionData);
        }

        // Cleanup
        const { error: deleteError } = await supabase.storage.from('blog-chunks').remove(sortedFiles.map(f => `${chunkId}/${f.name}`));
        if (deleteError) console.error('Error cleaning up chunks:', deleteError);

        return jsonResponse(result);
      }

      return jsonResponse({ success: true, message: `Chunk ${chunkIndex + 1}/${totalChunks} uploaded` });
    }

    // DELETE POST
    if (action === 'delete-post') {
      const id = body.id;
      const { error } = await supabase.from('blogposts').delete().eq('id', id);
      if (error) {
        await supabase.from('blogposts').delete().eq('mongo_id', id);
      }
      return jsonResponse({ message: 'Post deleted successfully' });
    }

    // LIST CATEGORIES
    if (action === 'list-categories') {
      const { data, error } = await supabase.from('blogcategories').select('*').order('name', { ascending: true });
      if (error) throw error;
      return jsonResponse(data);
    }

    // CREATE CATEGORY
    if (action === 'create-category') {
      const { data, error } = await supabase.from('blogcategories').insert({ name: body.name, slug: body.slug, description: body.description }).select().single();
      if (error) throw error;
      return jsonResponse(data, 201);
    }

    return errorResponse('Unknown action: ' + action, 400);
  } catch (err: any) {
    console.error('admin-blog error:', err);
    return errorResponse(err.message || 'Internal server error');
  }
});
