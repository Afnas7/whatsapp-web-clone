const fs = require('fs').promises;
const path = require('path');
const { MongoClient } = require('mongodb');

// MongoDB connection string - Replace with your actual connection string
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://your-connection-string';

class WebhookProcessor {
    constructor() {
        this.client = null;
        this.db = null;
    }

    async connect() {
        try {
            this.client = new MongoClient(MONGODB_URI);
            await this.client.connect();
            this.db = this.client.db('whatsapp');
            console.log('Connected to MongoDB');
        } catch (error) {
            console.error('MongoDB connection error:', error);
            throw error;
        }
    }

    async disconnect() {
        if (this.client) {
            await this.client.close();
            console.log('Disconnected from MongoDB');
        }
    }

    async processPayloadFile(filePath) {
        try {
            const fileContent = await fs.readFile(filePath, 'utf8');
            const payload = JSON.parse(fileContent);
            
            console.log(`Processing file: ${path.basename(filePath)}`);
            await this.processPayload(payload);
            
        } catch (error) {
            console.error(`Error processing file ${filePath}:`, error);
        }
    }

    async processPayload(payload) {
        try {
            // Handle WhatsApp Business API webhook format
            if (payload.entry && payload.entry[0] && payload.entry[0].changes) {
                for (const change of payload.entry[0].changes) {
                    
                    // Process incoming messages
                    if (change.value && change.value.messages) {
                        await this.processMessages(change.value.messages, change.value.contacts);
                    }

                    // Process status updates
                    if (change.value && change.value.statuses) {
                        await this.processStatuses(change.value.statuses);
                    }
                }
            }
        } catch (error) {
            console.error('Error processing payload:', error);
        }
    }

    async processMessages(messages, contacts) {
        for (const message of messages) {
            try {
                // Find contact info
                const contact = contacts ? contacts.find(c => c.wa_id === message.from) : null;
                const contactName = contact ? contact.profile.name : message.from;

                const messageDoc = {
                    id: message.id,
                    from: message.from,
                    timestamp: new Date(parseInt(message.timestamp) * 1000),
                    type: message.type,
                    text: this.extractMessageText(message),
                    status: 'received',
                    direction: 'incoming',
                    contact_name: contactName,
                    wa_id: message.from,
                    raw_message: message // Store original for reference
                };

                // Insert or update message
                await this.db.collection('processed_messages').updateOne(
                    { id: message.id },
                    { $set: messageDoc },
                    { upsert: true }
                );

                console.log(`✓ Processed message ${message.id} from ${contactName}`);

            } catch (error) {
                console.error(`Error processing message ${message.id}:`, error);
            }
        }
    }

    async processStatuses(statuses) {
        for (const status of statuses) {
            try {
                // Update message status using either id or meta_msg_id
                const updateQuery = status.id ? { id: status.id } : { meta_msg_id: status.id };
                
                const updateResult = await this.db.collection('processed_messages').updateOne(
                    updateQuery,
                    { 
                        $set: { 
                            status: status.status,
                            status_timestamp: new Date(parseInt(status.timestamp) * 1000)
                        } 
                    }
                );

                if (updateResult.modifiedCount > 0) {
                    console.log(`✓ Updated status for message ${status.id} to ${status.status}`);
                } else {
                    console.log(`⚠ No message found to update status for ID: ${status.id}`);
                }

            } catch (error) {
                console.error(`Error updating status for ${status.id}:`, error);
            }
        }
    }

    extractMessageText(message) {
        switch (message.type) {
            case 'text':
                return message.text ? message.text.body : '';
            case 'image':
                return message.image ? (message.image.caption || '[Image]') : '[Image]';
            case 'audio':
                return '[Audio Message]';
            case 'video':
                return message.video ? (message.video.caption || '[Video]') : '[Video]';
            case 'document':
                return message.document ? `[Document: ${message.document.filename || 'Unknown'}]` : '[Document]';
            case 'location':
                return '[Location]';
            case 'contacts':
                return '[Contact]';
            case 'sticker':
                return '[Sticker]';
            default:
                return `[${message.type || 'Unknown'} message]`;
        }
    }

    async processDirectory(directoryPath) {
        try {
            const files = await fs.readdir(directoryPath);
            const jsonFiles = files.filter(file => file.endsWith('.json'));

            console.log(`Found ${jsonFiles.length} JSON files to process`);

            for (const file of jsonFiles) {
                const filePath = path.join(directoryPath, file);
                await this.processPayloadFile(filePath);
            }

        } catch (error) {
            console.error('Error reading directory:', error);
        }
    }

    async generateSampleData() {
        // Generate sample webhook payloads for testing
        const samplePayloads = [
            {
                // Incoming message payload
                entry: [{
                    changes: [{
                        value: {
                            messaging_product: "whatsapp",
                            metadata: {
                                display_phone_number: "15550559999",
                                phone_number_id: "123456789"
                            },
                            contacts: [{
                                profile: { name: "John Doe" },
                                wa_id: "919876543210"
                            }],
                            messages: [{
                                from: "919876543210",
                                id: "wamid.HBgNOTE2MzYwNzM5NDQyFQIAERgSRDFF",
                                timestamp: Math.floor(Date.now() / 1000) - 3600,
                                text: { body: "Hello! How are you doing today?" },
                                type: "text"
                            }]
                        }
                    }]
                }]
            },
            {
                // Status update payload
                entry: [{
                    changes: [{
                        value: {
                            messaging_product: "whatsapp",
                            metadata: {
                                display_phone_number: "15550559999",
                                phone_number_id: "123456789"
                            },
                            statuses: [{
                                id: "wamid.HBgNOTE2MzYwNzM5NDQyFQIAERgSRDFF",
                                status: "delivered",
                                timestamp: Math.floor(Date.now() / 1000) - 3500,
                                recipient_id: "919876543210"
                            }]
                        }
                    }]
                }]
            },
            {
                // Another message
                entry: [{
                    changes: [{
                        value: {
                            messaging_product: "whatsapp",
                            metadata: {
                                display_phone_number: "15550559999",
                                phone_number_id: "123456789"
                            },
                            contacts: [{
                                profile: { name: "Jane Smith" },
                                wa_id: "918765432109"
                            }],
                            messages: [{
                                from: "918765432109",
                                id: "wamid.HBgNOTE2MzYwNzM5NDQyFQIAERgSRDFG",
                                timestamp: Math.floor(Date.now() / 1000) - 1800,
                                text: { body: "Thanks for the document! It was very helpful." },
                                type: "text"
                            }]
                        }
                    }]
                }]
            }
        ];

        for (let i = 0; i < samplePayloads.length; i++) {
            await this.processPayload(samplePayloads[i]);
        }

        console.log('✓ Sample data generated and processed');
    }
}

// Main execution
async function main() {
    const processor = new WebhookProcessor();
    
    try {
        await processor.connect();

        // Check command line arguments
        const args = process.argv.slice(2);
        
        if (args.length === 0) {
            console.log('Usage:');
            console.log('  node webhook-processor.js <directory_path>  # Process JSON files from directory');
            console.log('  node webhook-processor.js --sample          # Generate sample data');
            return;
        }

        if (args[0] === '--sample') {
            await processor.generateSampleData();
        } else {
            const directoryPath = args[0];
            
            // Check if directory exists
            try {
                await fs.access(directoryPath);
                await processor.processDirectory(directoryPath);
            } catch (error) {
                console.error(`Directory not found: ${directoryPath}`);
                console.log('Creating sample data instead...');
                await processor.generateSampleData();
            }
        }

        console.log('Processing completed successfully!');

    } catch (error) {
        console.error('Processing failed:', error);
    } finally {
        await processor.disconnect();
    }
}

// Export for use as module
module.exports = WebhookProcessor;

// Run if called directly
if (require.main === module) {
    main();
}