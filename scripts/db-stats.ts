
import { connectToMongoDB, disconnectFromMongoDB, db } from '../server/db';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

async function checkStats() {
    try {
        console.log('🔄 Connecting to MongoDB...');
        await connectToMongoDB();
        console.log('✅ Connected.');

        console.log('📊 Database Statistics:');

        // Check counts for all models in db object
        for (const [modelName, model] of Object.entries(db)) {
            try {
                const count = await model.countDocuments();
                console.log(`- ${modelName}: ${count} documents`);
            } catch (err: any) {
                console.log(`- ${modelName}: Error counting (${err.message || String(err)})`);
            }
        }

    } catch (error) {
        console.error('❌ Stats check failed:', error);
    } finally {
        await disconnectFromMongoDB();
        process.exit(0);
    }
}

checkStats();
