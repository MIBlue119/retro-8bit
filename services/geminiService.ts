import { GoogleGenAI, Modality } from "@google/genai";
import { RadioChannel } from "../types";

const getPromptForChannel = (channel: RadioChannel): string => {
  switch (channel) {
    case RadioChannel.NEWS:
      return "Write a breaking news headline in the style of a 1980s radio broadcast. Max 10 words. English only. Uppercase.";
    case RadioChannel.MUSIC:
      return "Write a short 'Now Playing' song title and artist for an 8-bit synthwave track. Max 10 words. English only. Uppercase.";
    case RadioChannel.STORY:
      return "Write a mysterious one-sentence sci-fi transmission from space. Max 10 words. English only. Uppercase.";
    default:
      return "Radio Static...";
  }
};

export const fetchRadioContent = async (channel: RadioChannel): Promise<string> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.warn("API Key not found, using fallback content.");
    return fallbackContent(channel);
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: getPromptForChannel(channel),
    });

    const text = response.text;
    return text ? text.trim() : fallbackContent(channel);
  } catch (error) {
    console.error("Gemini API Error:", error);
    return fallbackContent(channel);
  }
};

export const fetchSpeechForText = async (text: string, channel: RadioChannel): Promise<string | null> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) return null;

  try {
    const ai = new GoogleGenAI({ apiKey });
    
    // Select appropriate voice personality
    let voiceName = 'Kore'; // Default News (Female, clear)
    if (channel === RadioChannel.MUSIC) voiceName = 'Puck'; // Music (Male, energetic)
    if (channel === RadioChannel.STORY) voiceName = 'Fenrir'; // Story (Deep, mysterious)

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: voiceName },
            },
        },
      },
    });

    // Extract base64 string from the inline data
    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || null;

  } catch (error) {
    console.error("Gemini TTS Error:", error);
    return null;
  }
};

const fallbackContent = (channel: RadioChannel): string => {
  switch (channel) {
    case RadioChannel.NEWS: return "NEWS: SUNNY WEATHER AHEAD";
    case RadioChannel.MUSIC: return "MUSIC: 8-BIT HEROES - PIXEL LOVE";
    case RadioChannel.STORY: return "STORY: THE ALIENS HAVE LANDED";
    default: return "STATIC...";
  }
};
