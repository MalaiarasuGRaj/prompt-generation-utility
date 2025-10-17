"use client";

import { useState, useRef, useEffect, useTransition } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Send, Bot, User, Loader2, Sparkles } from 'lucide-react';
import { sendMessageToMercury } from '@/app/actions';
import { cn } from '@/lib/utils';
import { MarkdownRenderer } from './markdown-renderer';

type Message = {
  id: number;
  role: 'user' | 'assistant';
  content: string;
};

export function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      role: 'assistant',
      content: "Hello! I'm Mercury, a sophisticated AI assistant. How may I help you today?",
    }
  ]);
  const [input, setInput] = useState('');
  const [isPending, startTransition] = useTransition();
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
    }
  }, [messages, isPending]);

  const handleSendMessage = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!input.trim() || isPending) return;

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

  return (
    <div className="h-full flex flex-col max-w-4xl mx-auto py-6">
      <ScrollArea className="flex-1 px-4 -mx-4" ref={scrollAreaRef}>
        <div className="px-4 space-y-8">
          {messages.map((message) => (
            <ChatMessage key={message.id} message={message} />
          ))}
          {isPending && <LoadingMessage />}
        </div>
      </ScrollArea>
      <div className="px-4 mt-6">
        <form onSubmit={handleSendMessage} className="flex w-full items-center space-x-3">
          <Input
            id="message"
            placeholder="Ask Mercury anything..."
            className="flex-1 text-base bg-secondary border-0 h-12 px-4 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-0 focus-visible:ring-offset-background"
            autoComplete="off"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isPending}
          />
          <Button type="submit" size="icon" disabled={isPending || !input.trim()} className="h-12 w-12 bg-primary hover:bg-primary/90 rounded-full transition-all duration-300 disabled:opacity-50 disabled:scale-100 disabled:bg-secondary">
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
        <Avatar className="w-9 h-9 border-2 border-primary/50">
          <AvatarFallback className="bg-primary/20 text-primary">
            <Bot size={22} />
          </AvatarFallback>
        </Avatar>
      )}
      <div
        className={cn(
          "max-w-[80%] rounded-2xl p-4 animate-in fade-in-50 slide-in-from-bottom-4 duration-500",
          isUser
            ? "bg-primary text-primary-foreground rounded-br-lg"
            : "bg-secondary text-secondary-foreground rounded-bl-lg"
        )}
      >
        <MarkdownRenderer content={message.content} />
      </div>
      {isUser && (
         <Avatar className="w-9 h-9 border-2 border-border">
          <AvatarFallback className="bg-secondary text-secondary-foreground">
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
            <Avatar className="w-9 h-9 border-2 border-primary/50">
                <AvatarFallback className="bg-primary/20 text-primary">
                    <Bot size={22} />
                </AvatarFallback>
            </Avatar>
            <div className="bg-secondary shadow-md rounded-2xl p-4 flex items-center space-x-2">
                <span className="w-2.5 h-2.5 bg-foreground/50 rounded-full animate-pulse [animation-delay:-0.3s]"></span>
                <span className="w-2.5 h-2.5 bg-foreground/50 rounded-full animate-pulse [animation-delay:-0.15s]"></span>
                <span className="w-2.5 h-2.5 bg-foreground/50 rounded-full animate-pulse"></span>
            </div>
        </div>
    );
}
