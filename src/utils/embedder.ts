import { pipeline } from "@huggingface/transformers";


export const getEmbedder = async () => {
    let embedder: any;
    if (!embedder) {
        embedder = await pipeline("feature-extraction", "nomic-ai/nomic-embed-text-v1.5", {
            device: "cpu", // Change to "webgpu" if you have a compatible GPU
        });
    }
    return embedder;
};
