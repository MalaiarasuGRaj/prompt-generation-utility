"use client";

import { useState, useRef, useEffect, useTransition } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea, ScrollAreaViewport } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Send, Bot, User, Loader2, Paperclip } from 'lucide-react';
import { sendMessageToMercury, summarizeFile } from '@/app/actions';
import { cn } from '@/lib/utils';
import ReactMarkdown from 'react-markdown';
import { useToast } from '@/hooks/use-toast';
import mammoth from 'mammoth';

type Message = {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  isSummary?: boolean;
};

export function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      role: 'assistant',
      content: "Hello! I'm Mercury, a sophisticated AI assistant. You can ask me questions or upload a DOCX for summarization. How may I help you today?",
    }
  ]);
  const [input, setInput] = useState('');
  const [isPending, startTransition] = useTransition();
  const [isUploading, setIsUploading] = useState(false);
  const viewportRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const { toast } = useToast();

  useEffect(() => {
    if (viewportRef.current) {
      viewportRef.current.scrollTop = viewportRef.current.scrollHeight;
    }
  }, [messages, isPending]);

  const handleSendMessage = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!input.trim() || isPending || isUploading) return;

    const userMessageContent = input.trim();
    
    const newUserMessage: Message = { id: Date.now(), role: 'user', content: userMessageContent };
    setMessages(prev => [...prev, newUserMessage]);
    setInput('');
    
    startTransition(async () => {
      const historyForApi = [...messages, newUserMessage].map(({ role, content }) => ({ role, content }));
      try {
        const response = await sendMessageToMercury(historyForApi);
        const assistantMessage: Message = { id: Date.now() + 1, role: 'assistant', content: response };
        setMessages(prev => [...prev, assistantMessage]);
      } catch (error) {
        console.error(error);
        const errorMessage: Message = { id: Date.now() + 1, role: 'assistant', content: "My apologies, but I've encountered an issue connecting to my core systems. Please check the API configuration and try again." };
        setMessages(prev => [...prev, errorMessage]);
      }
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || isPending || isUploading) return;

    setIsUploading(true);
    const userMessage: Message = { id: Date.now(), role: 'user', content: `Uploading ${file.name}...` };
    setMessages(prev => [...prev, userMessage]);

    try {
      if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.extractRawText({ arrayBuffer });
        const text = result.value;
        summarizeAndDisplay(text, file.name);
      } else {
        toast({
          title: "Unsupported File Type",
          description: "Please upload a DOCX file.",
          variant: "destructive",
        });
        setMessages(prev => prev.slice(0, -1));
        setIsUploading(false);
      }
    } catch (error) {
      console.error(error);
      toast({
        title: "Error Processing File",
        description: "There was an error extracting text from the file.",
        variant: "destructive",
      });
      setMessages(prev => prev.slice(0, -1));
      setIsUploading(false);
    }
  };

  const summarizeAndDisplay = (text: string, fileName: string) => {
    startTransition(async () => {
      try {
        const summary = await summarizeFile(text);
        const summaryMessage: Message = { id: Date.now() + 1, role: 'assistant', content: `**Summary of ${fileName}:**\n\n${summary}`, isSummary: true };
        setMessages(prev => [...prev.slice(0, -1), summaryMessage]);
      } catch (error) {
        console.error(error);
        const errorMessage: Message = { id: Date.now() + 1, role: 'assistant', content: "My apologies, but I was unable to summarize the document." };
        setMessages(prev => [...prev.slice(0, -1), errorMessage]);
      }
      setIsUploading(false);
      if(fileInputRef.current) fileInputRef.current.value = '';
    });
  }

  return (
    <div className="h-full flex flex-col max-w-4xl mx-auto py-6">
      <ScrollArea className="flex-1 px-4 -mx-4">
        <ScrollAreaViewport ref={viewportRef} className="h-full">
            <div className="px-4 space-y-8">
            {messages.map((message) => (
                <ChatMessage key={message.id} message={message} />
            ))}
            {(isPending || isUploading) && <LoadingMessage />}
            </div>
        </ScrollAreaViewport>
      </ScrollArea>
      <div className="px-4 mt-6">
        <form onSubmit={handleSendMessage} className="flex w-full items-center space-x-3">
          <Button type="button" size="icon" variant="ghost" onClick={() => fileInputRef.current?.click()} disabled={isPending || isUploading} className="h-12 w-12">
            <Paperclip className="w-5 h-5" />
            <span className="sr-only">Upload File</span>
          </Button>
          <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".docx" className="hidden" />
          <Input
            id="message"
            placeholder={"Ask Mercury anything..."}
            className="flex-1 text-base bg-card border-border/50 h-12 px-4 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-0 focus-visible:ring-offset-background"
            autoComplete="off"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isPending || isUploading}
          />
          <Button type="submit" size="icon" disabled={isPending || !input.trim() || isUploading} className="h-12 w-12 bg-primary hover:bg-primary/90 rounded-full transition-all duration-300 disabled:opacity-50 disabled:scale-100 disabled:bg-card">
            {isPending ? <Loader2 className="animate-spin" /> : <Send className="w-5 h-5"/>}
            <span className="sr-only">Send Message</span>
          </Button>
        </form>
      </div>
    </div>
  );
}

function ChatMessage({ message }: { message: Message }) {
  const isUser = message.role === 'user';
  return (
    <div className={cn("flex items-start gap-4", isUser ? "justify-end" : "justify-start")}>
      {!isUser && (
        <Avatar className="w-9 h-9 border-2 border-primary/20">
          <AvatarFallback className="bg-primary/10 text-primary/80">
            <Bot size={20} />
          </AvatarFallback>
        </Avatar>
      )}
      <div
        className={cn(
          "max-w-[80%] rounded-2xl p-4 animate-in fade-in-50 slide-in-from-bottom-4 duration-500",
          isUser
            ? "bg-primary text-primary-foreground rounded-br-lg"
            : "bg-card border border-border/50 rounded-bl-lg",
          message.isSummary && "bg-blue-900/20 border-blue-500/30"
        )}
      >
        <ReactMarkdown>{message.content}</ReactMarkdown>
      </div>
      {isUser && (
         <Avatar className="w-9 h-9 border-2 border-border/50">
          <AvatarFallback className="bg-card border border-border/50 text-foreground/70">
            <User size={20} />
          </AvatarFallback>
        </Avatar>
      )}
    </div>
  );
}

function LoadingMessage() {
    return (
        <div className="flex items-start gap-4 justify-start animate-in fade-in">
            <Avatar className="w-9 h-9 border-2 border-primary/20">
                <AvatarFallback className="bg-primary/10 text-primary/80">
                    <Bot size={20} />
                </AvatarFallback>
            </Avatar>
            <div className="bg-card border border-border/50 shadow-sm rounded-2xl p-4 flex items-center space-x-2">
                <span className="w-2.5 h-2.5 bg-foreground/30 rounded-full animate-pulse [animation-delay:-0.3s]"></span>
                <span className="w-2.5 h-2.5 bg-foreground/30 rounded-full animate-pulse [animation-delay:-0.15s]"></span>
                <span className="w-2.5 h-2.5 bg-foreground/30 rounded-full animate-pulse"></span>
            </div>
        </div>
    );
}