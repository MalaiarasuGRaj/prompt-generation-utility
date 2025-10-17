'use client';

import React from 'react';

function processMarkdown(markdown: string): string {
  if (!markdown) return '';

  let processed = markdown;

  // Convert **text** and __text__ to <strong>text</strong>
  processed = processed.replace(/\*\*(.*?)\*\*|__(.*?)__/g, '<strong>$1$2</strong>');

  // Remove other markdown symbols to render plain text
  processed = processed
    .replace(/^###?#?#?\s+(.*)/gm, '$1') // Headings
    .replace(/(\*|_)(.*?)\1/g, '$2')      // Italics (that are not bold)
    .replace(/~~(.*?)~~/g, '$1')          // Strikethrough
    .replace(/`([^`]+)`/g, '$1')         // Inline code
    .replace(/```[\s\S]*?```/g, '')      // Code blocks
    .replace(/^>\s+/gm, '')              // Blockquotes
    .replace(/^\s*([-*+])\s+/gm, '')     // Unordered lists
    .replace(/^\s*(\d+\.)\s+/gm, '');    // Ordered lists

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
