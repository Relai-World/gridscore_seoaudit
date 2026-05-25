import mongoose from 'mongoose';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { BlogPost } from '../server/mongodb-schemas';

// Load environment variables
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const MONGODB_URI = process.env.MONGODB_URI;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY;

if (!MONGODB_URI || !SUPABASE_URL || !SUPABASE_KEY) {
    console.error('❌ Missing environment variables (MONGODB_URI, SUPABASE_URL, SUPABASE_KEY)');
    process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function migrateBlogs() {
    console.log('🚀 Connecting to MongoDB...');
    try {
        await mongoose.connect(MONGODB_URI!);
        console.log('✅ Connected to MongoDB');

        console.log('Fetching blog posts from MongoDB...');
        const mongoPosts = await BlogPost.find({}).lean();
        console.log(`📊 Found ${mongoPosts.length} blog posts in MongoDB`);

        if (mongoPosts.length === 0) {
            console.log('⚠️ No blog posts found in MongoDB to migrate.');
            await mongoose.disconnect();
            return;
        }

        // Back up to blogs_data.json
        const dataFilePath = path.resolve(process.cwd(), 'scripts/blogs_data.json');
        fs.writeFileSync(dataFilePath, JSON.stringify(mongoPosts, null, 2), 'utf-8');
        console.log(`💾 Saved MongoDB blogs backup to ${dataFilePath}`);

        // Transform posts for Supabase
        const transformedPosts = mongoPosts.map((blog: any) => {
            return {
                mongo_id: blog._id ? blog._id.toString() : null,
                title: blog.title,
                slug: blog.slug,
                excerpt: blog.excerpt,
                content: blog.content,
                featured_image: blog.featuredImage,
                category: blog.category || 'Real Estate',
                status: blog.status || 'draft',
                author_id: blog.authorId ? blog.authorId.toString() : null,
                published_at: blog.publishedAt ? new Date(blog.publishedAt).toISOString() : null,
                created_at: blog.createdAt ? new Date(blog.createdAt).toISOString() : new Date().toISOString(),
                updated_at: blog.updatedAt ? new Date(blog.updatedAt).toISOString() : new Date().toISOString()
            };
        });

        console.log('Fetching existing blog post IDs from Supabase...');
        const { data: existingPosts, error: existingError } = await supabase
            .from('blogposts')
            .select('mongo_id');

        if (existingError) {
            console.error('❌ Error fetching existing posts:', existingError.message);
            await mongoose.disconnect();
            return;
        }

        const existingMongoIds = new Set(existingPosts.map((p: any) => p.mongo_id).filter(Boolean));
        console.log(`📊 Found ${existingMongoIds.size} blog posts already in Supabase`);

        const postsToSync = transformedPosts.filter(p => !existingMongoIds.has(p.mongo_id));
        console.log(`🔄 Only ${postsToSync.length} blog posts need to be synced`);

        if (postsToSync.length === 0) {
            console.log('✅ All blog posts are already synced!');
            await mongoose.disconnect();
            return;
        }

        console.log(`Syncing ${postsToSync.length} unsynced blog posts to Supabase in batches...`);

        const BATCH_SIZE = 1;
        let successCount = 0;
        let hasError = false;

        const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

        for (let i = 0; i < postsToSync.length; i += BATCH_SIZE) {
            const batch = postsToSync.slice(i, i + BATCH_SIZE);
            const { error } = await supabase.from('blogposts').upsert(batch, {
                onConflict: 'mongo_id',
                ignoreDuplicates: false
            });

            if (error) {
                console.error(`❌ Error uploading batch starting at index ${i}:`, error ? JSON.stringify(error) : 'Unknown Error');
                hasError = true;
            } else {
                successCount += batch.length;
                console.log(`  ✅ Synced batch: items ${i + 1} to ${Math.min(i + BATCH_SIZE, postsToSync.length)}`);
            }

            // Introduce 500ms delay to prevent rate limits
            await sleep(500);
        }

        if (hasError) {
            console.warn(`⚠️ Completed migration with some errors. Total synced this run: ${successCount}/${postsToSync.length}`);
        } else {
            console.log(`✅ Successfully migrated all ${successCount} unsynced blog posts to Supabase!`);
        }

    } catch (e) {
        console.error('❌ Migration failed:', e);
    } finally {
        await mongoose.disconnect();
        console.log('🔌 Disconnected from MongoDB');
    }
}

migrateBlogs();
