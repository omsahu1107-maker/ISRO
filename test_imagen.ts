import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config();

const key = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({ apiKey: key });

async function run() {
  try {
    console.log("Generating image with imagen-3.0-generate-002...");
    const response = await ai.models.generateImages({
      model: "imagen-3.0-generate-002",
      prompt: "A red glowing satellite in deep space",
    });

    if (response.generatedImages?.[0]?.image?.imageBytes) {
      console.log("Success! Image generated with Imagen. Bytes length:", response.generatedImages[0].image.imageBytes.length);
    } else {
      console.log("Response:", JSON.stringify(response, null, 2));
    }
  } catch (error) {
    console.error("Error during Imagen generation test:", error);
  }
}

run();
