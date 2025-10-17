import { ChatInterface } from "@/components/chat/chat-interface";

export default function Home() {
  return (
    <div className="flex flex-col h-screen bg-background font-body">
      <header className="bg-primary text-primary-foreground p-4 shadow-md z-10">
        <h1 className="text-xl font-headline font-semibold text-center tracking-tight">
          MercuryChat
        </h1>
      </header>
      <main className="flex-1 overflow-hidden">
        <ChatInterface />
      </main>
    </div>
  );
}
