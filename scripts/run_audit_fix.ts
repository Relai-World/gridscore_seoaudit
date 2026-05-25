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

console.log(`📡 Connecting to DB: ${dbUrl.replace(/:[^:@]+@/, ':****@')}`);

const sql = postgres(dbUrl, {
    ssl: { rejectUnauthorized: false },
    connect_timeout: 10
});

async function runAuditFix() {
    const scriptPath = path.resolve(process.cwd(), 'scripts/unified_table_audit_fix.sql');

    if (!fs.existsSync(scriptPath)) {
        console.error(`❌ SQL file not found at: ${scriptPath}`);
        process.exit(1);
    }

    console.log(`🚀 Running Unified Table Audit Fix from: ${scriptPath}`);
    const sqlContent = fs.readFileSync(scriptPath, 'utf-8');

    try {
        // Run as a single transaction block
        await sql.begin(async (sql) => {
            await sql.unsafe(sqlContent);
        });

        console.log('✅ Audit fixes applied successfully!');
    } catch (error) {
        console.error('❌ Audit fixes failed:', error);
        process.exit(1);
    } finally {
        await sql.end();
    }
}

runAuditFix();
