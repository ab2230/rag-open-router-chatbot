"use client";

import { useState } from 'react';
import { useChat } from '@ai-sdk/react';

export default function Home() {
  const [input, setInput] = useState('');
  const { messages, sendMessage, status, error } = useChat();
  
  const isLoading = status === 'submitted' || status === 'streaming';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    
    try {
      await sendMessage({ text: input });
      setInput('');
    } catch (err) {
      console.error('Error sending message:', err);
    }
  };

  // Debug: log messages whenever they change
  console.log('Current messages:', messages);
  console.log('Status:', status);
  console.log('Error:', error);

  return (
    <div className="flex flex-col min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 transition-colors duration-300">
      
      <header className="sticky top-0 z-10 flex items-center justify-between p-4 border-b border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold">F1</div>
          <h1 className="font-semibold text-lg tracking-tight">F1 Intelligence</h1>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6 max-w-3xl mx-auto w-full">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-4 pt-20">
            <h2 className="text-2xl font-bold text-zinc-400">Ask about Formula 1</h2>
            <p className="text-zinc-500 max-w-xs">Ask about 2025 regulations, race winners, or car technical specs.</p>
          </div>
        ) : (
          messages.map((m) => (
            <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                m.role === 'user' 
                ? 'bg-blue-600 text-white rounded-br-none' 
                : 'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-bl-none'
              }`}>
                <p className="leading-relaxed whitespace-pre-wrap">
                  {m.parts?.map((part, i) => 
                    part.type === 'text' ? <span key={i}>{part.text}</span> : null
                  )}
                </p>
              </div>
            </div>
          ))
        )}
        {isLoading && (
          <div className="flex justify-start">
            <div className="max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-sm bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-bl-none">
              <div className="flex items-center gap-2">
                <div className="flex gap-1">
                  <div className="w-2 h-2 bg-zinc-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-2 h-2 bg-zinc-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="w-2 h-2 bg-zinc-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
                <span className="text-zinc-500 text-xs">Thinking...</span>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="p-4 md:p-8 max-w-3xl mx-auto w-full">
        <form onSubmit={handleSubmit} className="relative group">
          <input
            className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl px-5 py-4 pr-12 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-lg shadow-zinc-200/50 dark:shadow-none"
            value={input}
            placeholder="What's new for the 2026 season?"
            onChange={(e) => setInput(e.target.value)}
          />
          <button 
            type="submit"
            disabled={isLoading || !input.trim()}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-black disabled:opacity-30 transition-opacity"
          >
            <ArrowUpIcon className="w-5 h-5" />
          </button>
        </form>
        <p className="text-center text-[10px] text-zinc-400 mt-4 uppercase tracking-widest font-medium">
          Powered by Astra DB & Local Nomic Embeddings
        </p>
      </footer>
    </div>
  );
}

function ArrowUpIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 10l7-7m0 0l7 7m-7-7v18" />
    </svg>
  );
}
