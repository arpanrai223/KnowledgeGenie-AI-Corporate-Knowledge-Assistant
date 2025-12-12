import React, { useState, useEffect, useRef } from 'react';
import { Bot, RefreshCw, Sparkles, Database, HardDrive, Share2, MessageSquare, Menu, Layout, Search, Layers, Briefcase, Zap } from 'lucide-react';
import { Message, Role, Attachment, KnowledgeSource } from './types';
import { geminiService } from './services/geminiService';
import { MessageBubble } from './components/MessageBubble';
import { InputArea } from './components/InputArea';

export default function App() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: Role.MODEL,
      text: "### Welcome to KnowledgeGenie\n\nI am your AI-Powered Corporate Knowledge Assistant.\n\n**You can ask me about:**\n* 📄 HR Leave Policy\n* 📊 Sales Targets 2024-25\n* 📱 Product Specs (OmniFlow 3000)\n* 🔒 Security & Compliance\n* 💰 Q1 Financial Summary\n\n**Or upload your own files to analyze.**",
      timestamp: new Date()
    }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchStatus, setSearchStatus] = useState<string>('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Simulated Connectors
  const [sources, setSources] = useState<KnowledgeSource[]>([
    { id: 'drive', name: 'Google Drive', icon: <HardDrive size={14}/>, connected: true, color: 'text-blue-600' },
    { id: 'sharepoint', name: 'SharePoint', icon: <Share2 size={14}/>, connected: false, color: 'text-teal-600' },
    { id: 'slack', name: 'Slack', icon: <MessageSquare size={14}/>, connected: true, color: 'text-purple-600' },
  ]);

  const toggleSource = (id: string) => {
    setSources(prev => prev.map(s => s.id === id ? { ...s, connected: !s.connected } : s));
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, searchStatus]);

  const handleSend = async (text: string, attachments: Attachment[]) => {
    const userMessage: Message = {
      id: Date.now().toString(),
      role: Role.USER,
      text,
      attachments,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);
    
    // Determine status message based on action
    if (attachments.length > 0) {
        setSearchStatus('Processing documents & extracting data...');
    } else {
        setSearchStatus('Searching corporate knowledge base...');
        await new Promise(r => setTimeout(r, 1000));
    }

    try {
      const activeSourceNames = sources.filter(s => s.connected).map(s => s.name);
      const responseStream = await geminiService.sendMessageStream(text, attachments);
      setSearchStatus('');
      
      const botMessageId = (Date.now() + 1).toString();
      const botMessage: Message = {
        id: botMessageId,
        role: Role.MODEL,
        text: '',
        timestamp: new Date(),
        isStreaming: true
      };

      setMessages(prev => [...prev, botMessage]);

      let fullText = '';
      for await (const chunk of responseStream) {
        fullText += chunk;
        setMessages(prev => 
          prev.map(msg => msg.id === botMessageId ? { ...msg, text: fullText } : msg)
        );
      }
      
      setMessages(prev => 
        prev.map(msg => msg.id === botMessageId ? { ...msg, isStreaming: false } : msg)
      );

    } catch (error) {
      console.error(error);
      const errorMessage: Message = {
        id: Date.now().toString(),
        role: Role.MODEL,
        text: "System Error: Unable to process request. Please check your connection.",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      setSearchStatus('');
    }
  };

  const handleReset = () => {
    geminiService.startNewChat(sources.filter(s => s.connected).map(s => s.name));
    setMessages([{
      id: Date.now().toString(),
      role: Role.MODEL,
      text: "Session cleared. Ready for a new task.",
      timestamp: new Date()
    }]);
    setMobileMenuOpen(false);
  };

  return (
    <div className="flex flex-col h-screen bg-slate-100 font-sans text-slate-900">
      
      {/* 1. Top Bar */}
      <header className="flex-none h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 lg:px-6 z-30 relative shadow-sm">
        <div className="flex items-center gap-3">
            <div className="bg-indigo-600 p-2 rounded-lg text-white shadow-md shadow-indigo-200">
                <Sparkles size={20} />
            </div>
            <div>
                <h1 className="text-lg font-bold text-slate-900 leading-tight">KnowledgeGenie</h1>
                <p className="text-xs text-slate-500 font-medium hidden sm:block">Your AI-Powered Corporate Knowledge Assistant</p>
            </div>
        </div>
        <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-200">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                <span className="text-xs font-semibold text-slate-600">System Online</span>
            </div>
            <button 
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 text-slate-500 hover:bg-slate-100 rounded-lg"
            >
                <Menu size={24} />
            </button>
            <div className="hidden lg:flex items-center gap-3 pl-4 border-l border-slate-200">
                 <div className="text-right">
                     <p className="text-xs font-bold text-slate-700">John Doe</p>
                     <p className="text-[10px] text-slate-500">Product Manager</p>
                 </div>
                 <div className="w-8 h-8 bg-slate-200 rounded-full border border-white shadow-sm flex items-center justify-center text-xs font-bold text-slate-600">JD</div>
            </div>
        </div>
      </header>

      {/* 2. Main Layout (Grid) */}
      <div className="flex-1 overflow-hidden lg:grid lg:grid-cols-12 relative">
          
          {/* LEFT PANEL (Control Panel) - 3 Columns width */}
          <aside className={`
            absolute inset-0 z-20 bg-slate-50 border-r border-slate-200 flex flex-col
            lg:static lg:col-span-4 xl:col-span-3 transition-transform duration-300 ease-in-out
            ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          `}>
             <div className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-6">
                
                {/* Section: Connectors */}
                <div>
                   <div className="flex items-center gap-2 mb-3 text-xs font-bold text-slate-400 uppercase tracking-wider">
                       <Database size={12} />
                       <span>Active Knowledge Sources</span>
                   </div>
                   <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                       {sources.map(source => (
                           <button 
                                key={source.id}
                                onClick={() => toggleSource(source.id)}
                                className="w-full flex items-center justify-between p-3 border-b border-slate-100 last:border-0 hover:bg-slate-50 transition-colors text-left"
                           >
                               <div className="flex items-center gap-3">
                                   <div className={`${source.connected ? source.color : 'text-slate-400'}`}>
                                       {source.icon}
                                   </div>
                                   <span className={`text-sm ${source.connected ? 'font-medium text-slate-700' : 'text-slate-400'}`}>
                                       {source.name}
                                   </span>
                               </div>
                               <div className={`w-8 h-4 rounded-full p-0.5 transition-colors ${source.connected ? 'bg-indigo-600' : 'bg-slate-200'}`}>
                                   <div className={`w-3 h-3 bg-white rounded-full shadow-sm transform transition-transform ${source.connected ? 'translate-x-4' : 'translate-x-0'}`} />
                               </div>
                           </button>
                       ))}
                   </div>
                </div>

                <div className="pt-4 border-t border-slate-100">
                    <p className="text-xs text-slate-500 mb-4 px-2">
                        Toggle sources to control where the AI searches for answers. Connected sources are indexed in real-time.
                    </p>
                    <button 
                        onClick={handleReset}
                        className="w-full flex items-center justify-center gap-2 py-3 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors text-sm font-medium border border-dashed border-slate-300 hover:border-red-200"
                    >
                        <RefreshCw size={14} /> Reset Session
                    </button>
                </div>
             </div>
             
             {/* Mobile User Footer */}
             <div className="p-4 border-t border-slate-200 lg:hidden">
                 <div className="flex items-center gap-3">
                     <div className="w-8 h-8 bg-slate-200 rounded-full flex items-center justify-center text-xs font-bold text-slate-600">JD</div>
                     <div>
                         <p className="text-sm font-bold text-slate-700">John Doe</p>
                         <p className="text-xs text-slate-500">Logged in</p>
                     </div>
                 </div>
             </div>
          </aside>

          {/* Overlay for mobile when menu open */}
          {mobileMenuOpen && (
              <div className="absolute inset-0 bg-slate-900/50 z-10 lg:hidden" onClick={() => setMobileMenuOpen(false)} />
          )}

          {/* RIGHT PANEL (Main Results) - 9 Columns width */}
          <main className="flex-1 bg-white lg:col-span-8 xl:col-span-9 flex flex-col h-full relative z-0">
             
             {/* Scrollable Chat History */}
             <div className="flex-1 overflow-y-auto custom-scrollbar p-4 lg:p-10 scroll-smooth">
                 <div className="max-w-4xl mx-auto">
                     {messages.map((msg) => (
                         <MessageBubble key={msg.id} message={msg} />
                     ))}

                     {/* Status / Thinking Indicator */}
                     {(isLoading || searchStatus) && (
                         <div className="flex items-center gap-3 p-4 bg-indigo-50/50 border border-indigo-100 rounded-xl animate-fadeIn w-fit mb-8">
                             {isLoading ? (
                                <div className="flex gap-1">
                                    <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '0ms'}}></div>
                                    <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '150ms'}}></div>
                                    <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '300ms'}}></div>
                                </div>
                             ) : <Zap size={16} className="text-amber-500" />}
                             <span className="text-xs font-semibold text-indigo-700 uppercase tracking-wide">
                                 {searchStatus || 'Gemini 3 Pro is thinking...'}
                             </span>
                         </div>
                     )}

                     <div ref={messagesEndRef} className="h-4" />
                 </div>
             </div>

             {/* Bottom Input Area */}
             <div className="p-4 bg-white border-t border-slate-200 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
                 <div className="max-w-4xl mx-auto">
                     <InputArea onSend={handleSend} isLoading={isLoading} />
                 </div>
                 {/* Footer Info */}
                 <div className="mt-2 text-center">
                     <p className="text-[10px] text-slate-400">KnowledgeGenie Prototype v1.0 • Powered by Google Gemini 3 Pro</p>
                 </div>
             </div>
             
          </main>
      </div>
    </div>
  );
}