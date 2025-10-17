'use server';

/**
 * @fileOverview Generates a standardized prompt for a code generation platform.
 *
 * - generatePrompt - A function that generates a standardized prompt.
 * - GeneratePromptInput - The input type for the generatePrompt function.
 * - GeneratePromptOutput - The return type for the generatePrompt function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GeneratePromptInputSchema = z.object({
  fileContent: z.string().describe('The complete file content to generate a prompt from.'),
});
export type GeneratePromptInput = z.infer<
  typeof GeneratePromptInputSchema
>;

const GeneratePromptOutputSchema = z.object({
  prompt: z.string().describe('The generated standardized prompt.'),
});
export type GeneratePromptOutput = z.infer<
  typeof GeneratePromptOutputSchema
>;

export async function generatePrompt(
  input: GeneratePromptInput
): Promise<GeneratePromptOutput> {
  return generatePromptFlow(input);
}

const generatePromptPrompt = ai.definePrompt({
  name: 'generatePromptPrompt',
  input: {schema: GeneratePromptInputSchema},
  output: {schema: GeneratePromptOutputSchema},
  prompt: `Generate a standardized prompt for a code generation platform based on the following file content. The generated prompt should ensure that the AI-generated code adheres to enterprise standards, including security, architecture patterns, naming conventions, and testing requirements.\n\nFile Content:\n{{{fileContent}}}`, 
});

const generatePromptFlow = ai.defineFlow(
  {
    name: 'generatePromptFlow',
    inputSchema: GeneratePromptInputSchema,
    outputSchema: GeneratePromptOutputSchema,
  },
  async input => {
    const {output} = await generatePromptPrompt(input);
    return output!;
  }
);
