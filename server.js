require('dotenv').config();

const express = require('express');
const { MongoClient } = require('mongodb');
const cors = require('cors');
const path = require('path');
const fs = require('fs').promises;
const http = require('http');
const socketIo = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public'))); // ✅ Serve frontend

// MongoDB connection
const MONGODB_URI = process.env.MONGODB_URI;
console.log('🔍 Using MongoDB URI:', MONGODB_URI ? 'Environment variable loaded' : 'Environment variable NOT loaded');

let db;

async function connectToDatabase() {
  try {
    if (!MONGODB_URI) throw new Error('MONGODB_URI environment variable is not set.');

    console.log('🔄 Connecting to MongoDB...');
    const client = new MongoClient(MONGODB_URI);
    await client.connect();
    db = client.db('whatsapp');
    console.log('✅ Connected to MongoDB and ping successful');
    await db.admin().ping();
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
  }
}

// Webhook payload processing
async function processPayload(payload) {
  try {
    if (payload.entry?.[0]?.changes) {
      for (const change of payload.entry[0].changes) {
        if (change.value?.messages) {
          for (const message of change.value.messages) {
            const messageDoc = {
              id: message.id,
              from: message.from,
              timestamp: new Date(parseInt(message.timestamp) * 1000),
              type: message.type,
              text: message.text?.body || '',
              status: 'received',
              direction: 'incoming',
              contact_name: change.value.contacts?.[0]?.profile?.name || message.from,
              wa_id: message.from
            };

            await db.collection('processed_messages').updateOne(
              { id: message.id },
              { $set: messageDoc },
              { upsert: true }
            );

            io.emit('new_message', messageDoc);
          }
        }

        if (change.value?.statuses) {
          for (const status of change.value.statuses) {
            const updateResult = await db.collection('processed_messages').updateOne(
              { id: status.id },
              { $set: { status: status.status } }
            );

            if (updateResult.modifiedCount > 0) {
              io.emit('status_update', { id: status.id, status: status.status });
            }
          }
        }
      }
    }
  } catch (error) {
    console.error('Error processing payload:', error);
  }
}

// API routes
app.post('/webhook', async (req, res) => {
  await processPayload(req.body);
  res.status(200).json({ status: 'success' });
});

app.get('/api/conversations', async (req, res) => {
  try {
    const conversations = await db.collection('processed_messages').aggregate([
      { $sort: { timestamp: -1 } },
      {
        $group: {
          _id: '$wa_id',
          lastMessage: { $first: '$$ROOT' },
          messageCount: { $sum: 1 }
        }
      },
      {
        $project: {
          wa_id: '$_id',
          contact_name: '$lastMessage.contact_name',
          last_message: '$lastMessage.text',
          last_timestamp: '$lastMessage.timestamp',
          messageCount: 1
        }
      },
      { $sort: { last_timestamp: -1 } }
    ]).toArray();

    res.json(conversations);
  } catch (error) {
    console.error('Error fetching conversations:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/messages/:wa_id', async (req, res) => {
  try {
    const { wa_id } = req.params;
    const messages = await db.collection('processed_messages')
      .find({ wa_id })
      .sort({ timestamp: 1 })
      .toArray();

    res.json(messages);
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/send-message', async (req, res) => {
  try {
    const { wa_id, text, contact_name } = req.body;

    const messageDoc = {
      id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      from: 'demo_sender',
      to: wa_id,
      timestamp: new Date(),
      type: 'text',
      text: text,
      status: 'sent',
      direction: 'outgoing',
      contact_name: contact_name || wa_id,
      wa_id: wa_id
    };

    await db.collection('processed_messages').insertOne(messageDoc);
    io.emit('new_message', messageDoc);

    res.json({ status: 'success', message: messageDoc });
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/load-sample-data', async (req, res) => {
  try {
    const sampleMessages = [
      {
        id: 'msg_001',
        from: '919876543210',
        timestamp: new Date(Date.now() - 3600000),
        type: 'text',
        text: 'Hello! How are you doing today?',
        status: 'read',
        direction: 'incoming',
        contact_name: 'John Doe',
        wa_id: '919876543210'
      },
      {
        id: 'msg_002',
        from: '919876543210',
        timestamp: new Date(Date.now() - 1800000),
        type: 'text',
        text: 'Are we still meeting tomorrow?',
        status: 'delivered',
        direction: 'incoming',
        contact_name: 'John Doe',
        wa_id: '919876543210'
      },
      {
        id: 'msg_003',
        from: '918765432109',
        timestamp: new Date(Date.now() - 900000),
        type: 'text',
        text: 'Thanks for the document!',
        status: 'sent',
        direction: 'incoming',
        contact_name: 'Jane Smith',
        wa_id: '918765432109'
      }
    ];

    for (const message of sampleMessages) {
      await db.collection('processed_messages').updateOne(
        { id: message.id },
        { $set: message },
        { upsert: true }
      );
    }

    res.json({ status: 'success', message: 'Sample data loaded' });
  } catch (error) {
    console.error('Error loading sample data:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// WebSocket logic
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Fallback route to serve index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
const PORT = process.env.PORT || 3000;
async function startServer() {
  await connectToDatabase();
  server.listen(PORT, () => {
    console.log(`🚀 Server running at http://localhost:${PORT}`);
  });
}
startServer();
