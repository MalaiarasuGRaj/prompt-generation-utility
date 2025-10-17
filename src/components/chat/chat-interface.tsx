"use client";

import { useState, useRef, useEffect, useTransition } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea, ScrollAreaViewport } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Send, Bot, User, Loader2 } from 'lucide-react';
import { sendMessageToMercury } from '@/app/actions';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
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
      content: "Hello! I'm Mercury, an AI assistant. How can I help you today?",
    }
  ]);
  const [input, setInput] = useState('');
  const [isPending, startTransition] = useTransition();
  const scrollAreaViewportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollAreaViewportRef.current) {
      scrollAreaViewportRef.current.scrollTop = scrollAreaViewportRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSendMessage = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!input.trim() || isPending) return;

    const userMessageContent = input.trim();
    const newUserMessage: Message = { id: Date.now(), role: 'user', content: userMessageContent };
    
    setMessages(prev => [...prev, newUserMessage]);
    setInput('');
    
    startTransition(async () => {
      try {
        const historyForApi = [...messages, newUserMessage].map(({ role, content }) => ({ role, content }));
        const response = await sendMessageToMercury(historyForApi);
        const assistantMessage: Message = { id: Date.now() + 1, role: 'assistant', content: response };
        setMessages(prev => [...prev, assistantMessage]);
      } catch (error) {
        console.error(error);
        const errorMessage: Message = { id: Date.now() + 1, role: 'assistant', content: "Sorry, I couldn't get a response. Please check your API key and try again." };
        setMessages(prev => [...prev, errorMessage]);
      }
    });
  };

  return (
    <div className="h-full flex items-center justify-center p-4 md:p-6">
      <Card className="w-full max-w-3xl h-full flex flex-col shadow-2xl rounded-xl">
        <CardHeader className="border-b p-4">
          <h2 className="text-lg font-semibold text-center text-primary">Conversation with Mercury</h2>
        </CardHeader>
        <CardContent className="flex-1 overflow-hidden p-0">
          <ScrollArea className="h-full">
            <ScrollAreaViewport ref={scrollAreaViewportRef} className="h-full w-full">
              <div className="p-4 sm:p-6 space-y-6">
                {messages.map((message) => (
                  <ChatMessage key={message.id} message={message} />
                ))}
                {isPending && <LoadingMessage />}
              </div>
            </ScrollAreaViewport>
          </ScrollArea>
        </CardContent>
        <CardFooter className="p-4 border-t bg-card">
          <form onSubmit={handleSendMessage} className="flex w-full items-center space-x-2">
            <Input
              id="message"
              placeholder="Type your message..."
              className="flex-1 text-base"
              autoComplete="off"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isPending}
            />
            <Button type="submit" size="icon" disabled={isPending || !input.trim()} className="bg-accent hover:bg-accent/90">
              {isPending ? <Loader2 className="animate-spin" /> : <Send />}
              <span className="sr-only">Send Message</span>
            </Button>
          </form>
        </CardFooter>
      </Card>
    </div>
  );
}

function ChatMessage({ message }: { message: Message }) {
  const isUser = message.role === 'user';
  return (
    <div className={cn("flex items-start gap-3", isUser ? "justify-end" : "justify-start")}>
      {!isUser && (
        <Avatar className="w-8 h-8 border">
          <AvatarFallback className="bg-primary text-primary-foreground">
            <Bot size={20} />
          </AvatarFallback>
        </Avatar>
      )}
      <div
        className={cn(
          "max-w-[75%] rounded-xl p-3 px-4 shadow-md animate-in fade-in zoom-in-95",
          isUser
            ? "bg-accent text-accent-foreground"
            : "bg-card text-foreground"
        )}
      >
        <MarkdownRenderer content={message.content} />
      </div>
      {isUser && (
         <Avatar className="w-8 h-8 border">
          <AvatarFallback className="bg-secondary">
            <User size={20} />
          </AvatarFallback>
        </Avatar>
      )}
    </div>
  );
}

function LoadingMessage() {
    return (
        <div className="flex items-start gap-3 justify-start animate-in fade-in">
            <Avatar className="w-8 h-8 border">
                <AvatarFallback className="bg-primary text-primary-foreground">
                    <Bot size={20} />
                </AvatarFallback>
            </Avatar>
            <div className="bg-card shadow-md rounded-xl p-3 px-4 flex items-center space-x-2">
                <span className="w-2 h-2 bg-foreground rounded-full animate-pulse [animation-delay:-0.3s]"></span>
                <span className="w-2 h-2 bg-foreground rounded-full animate-pulse [animation-delay:-0.15s]"></span>
                <span className="w-2 h-2 bg-foreground rounded-full animate-pulse"></span>
            </div>
        </div>
    );
}
