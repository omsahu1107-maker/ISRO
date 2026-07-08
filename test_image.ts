import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config();

const key = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({ apiKey: key });

async function run() {
  try {
    console.log("Generating test image...");
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: "A red glowing satellite in deep space",
      config: {
        responseModalities: ["IMAGE"],
      },
    });

    let imageBase64 = "";
    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          imageBase64 = part.inlineData.data;
          break;
        }
      }
    }

    if (imageBase64) {
      console.log("Success! Image generated. Base64 length:", imageBase64.length);
    } else {
      console.log("Response parts:", JSON.stringify(response.candidates?.[0]?.content?.parts, null, 2));
    }
  } catch (error) {
    console.error("Error during image generation test:", error);
  }
}

run();
