"use client";

import { useState, useRef, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { ScrollArea, ScrollAreaViewport } from '@/components/ui/scroll-area';
import { Loader2, Paperclip, Copy, Download } from 'lucide-react';
import { generatePrompt } from '@/app/actions';
import ReactMarkdown from 'react-markdown';
import { useToast } from '@/hooks/use-toast';
import mammoth from 'mammoth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function ChatInterface() {
  const [prompt, setPrompt] = useState<string>('');
  const [isPending, startTransition] = useTransition();
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string>('');
  
  const { toast } = useToast();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || isPending || isUploading) return;

    setIsUploading(true);
    setPrompt('');
    setFileName(file.name);

    try {
      if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.extractRawText({ arrayBuffer });
        const text = result.value;
        generatePromptAndDisplay(text, file.name);
      } else {
        toast({
          title: "Unsupported File Type",
          description: "Please upload a DOCX file.",
          variant: "destructive",
        });
        setIsUploading(false);
      }
    } catch (error) {
      console.error(error);
      toast({
        title: "Error Processing File",
        description: "There was an error extracting text from the file.",
        variant: "destructive",
      });
      setIsUploading(false);
    }
  };

  const generatePromptAndDisplay = (text: string, fileName: string) => {
    startTransition(async () => {
      try {
        const promptContent = await generatePrompt(text);
        setPrompt(promptContent);
      } catch (error) {
        console.error(error);
        setPrompt("My apologies, but I was unable to generate a prompt for the document.");
      }
      setIsUploading(false);
      if(fileInputRef.current) fileInputRef.current.value = '';
    });
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(prompt);
    toast({
      title: "Copied to Clipboard",
      description: "The prompt has been copied to your clipboard.",
    });
  };

  const handleDownload = () => {
    const blob = new Blob([prompt], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fileName.split('.')[0]}-prompt.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-full flex flex-col max-w-4xl mx-auto py-6 relative">
      <ScrollArea className="flex-1 px-4 -mx-4">
        <ScrollAreaViewport className="h-full">
            <div className="px-4 space-y-8 pb-24">
            {prompt && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex justify-between items-center">
                    <span>Generated Prompt for {fileName}</span>
                    <div className="flex space-x-2">
                      <Button variant="ghost" size="icon" onClick={handleCopy}>
                        <Copy className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={handleDownload}>
                        <Download className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4">
                  <ReactMarkdown>{prompt}</ReactMarkdown>
                </CardContent>
              </Card>
            )}
            </div>
        </ScrollAreaViewport>
      </ScrollArea>
      <div className="absolute bottom-8 right-8">
        <Button type="button" size="icon" onClick={() => fileInputRef.current?.click()} disabled={isPending || isUploading} className="rounded-full h-16 w-16 shadow-lg">
          {isUploading ? <Loader2 className="animate-spin" /> : <Paperclip className="w-6 h-6" />}
        </Button>
        <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".docx" className="hidden" />
      </div>
    </div>
  );
}