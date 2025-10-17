import { ChatInterface } from "@/components/chat/chat-interface";
import { Bot } from "lucide-react";

export default function Home() {
  return (
    <div className="flex flex-col h-screen bg-background text-foreground">
      <header className="flex items-center justify-center gap-2 p-4 border-b">
        <Bot className="w-7 h-7 text-primary" />
        <h1 className="text-2xl font-headline font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500 tracking-tight">
          MercuryChat
        </h1>
      </header>
      <main className="flex-1 overflow-hidden">
        <ChatInterface />
      </main>
    </div>
  );
}
