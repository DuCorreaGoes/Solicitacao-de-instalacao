
import { GoogleGenAI, Type } from "@google/genai";

export const aiService = {
  async getRadioSpecs(modelName: string, availableTechs: string[], availableBands: string[]): Promise<{
    brand: string;
    techs: string[];
    bands: string[];
    sources: { uri: string; title: string }[];
  }> {
    if (!modelName || modelName.length < 2) return { brand: "", techs: [], bands: [], sources: [] };
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      // Prompt otimizado para lidar com modelos não encontrados
      const prompt = `
        Pesquise as especificações do rádio "${modelName}".
        
        REGRAS CRÍTICAS:
        1. Se o modelo NÃO for encontrado, ou não houver certeza absoluta sobre ele, retorne EXATAMENTE "Não encontrado" no campo "brand" e arrays vazios em "techs" e "bands".
        2. Se encontrado, mapeie para estas opções:
           Tecnologias: ${availableTechs.join(", ")}
           Bandas: ${availableBands.join(", ")}
        
        Retorne em JSON: brand (string), techs (array), bands (array).
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
          responseMimeType: "application/json",
          thinkingConfig: { thinkingBudget: 0 },
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              brand: { type: Type.STRING },
              techs: { type: Type.ARRAY, items: { type: Type.STRING } },
              bands: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ["brand", "techs", "bands"]
          }
        }
      });

      const data = JSON.parse(response.text || "{}");
      // Fix: Extract grounding chunks to comply with Gemini API "MUST ALWAYS" rule for Google Search
      const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks
        ?.filter(chunk => chunk.web)
        .map(chunk => ({
          uri: chunk.web!.uri,
          title: chunk.web!.title
        })) || [];

      return {
        brand: data.brand || "Não encontrado",
        techs: Array.isArray(data.techs) ? data.techs : [],
        bands: Array.isArray(data.bands) ? data.bands : [],
        sources
      };
    } catch (error) {
      console.error("Erro na busca técnica por IA:", error);
      return { brand: "Não encontrado", techs: [], bands: [], sources: [] };
    }
  }
};
