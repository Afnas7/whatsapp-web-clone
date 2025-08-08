require('dotenv').config();
const { MongoClient } = require('mongodb');

// Your actual webhook data
const webhookData = [
  // Conversation 1 - Ravi Kumar
  {
    "payload_type": "whatsapp_webhook",
    "_id": "conv1-msg1-user",
    "metaData": {
      "entry": [{
        "changes": [{
          "field": "messages",
          "value": {
            "contacts": [{
              "profile": { "name": "Ravi Kumar" },
              "wa_id": "919937320320"
            }],
            "messages": [{
              "from": "919937320320",
              "id": "wamid.HBgMOTE5OTY3NTc4NzIwFQIAEhggMTIzQURFRjEyMzQ1Njc4OTA=",
              "timestamp": "1754400000",
              "text": { "body": "Hi, I'd like to know more about your services." },
              "type": "text"
            }],
            "messaging_product": "whatsapp",
            "metadata": {
              "display_phone_number": "918329446654",
              "phone_number_id": "629305560276479"
            }
          }
        }],
        "id": "30164062719905277"
      }],
      "gs_app_id": "conv1-app",
      "object": "whatsapp_business_account"
    },
    "createdAt": "2025-08-06 12:00:00",
    "startedAt": "2025-08-06 12:00:00",
    "completedAt": "2025-08-06 12:00:01",
    "executed": true
  },

  // Conversation 1 - Reply
  {
    "payload_type": "whatsapp_webhook",
    "_id": "conv1-msg2-api",
    "metaData": {
      "entry": [{
        "changes": [{
          "field": "messages",
          "value": {
            "messaging_product": "whatsapp",
            "metadata": {
              "display_phone_number": "918329446654",
              "phone_number_id": "629305560276479"
            },
            "contacts": [{
              "profile": { "name": "Ravi Kumar" },
              "wa_id": "919937320320"
            }],
            "messages": [{
              "from": "918329446654",
              "id": "wamid.HBgMOTE5OTY3NTc4NzIwFQIAEhggNDc4NzZBQ0YxMjdCQ0VFOTk2NzA3MTI4RkZCNjYyMjc=",
              "timestamp": "1754400020",
              "text": { "body": "Hi Ravi! Sure, I'd be happy to help you with that. Could you tell me what you're looking for?" },
              "type": "text"
            }]
          }
        }],
        "id": "30164062719905278"
      }],
      "gs_app_id": "conv1-app",
      "object": "whatsapp_business_account"
    },
    "createdAt": "2025-08-06 12:00:20",
    "startedAt": "2025-08-06 12:00:20",
    "completedAt": "2025-08-06 12:00:21",
    "executed": true
  },

  // Conversation 2 - Neha Joshi
  {
    "payload_type": "whatsapp_webhook",
    "_id": "conv2-msg1-user",
    "metaData": {
      "entry": [{
        "changes": [{
          "field": "messages",
          "value": {
            "contacts": [{
              "profile": { "name": "Neha Joshi" },
              "wa_id": "929967673820"
            }],
            "messages": [{
              "from": "929967673820",
              "id": "wamid.HBgMOTI5OTY3NjczODIwFQIAEhggQ0FBQkNERUYwMDFGRjEyMzQ1NkZGQTk5RTJCM0I2NzY=",
              "timestamp": "1754401000",
              "text": { "body": "Hi, I saw your ad. Can you share more details?" },
              "type": "text"
            }],
            "messaging_product": "whatsapp",
            "metadata": {
              "display_phone_number": "918329446654",
              "phone_number_id": "629305560276479"
            }
          }
        }],
        "id": "30164062719905279"
      }],
      "gs_app_id": "conv2-app",
      "object": "whatsapp_business_account"
    },
    "createdAt": "2025-08-06 12:16:40",
    "startedAt": "2025-08-06 12:16:40",
    "completedAt": "2025-08-06 12:16:41",
    "executed": true
  },

  // Conversation 2 - Reply
  {
    "payload_type": "whatsapp_webhook",
    "_id": "conv2-msg2-api",
    "metaData": {
      "entry": [{
        "changes": [{
          "field": "messages",
          "value": {
            "messaging_product": "whatsapp",
            "metadata": {
              "display_phone_number": "918329446654",
              "phone_number_id": "629305560276479"
            },
            "contacts": [{
              "profile": { "name": "Neha Joshi" },
              "wa_id": "929967673820"
            }],
            "messages": [{
              "from": "918329446654",
              "id": "wamid.HBgMOTI5OTY3NjczODIwFQIAEhggM0RFNDkxRjEwNDhDQzgwMzk3NzA1ODc1RkU3QzI0MzU=",
              "timestamp": "1754401030",
              "text": { "body": "Hi Neha! Absolutely. We offer curated home decor pieces—are you looking for nameplates, wall art, or something else?" },
              "type": "text"
            }]
          }
        }],
        "id": "30164062719905280"
      }],
      "gs_app_id": "conv2-app",
      "object": "whatsapp_business_account"
    },
    "createdAt": "2025-08-06 12:17:10",
    "startedAt": "2025-08-06 12:17:10",
    "completedAt": "2025-08-06 12:17:11",
    "executed": true
  }
];

async function processYourWebhookData() {
  const MONGODB_URI = process.env.MONGODB_URI;
  
  if (!MONGODB_URI || MONGODB_URI.includes('your-connection-string')) {
    console.error('❌ Please set your actual MongoDB connection string in .env file');
    return;
  }

  let client;
  try {
    console.log('🔄 Connecting to MongoDB...');
    client = new MongoClient(MONGODB_URI);
    await client.connect();
    const db = client.db('whatsapp');
    
    console.log('✅ Connected to MongoDB');
    console.log('🔄 Processing your webhook data...');

    // Process all webhook messages
    for (const payload of webhookData) {
      await processPayload(db, payload);
    }

    // Get statistics
    const messageCount = await db.collection('processed_messages').countDocuments();
    console.log(`\n📊 Processing Complete:`);
    console.log(`   Messages processed: ${messageCount}`);
    
    // Show conversations
    const conversations = await db.collection('processed_messages').aggregate([
      { $sort: { timestamp: -1 } },
      { $group: {
          _id: '$wa_id',
          contact_name: { $first: '$contact_name' },
          messageCount: { $sum: 1 },
          lastMessage: { $first: '$text' }
        }
      }
    ]).toArray();
    
    console.log(`\n💬 Conversations found:`);
    conversations.forEach(conv => {
      console.log(`   ${conv.contact_name} (+${conv._id}): ${conv.messageCount} messages`);
    });
    
    console.log('\n🎉 Your WhatsApp data is now ready!');
    console.log('💡 Run "npm start" to launch your WhatsApp web clone');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    if (client) {
      await client.close();
    }
  }
}

async function processPayload(db, payload) {
  try {
    if (payload.metaData?.entry?.[0]?.changes) {
      for (const change of payload.metaData.entry[0].changes) {

        // ✅ Process messages
        if (change.value?.messages) {
          for (const message of change.value.messages) {
            const contact = change.value.contacts?.find(c => c.wa_id === message.from);
            const contactName = contact?.profile?.name || message.from;
            
            // If from business number, it's outgoing
            const isOutgoing = message.from === change.value.metadata?.display_phone_number;
            const wa_id = isOutgoing ? 
              change.value.contacts?.[0]?.wa_id || 'unknown' : 
              message.from;

            const messageDoc = {
              id: message.id,
              from: message.from,
              to: change.value.metadata?.display_phone_number,
              timestamp: new Date(parseInt(message.timestamp) * 1000),
              type: message.type,
              text: message.text?.body || '',
              status: 'received',
              direction: isOutgoing ? 'outgoing' : 'incoming',
              contact_name: contactName,
              wa_id: wa_id
            };

            await db.collection('processed_messages').updateOne(
              { id: message.id },
              { $set: messageDoc },
              { upsert: true }
            );

            console.log(`✓ Processed ${isOutgoing ? 'outgoing' : 'incoming'} message: ${contactName}`);
          }
        }

        // ✅ Process statuses
        if (change.value?.statuses) {
          for (const status of change.value.statuses) {
            const updateQuery = { id: status.id };

            const updateResult = await db.collection('processed_messages').updateOne(
              updateQuery,
              { 
                $set: { 
                  status: status.status,
                  status_timestamp: new Date(parseInt(status.timestamp) * 1000)
                } 
              }
            );

            if (updateResult.modifiedCount > 0) {
              console.log(`✓ Updated status for ${status.id} → ${status.status}`);
            } else {
              console.log(`⚠ No matching message found for status update: ${status.id}`);
            }
          }
        }

      }
    }
  } catch (error) {
    console.error('Error processing payload:', error);
  }
}


// Run the processing
processYourWebhookData();