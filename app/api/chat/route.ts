import { DataAPIClient } from '@datastax/astra-db-ts';
import { streamText } from 'ai';
import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import { getEmbedder } from '@/src/utils/embedder';


const {ASTRA_DB_NAMESPACE,
ASTRA_DB_COLLECTION,
ASTRA_DB_API_ENDPOINT,
ASTRA_DB_APPLICATION_TOKEN,
OPENROUTER_API_KEY} = process.env

const openrouter = createOpenRouter({
  apiKey: OPENROUTER_API_KEY 
});

const client = new DataAPIClient(ASTRA_DB_APPLICATION_TOKEN)

const db = client.db(ASTRA_DB_API_ENDPOINT,{keyspace:ASTRA_DB_NAMESPACE})

export async function POST (req: Request) {
    try {
        const body = await req.json();
        console.log('Received request body:', JSON.stringify(body, null, 2));
        
        let rawMessages = body.messages || [];
        
        if (!rawMessages || rawMessages.length === 0) {
            return new Response("No messages provided", { status: 400 });
        }
        
        // Transform messages from parts format to simple content format
        const messages = rawMessages.map((msg: any) => {
            // If message has parts array, extract text content
            if (msg.parts && Array.isArray(msg.parts)) {
                const textContent = msg.parts
                    .filter((part: any) => part.type === 'text')
                    .map((part: any) => part.text)
                    .join('');
                return {
                    role: msg.role,
                    content: textContent
                };
            }
            // Otherwise return as-is
            return {
                role: msg.role,
                content: msg.content || ''
            };
        });
        
        console.log('Transformed messages:', messages.length);
        
        // Get the last user message for embedding
        const lastMessage = messages[messages.length - 1];
        const latestMessageText = lastMessage.content || "";
        
        console.log('Latest message text:', latestMessageText);

        const generateEmbedding = await getEmbedder();
        const output = await generateEmbedding(`search_query: ${latestMessageText}`, {
            pooling: "mean",
            normalize: true,
        });

        console.log('Generated embedding, searching database...');

        const collection = await db.collection(ASTRA_DB_COLLECTION);
        const cursor = collection.find(null, {
            sort: { $vector: Array.from(output.data) },
            limit: 10
        });
        
        const documents = await cursor.toArray();
        console.log('Found documents:', documents.length);
        // console.log('this are the documents', documents )
        const docContext = documents.map(doc => doc.text).join('\n\n');

        console.log('Streaming response...');

        const result = await streamText({
            model: openrouter("mistralai/mixtral-8x7b-instruct"),
            messages: [
                {
                    role: "system",
                    content: `You are a Formula 1 expert. Use the following context to answer questions accurately:\n\n${docContext}`
                },
                ...messages
            ],
            
        });

        return result.toUIMessageStreamResponse();
    } catch (err) {
        console.error(err);
        return new Response("Internal Error", { status: 500 });
    }
}