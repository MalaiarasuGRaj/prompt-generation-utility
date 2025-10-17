'use server';

/**
 * @fileOverview A flow for summarizing text content from a PDF.
 *
 * - summarizePdf - A function that handles the PDF summarization process.
 */

import {ai} from '@/ai/genkit';
import {
  SummarizePdfInputSchema,
  SummarizePdfOutputSchema,
  type SummarizePdfInput,
  type SummarizePdfOutput,
} from '@/ai/types/summarize-pdf-types';

export async function summarizePdf(input: SummarizePdfInput): Promise<SummarizePdfOutput> {
  return summarizePdfFlow(input);
}

const summarizePrompt = `
You are an intelligent assistant. The user has uploaded a PDF file.

Extract all the text content from the PDF.

Analyze the content and generate a concise, clear summary. The summary should capture the main points and key information of the document.

If the PDF contains multiple sections or chapters, include a brief summary of each section.

Respond in simple, easy-to-understand language unless the content is highly technical, in which case preserve necessary terminology.

If the user asks a specific question, answer it based on the PDF's content, then provide the summary.

Only summarize the content that is actually in the PDF; do not include unrelated information.

Here is the PDF:
{{media url=pdfDataUri}}

{{#if question}}
User's Question: {{{question}}}
---
Your Answer and Summary:
{{else}}
---
Your Summary:
{{/if}}
`;

const prompt = ai.definePrompt({
  name: 'summarizePdfPrompt',
  input: {schema: SummarizePdfInputSchema},
  output: {schema: SummarizePdfOutputSchema},
  prompt: summarizePrompt,
});

const summarizePdfFlow = ai.defineFlow(
  {
    name: 'summarizePdfFlow',
    inputSchema: SummarizePdfInputSchema,
    outputSchema: SummarizePdfOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
