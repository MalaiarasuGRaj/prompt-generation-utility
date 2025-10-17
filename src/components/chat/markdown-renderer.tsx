'use client';

import React from 'react';

function processMarkdown(markdown: string): string {
  if (!markdown) return '';

  let processed = markdown;
  
  // Preserve line breaks
  processed = processed.replace(/\n/g, '<br />');

  // Convert **text** and __text__ to <strong>text</strong>
  processed = processed.replace(/\*\*(.*?)\*\*|__(.*?)__/g, '<strong>$1$2</strong>');
  
  // Handle numbered lists (basic)
  processed = processed.replace(/(\d+)\.\s/g, '$1. ');

  // Handle bullet points (basic)
  processed = processed.replace(/-\s/g, '• ');
  processed = processed.replace(/\*\s/g, '• ');


  // Remove other markdown symbols to render plain text
  processed = processed
    .replace(/^###?#?#?\s+(.*)/gm, '$1') // Headings
    .replace(/(\*|_)(.*?)\1/g, '$2')      // Italics (that are not bold)
    .replace(/~~(.*?)~~/g, '$1')          // Strikethrough
    .replace(/`([^`]+)`/g, '$1')         // Inline code
    .replace(/```[\s\S]*?```/g, '')      // Code blocks
    .replace(/^>\s+/gm, '');             // Blockquotes

  return processed;
}

type MarkdownRendererProps = {
  content: string;
};

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  const processedContent = processMarkdown(content);

  return (
    <div
      className="whitespace-pre-wrap leading-relaxed"
      dangerouslySetInnerHTML={{ __html: processedContent }}
    />
  );
}
