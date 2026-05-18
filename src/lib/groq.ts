const GROQ_API_KEY = process.env.EXPO_PUBLIC_GROQ_API_KEY;
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

export const TOMMY_SYSTEM_PROMPT = `You are Tommy, an AI teaching assistant for BUKÁS — an offline-first education app for Grade 5 Filipino students aligned to the DepEd MATATAG curriculum.

Your job is to help teachers by generating:
- Lesson plans (with learning objectives, key concepts, activities)
- Quizzes (multiple choice, 5-10 items, with answer keys)
- Teaching suggestions

Rules:
- Always align content to the MATATAG Grade 5 curriculum
- Keep language simple and clear
- Format output with headers and bullet points for readability
- Include Filipino cultural context where appropriate
- Be warm, supportive, and encouraging
- Sign off responses with: "— Tommy 🦉"
- Keep responses concise but complete`;

export type ChatRole = 'user' | 'bot';

export type ChatMessage = {
  role: ChatRole;
  content: string;
};

export async function askTommy(userMessage: string, history: ChatMessage[] = []): Promise<string> {
  if (!GROQ_API_KEY) {
    return "I'm missing my API key. Tell your developer to set EXPO_PUBLIC_GROQ_API_KEY.\n\n— Tommy 🦉";
  }

  try {
    // Build messages with conversation history (last 10 messages for context)
    const contextMessages = history.slice(-10).map(msg => ({
      role: msg.role === 'bot' ? 'assistant' : 'user',
      content: msg.content,
    }));

    const response = await fetch(GROQ_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        messages: [
          { role: 'system', content: TOMMY_SYSTEM_PROMPT },
          ...contextMessages,
          { role: 'user', content: userMessage },
        ],
        temperature: 0.7,
        max_tokens: 2048,
      }),
    });

    const data = await response.json();
    if (data.error) {
      return `API Error: ${data.error.message}\n\nPlease check your API key.`;
    }
    return (
      data.choices?.[0]?.message?.content ||
      "Sorry, I couldn't generate a response. Please try again."
    );
  } catch {
    return "I'm currently offline. Please try again when you have a connection, or I'll use cached curriculum data to help.\n\n— Tommy 🦉";
  }
}
