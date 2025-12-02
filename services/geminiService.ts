// src/services/geminiService.ts
import { GoogleGenAI } from "@google/genai";

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// --- GÜNCELLENMİŞ SES FONKSİYONU (Browser TTS) ---
// Artık ArrayBuffer değil, işlem bittiğinde Promise<void> döndürüyor
export const generateSpeech = async (text: string, voiceName: string): Promise<void> => {
  return new Promise((resolve) => {
    // Tarayıcı desteği kontrolü
    if (!('speechSynthesis' in window)) {
      console.error("Tarayıcı ses desteklemiyor");
      resolve();
      return;
    }

    // Varsa eski konuşmayı sustur
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'tr-TR'; // Türkçe
    utterance.rate = 0.9;     // Çocuklar için biraz yavaş
    utterance.pitch = 1.1;    // Biraz neşeli ton

    // Konuşma bitince Promise'i tamamla
    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();

    window.speechSynthesis.speak(utterance);
  });
};

// Video fonksiyonun aynı kalabilir (Sadece importları kontrol et)
export const generatePartyVideo = async (characterName: string, characterEmoji: string): Promise<string | null> => {
  try {
    const apiKey = process.env.API_KEY;
    if (!apiKey) return null;

    if ((window as any).aistudio && !await (window as any).aistudio.hasSelectedApiKey()) {
        await (window as any).aistudio.openSelectKey();
    }

    const ai = new GoogleGenAI({ apiKey });
    
    // Model: veo-2.0-generate-preview-0123
    let operation = await ai.models.generateVideos({
      model: 'veo-2.0-generate-preview-0123', 
      prompt: `A cute 3D cartoon style ${characterName} (${characterEmoji}) dancing happily at a colorful birthday party with confetti. High quality, vivid colors, smooth animation, kid friendly.`,
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: '9:16'
      }
    });

    while (!operation.done) {
      await delay(5000);
      operation = await ai.operations.getVideosOperation({operation: operation});
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (videoUri) {
        return `${videoUri}&key=${apiKey}`;
    }
    return null;
  } catch (error) {
    console.error("Video Gen Error:", error);
    return null;
  }
};