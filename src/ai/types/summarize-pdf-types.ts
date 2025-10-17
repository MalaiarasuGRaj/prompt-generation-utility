import {z} from 'genkit';

export const SummarizePdfInputSchema = z.object({
  pdfDataUri: z
    .string()
    .describe(
      "The PDF file to summarize, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:application/pdf;base64,<encoded_data>'."
    ),
  question: z.string().optional().describe('An optional question to answer based on the PDF content.'),
});
export type SummarizePdfInput = z.infer<typeof SummarizePdfInputSchema>;

export const SummarizePdfOutputSchema = z.object({
  summary: z.string().describe('The concise summary of the PDF document.'),
});
export type SummarizePdfOutput = z.infer<typeof SummarizePdfOutputSchema>;
