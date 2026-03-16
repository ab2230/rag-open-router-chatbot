import { DataAPIClient } from '@datastax/astra-db-ts';
import { PuppeteerWebBaseLoader } from "@langchain/community/document_loaders/web/puppeteer";
import { pipeline } from "@huggingface/transformers";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

import 'dotenv/config';
import { getEmbedder } from '../utils/embedder';

type SimilarityMetric = "dot_product" | "cosine" | "euclidean"

const {ASTRA_DB_NAMESPACE,
ASTRA_DB_COLLECTION,
ASTRA_DB_API_ENDPOINT,
ASTRA_DB_APPLICATION_TOKEN} = process.env

const f1Data = [
    'https://en.wikipedia.org/wiki/Formula_One',
    'https://www.skysports.com/f1/news/12433/13516886/f1-2026-cars-how-new-regulations-fared-at-season-opening-australian-grand-prix-with-drivers-split-on-racing',
    'https://en.wikipedia.org/wiki/2025_Formula_One_World_Championship',
    'https://en.wikipedia.org/wiki/2026_Formula_One_World_Championship',
    'https://en.wikipedia.org/wiki/List_of_Formula_One_Grand_Prix_winners'
]

const client = new DataAPIClient(ASTRA_DB_APPLICATION_TOKEN)
const db = client.db(ASTRA_DB_API_ENDPOINT, { keyspace: ASTRA_DB_NAMESPACE })


const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 500,
    chunkOverlap: 100
})

const createCollection = async (similarityMetric:SimilarityMetric='dot_product') => {
    const res = await db.createCollection(ASTRA_DB_COLLECTION,{
        vector: {
            dimension: 768,
            metric: similarityMetric
        }
    })
    console.log(res);
}

const loadSampleData = async () => {
    const collection = await db.collection(ASTRA_DB_COLLECTION)
     const generateEmbedding = await getEmbedder();
    for await ( const url of f1Data ){
        const content = await scrapePage(url)
        const chunks = await splitter.splitText(content)
        for await ( const chunk of chunks){
              const output = await generateEmbedding(`search_document: ${chunk}`, {
                pooling: "mean",
                normalize: true,
            });
           const vector = Array.from(output.data);
           const res = await collection.insertOne({
            $vector:vector,
            embedding: vector,
            text:chunk
           })
           console.log("Inserted chunk:", res);
            }

    }
}

const scrapePage = async (url:string) => {
    const loader = new PuppeteerWebBaseLoader(url,{
        launchOptions:{
            headless:true
        },
        gotoOptions:{
            waitUntil:"domcontentloaded"
        },
        evaluate:
            async (page, browser) => {
                const result = await page.evaluate(()=>document.body.innerHTML)
                await browser.close()
                return result
            }
    })
    return (await loader.scrape())
            ?.replace(/<[^>]*>/g, " ")
            ?.replace(/\s+/g, " ")
            ?.trim();
}

createCollection().then(()=>loadSampleData())
