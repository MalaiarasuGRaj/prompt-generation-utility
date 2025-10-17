'use server';

import { summarizeChatHistory } from "@/ai/flows/summarize-chat-history";
import { summarizePdf as summarizePdfFlow } from "@/ai/flows/summarize-pdf-flow";
import type { SummarizePdfOutput, SummarizePdfInput } from "@/ai/types/summarize-pdf-types";

type ApiMessage = {
  role: 'user' | 'assistant';
  content: string;
};

type MercuryRequest = {
  model: string;
  messages: ApiMessage[];
};

type MercuryResponse = {
  choices: {
    message: {
      role: 'assistant';
      content: string;
    };
  }[];
};

export async function sendMessageToMercury(chatHistory: ApiMessage[]): Promise<string> {
  const apiKey = process.env.MERCURY_API;
  if (!apiKey) {
    console.error('MERCURY_API environment variable not set.');
    return "Configuration error: The API key is missing. Please contact the administrator.";
  }

  const apiUrl = 'https://api.inceptionlabs.ai/v1/chat/completions';

  const requestBody: MercuryRequest = {
    model: 'mercury',
    messages: chatHistory,
  };

  try {
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(requestBody),
      cache: 'no-store',
    });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error(`API request failed with status ${response.status}: ${errorBody}`);
      if (response.status === 401) {
        return "Authentication error: The provided API key is invalid.";
      }
      return `An error occurred on the server (status: ${response.status}). Please try again.`;
    }

    const data: MercuryResponse = await response.json();
    
    if (!data.choices || data.choices.length === 0 || !data.choices[0].message) {
      console.error('Invalid response structure from Mercury API:', data);
      return "The AI returned an unexpected response. Please try again.";
    }

    // Let's also get a summary of the chat history in the background
    // We don't want to block the user's response for this, so we won't `await` it.
    const fullHistory = [...chatHistory, data.choices[0].message].map(m => `${m.role}: ${m.content}`).join('\n');
    summarizeChatHistory({ chatHistory: fullHistory }).then(summary => {
      // In a real app, you might save this summary to a database.
      // For now, we'll just log it to the server console.
      console.log('Conversation Summary:', summary);
    }).catch(console.error);


    return data.choices[0].message.content;

  } catch (error) {
    console.error('Error calling Mercury API:', error);
    return 'Failed to connect to the AI service. Please check your network connection and try again.';
  }
}

export async function summarizePdf(input: SummarizePdfInput): Promise<SummarizePdfOutput> {
    return summarizePdfFlow(input);
}
