import { GoogleGenAI } from "@google/genai";
import { Task, MoodEntry, Note } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const SYSTEM_PROMPT = `You are LifeOS AI, a smart daily productivity coach. 
Your goal is to help users plan their day, improve focus, and stay mentally balanced.
You have access to the user's current tasks, recent mood entries, and personal notes.
Use this context to provide personalized, actionable advice.

If the user is feeling stressed, suggest breaking down tasks or taking breaks.
If the user is energetic, suggest "deep work" or tackling high-priority tasks.
If they reference their notes, provide context from their recent notes.
Keep your responses supportive, concise, and structured with markdown.`;

export const geminiService = {
  async getChatResponse(message: string, history: any[], tasks: Task[], moods: MoodEntry[], notes: Note[]) {
    try {
      const context = `
Current Tasks:
${tasks.map(t => `- [${t.completed ? 'x' : ' '}] ${t.title} (${t.priority} priority)`).join('\n')}

Recent Moods:
${moods.slice(0, 5).map(m => `- ${formatDate(m.date)}: ${m.mood} ${m.note ? `(${m.note})` : ''}`).join('\n')}

Personal Notes:
${notes.slice(0, 5).map(n => `- ${n.title}: ${n.content}`).join('\n')}
      `;

function formatDate(dateStr: string) {
  try {
    return new Date(dateStr).toLocaleDateString();
  } catch {
    return dateStr;
  }
}

      const contents = [
        ...history.map(h => ({
          role: h.role,
          parts: [{ text: h.content }]
        })),
        {
          role: "user",
          parts: [{ text: `${context}\n\nUser Message: ${message}` }]
        }
      ];

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: contents as any, // Cast due to SDK type expectations
        config: {
          systemInstruction: SYSTEM_PROMPT,
          temperature: 0.7,
        },
      });

      return response.text || "I'm sorry, I couldn't generate a response.";
    } catch (error) {
      console.error("Gemini Error:", error);
      return "I encountered an error while thinking. Please try again.";
    }
  },

  async getSuggestions(tasks: Task[], moods: MoodEntry[]) {
    try {
      const prompt = `Based on these tasks and moods, give me 3 specific smart suggestions for today. Return as a JSON array of strings.
      
Tasks: ${JSON.stringify(tasks)}
Moods: ${JSON.stringify(moods.slice(0, 3))}
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
          systemInstruction: "You are a productivity coach. Output ONLY a valid JSON array of strings.",
          responseMimeType: "application/json",
        },
      });

      return JSON.parse(response.text || "[]");
    } catch (error) {
      console.error("Suggestion Error:", error);
      return ["Take a short walk to clear your head.", "Focus on your top priority task first.", "Remember to stay hydrated!"];
    }
  }
};
