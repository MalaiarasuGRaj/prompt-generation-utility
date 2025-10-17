'use server';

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

    return data.choices[0].message.content;

  } catch (error) {
    console.error('Error calling Mercury API:', error);
    return 'Failed to connect to the AI service. Please check your network connection and try again.';
  }
}

export async function summarizeFile(text: string): Promise<string> {
  const chatHistory: ApiMessage[] = [
    {
      role: 'user',
      content: `Please summarize the following document:\n\n${text}`,
    },
  ];
  return await sendMessageToMercury(chatHistory);
}
