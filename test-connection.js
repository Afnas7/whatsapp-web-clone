require('dotenv').config();
const { MongoClient } = require('mongodb');

async function testConnection() {
    const MONGODB_URI = process.env.MONGODB_URI;
    
    console.log('🔍 Testing MongoDB connection...');
    console.log('📍 URI loaded:', MONGODB_URI ? 'YES' : 'NO');
    
    if (!MONGODB_URI) {
        console.error('❌ MONGODB_URI not found in .env file');
        console.log('💡 Make sure you have a .env file with MONGODB_URI=your_connection_string');
        return;
    }
    
    if (MONGODB_URI.includes('your-connection-string') || MONGODB_URI.includes('username:password')) {
        console.error('❌ Please replace the placeholder MongoDB URI with your actual connection string');
        console.log('💡 Get your connection string from MongoDB Atlas dashboard');
        return;
    }
    
    try {
        console.log('🔄 Attempting to connect...');
        const client = new MongoClient(MONGODB_URI);
        await client.connect();
        
        console.log('✅ Connected successfully!');
        
        // Test database operations
        const db = client.db('whatsapp');
        await db.admin().ping();
        console.log('✅ Database ping successful!');
        
        // List collections
        const collections = await db.listCollections().toArray();
        console.log(`📊 Found ${collections.length} collections in database`);
        
        await client.close();
        console.log('✅ Connection test completed successfully!');
        console.log('💡 You can now run: node process-your-data.js');
        
    } catch (error) {
        console.error('❌ Connection failed:', error.message);
        console.log('\n🔧 Troubleshooting:');
        console.log('1. Check your username/password in the connection string');
        console.log('2. Make sure your IP is whitelisted in MongoDB Atlas');
        console.log('3. Verify the cluster name is correct');
        console.log('4. Try allowing access from anywhere (0.0.0.0/0) temporarily');
    }
}

testConnection();