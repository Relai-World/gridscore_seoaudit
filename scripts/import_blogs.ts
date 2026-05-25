
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

// Load environment variables
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
    console.error('❌ Missing environment variables (SUPABASE_URL, SUPABASE_KEY)');
    process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

interface MongoBlogPost {
    _id: { $oid: string } | string;
    title: string;
    slug: string;
    excerpt?: string;
    content?: string;
    featuredImage?: string | null;
    category?: string;
    status?: string;
    authorId?: { $oid: string } | string;
    publishedAt?: { $date: string } | string;
    createdAt?: { $date: string } | string;
    updatedAt?: { $date: string } | string;
    __v?: number;
}

async function importBlogs() {
    const dataFilePath = path.resolve(process.cwd(), 'scripts/blogs_data.json');

    console.log(`🚀 Starting blog import from ${dataFilePath}...`);

    if (!fs.existsSync(dataFilePath)) {
        console.error('❌ Data file not found! Please save your JSON data to scripts/blogs_data.json');
        process.exit(1);
    }

    try {
        const fileContent = fs.readFileSync(dataFilePath, 'utf-8');
        let blogs: MongoBlogPost[] = JSON.parse(fileContent);

        // Handle case where input might be a single object instead of array
        if (!Array.isArray(blogs)) {
            blogs = [blogs];
        }

        console.log(`Found ${blogs.length} blog posts to process.`);

        const BATCH_SIZE = 50;
        let successCount = 0;
        let errorCount = 0;

        for (let i = 0; i < blogs.length; i += BATCH_SIZE) {
            const batch = blogs.slice(i, i + BATCH_SIZE);

            const transformedBatch = batch.map(blog => {
                // Helper to extract OID
                const getOid = (id: any) => (id && typeof id === 'object' && id.$oid) ? id.$oid : id;
                // Helper to extract Date
                const getDate = (date: any) => (date && typeof date === 'object' && date.$date) ? date.$date : date;

                return {
                    mongo_id: getOid(blog._id),
                    title: blog.title,
                    slug: blog.slug,
                    excerpt: blog.excerpt,
                    content: blog.content,
                    featured_image: blog.featuredImage,
                    category: blog.category,
                    status: blog.status || 'draft',
                    author_id: getOid(blog.authorId),
                    published_at: getDate(blog.publishedAt),
                    created_at: getDate(blog.createdAt) || new Date().toISOString(),
                    updated_at: getDate(blog.updatedAt) || new Date().toISOString()
                };
            });

            const { error } = await supabase.from('blogposts').upsert(transformedBatch, {
                onConflict: 'mongo_id',
                ignoreDuplicates: false
            });

            if (error) {
                console.error(`❌ Batch error (items ${i + 1}-${i + batch.length}):`, error.message);
                errorCount += batch.length;
            } else {
                console.log(`✅ Processed batch (items ${i + 1}-${i + batch.length})`);
                successCount += transformedBatch.length;
            }
        }

        console.log('\n🏁 Import Complete');
        console.log(`✅ Successfully imported: ${successCount}`);
        console.log(`❌ Failed: ${errorCount}`);

    } catch (parseError) {
        console.error('❌ Error parsing JSON file:', parseError);
    }
}

importBlogs();
