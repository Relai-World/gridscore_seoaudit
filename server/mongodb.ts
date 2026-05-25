import mongoose from 'mongoose';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// MongoDB connection string
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://subscriptions:Subcribe%40Mongodb@cluster0.vynzql2.mongodb.net/Relai?retryWrites=true&w=majority&appName=Cluster0';
console.log('MONGODB_URI:', MONGODB_URI);

// MongoDB connection options - Optimized for higher concurrent users
const options = {
  maxPoolSize: 20, // Moderate pool size
  minPoolSize: 5,  // Maintain minimum 5 connections
  maxIdleTimeMS: 30000,
  serverSelectionTimeoutMS: 30000, // Increase to 30s
  socketTimeoutMS: 60000, // Increase to 60s
  heartbeatFrequencyMS: 10000,
  family: 4 // Use IPv4
};

// Connect to MongoDB
export async function connectToMongoDB() {
  try {
    await mongoose.connect(MONGODB_URI, options);
    console.log('✅ Successfully connected to MongoDB');
  } catch (error) {
    console.error('❌ Failed to connect to MongoDB:', error);
    throw error;
  }
}

// Disconnect from MongoDB
export async function disconnectFromMongoDB() {
  try {
    await mongoose.disconnect();
    console.log('✅ Disconnected from MongoDB');
  } catch (error) {
    console.error('❌ Error disconnecting from MongoDB:', error);
  }
}

// Export mongoose instance
export { mongoose };

// Test connection function
export async function testMongoDBConnection() {
  try {
    await connectToMongoDB();
    console.log('MongoDB connection test successful');
    return true;
  } catch (error) {
    console.error('MongoDB connection test failed:', error);
    return false;
  } finally {
    await disconnectFromMongoDB();
  }
} 