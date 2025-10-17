"use client";

import { useState, useRef, useEffect, useTransition } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea, ScrollAreaViewport } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Send, Bot, User, Loader2, Paperclip, X } from 'lucide-react';
import { sendMessageToMercury } from '@/app/actions';
import { summarizePdf } from '@/app/actions';
import { cn } from '@/lib/utils';
import { MarkdownRenderer } from './markdown-renderer';
import { useToast } from '@/hooks/use-toast';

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
      content: "Hello! I'm Mercury, a sophisticated AI assistant. You can ask me questions or upload a PDF for summarization. How may I help you today?",
    }
  ]);
  const [input, setInput] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [isPending, startTransition] = useTransition();
  const viewportRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();


  useEffect(() => {
    if (viewportRef.current) {
      viewportRef.current.scrollTop = viewportRef.current.scrollHeight;
    }
  }, [messages, isPending]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
        if (selectedFile.type !== 'application/pdf') {
            toast({
                variant: 'destructive',
                title: 'Invalid File Type',
                description: 'Please upload a valid PDF file.',
            });
            return;
        }
        if (selectedFile.size > 5 * 1024 * 1024) { // 5MB limit
            toast({
                variant: 'destructive',
                title: 'File Too Large',
                description: 'Please upload a file smaller than 5MB.',
            });
            return;
        }
        setFile(selectedFile);
    }
  };

  const handleSendMessage = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if ((!input.trim() && !file) || isPending) return;

    const userMessageContent = input.trim();
    
    if (file) {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            const pdfDataUri = reader.result as string;
            const userMessage: Message = { id: Date.now(), role: 'user', content: `${userMessageContent}\n\n📄 ${file.name}` };
            setMessages(prev => [...prev, userMessage]);
            setInput('');
            setFile(null);

            startTransition(async () => {
                try {
                    const response = await summarizePdf({ pdfDataUri, question: userMessageContent });
                    const assistantMessage: Message = { id: Date.now() + 1, role: 'assistant', content: response.summary, isSummary: true };
                    setMessages(prev => [...prev, assistantMessage]);
                } catch (error) {
                    console.error(error);
                    const errorMessage: Message = { id: Date.now() + 1, role: 'assistant', content: "My apologies, but I had trouble processing the PDF. Please ensure it's a valid document and try again." };
                    setMessages(prev => [...prev, errorMessage]);
                }
            });
        };
        reader.onerror = () => {
            toast({
                variant: 'destructive',
                title: 'File Read Error',
                description: 'There was an issue reading your file.',
            });
        };
    } else {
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
    }
  };

  return (
    <div className="h-full flex flex-col max-w-4xl mx-auto py-6">
      <ScrollArea className="flex-1 px-4 -mx-4">
        <div ref={viewportRef} className="h-full">
            <div className="px-4 space-y-8">
            {messages.map((message) => (
                <ChatMessage key={message.id} message={message} />
            ))}
            {isPending && <LoadingMessage />}
            </div>
        </div>
      </ScrollArea>
      <div className="px-4 mt-6">
        {file && (
            <div className="flex items-center justify-between bg-muted/50 px-3 py-2 rounded-md mb-3 text-sm animate-in fade-in-25">
                <span className="text-foreground/80 truncate">📄 {file.name}</span>
                <Button variant="ghost" size="icon" className="h-7 w-7 text-foreground/60" onClick={() => setFile(null)}>
                    <X className="h-4 w-4"/>
                </Button>
            </div>
        )}
        <form onSubmit={handleSendMessage} className="flex w-full items-center space-x-3">
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange}
            accept="application/pdf"
            className="hidden" 
          />
          <Button 
            type="button" 
            variant="outline"
            size="icon" 
            className="h-12 w-12 flex-shrink-0 rounded-full bg-card"
            onClick={() => fileInputRef.current?.click()}
            disabled={isPending}
          >
            <Paperclip className="w-5 h-5"/>
            <span className="sr-only">Attach PDF</span>
          </Button>

          <Input
            id="message"
            placeholder={file ? "Ask a question about the PDF..." : "Ask Mercury anything..."}
            className="flex-1 text-base bg-card border-border/50 h-12 px-4 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-0 focus-visible:ring-offset-background"
            autoComplete="off"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isPending}
          />
          <Button type="submit" size="icon" disabled={isPending || (!input.trim() && !file)} className="h-12 w-12 bg-primary hover:bg-primary/90 rounded-full transition-all duration-300 disabled:opacity-50 disabled:scale-100 disabled:bg-card">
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
        <MarkdownRenderer content={message.content} />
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
