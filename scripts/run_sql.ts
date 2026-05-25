import postgres from 'postgres';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

// Load env vars
dotenv.config();

const dbUrl = process.env.DATABASE_URL;

if (!dbUrl) {
    console.error('❌ DATABASE_URL is missing in .env');
    process.exit(1);
}

const sql = postgres(dbUrl, {
    ssl: { rejectUnauthorized: false } // Required for Supabase transaction poolers usually, or direct
});

async function runMigration() {
    const scriptPath = path.resolve(process.cwd(), 'scripts/update_blogposts_seo.sql');

    if (!fs.existsSync(scriptPath)) {
        console.error(`❌ SQL file not found at: ${scriptPath}`);
        process.exit(1);
    }

    console.log(`🚀 Running SQL migration from: ${scriptPath}`);
    const sqlContent = fs.readFileSync(scriptPath, 'utf-8');

    try {
        // Splitting by semicolon might be needed if the driver doesn't support multiple statements in one call
        // postgres.js usually handles multiple statements if they are simple.
        // Let's try running as single block first.
        await sql.unsafe(sqlContent);

        console.log('✅ Migration completed successfully!');
    } catch (error) {
        console.error('❌ Migration failed:', error);
    } finally {
        await sql.end();
    }
}

runMigration();
