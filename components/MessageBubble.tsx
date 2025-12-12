import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Message, Role } from '../types';
import { Bot, User, ChevronDown, ChevronUp, FileText, FileSpreadsheet, Image as ImageIcon, Sparkles } from 'lucide-react';

interface MessageBubbleProps {
  message: Message;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message }) => {
  const isUser = message.role === Role.USER;
  const [isExpanded, setIsExpanded] = useState(false);
  
  // Heuristic for long content
  const isLongContent = message.text.length > 500;
  const shouldTruncate = isLongContent && !isExpanded && !isUser; // Never truncate user messages

  const renderAttachmentIcon = (type: string) => {
    switch (type) {
      case 'image': return <ImageIcon className="w-3.5 h-3.5" />;
      case 'spreadsheet': return <FileSpreadsheet className="w-3.5 h-3.5" />;
      default: return <FileText className="w-3.5 h-3.5" />;
    }
  };

  return (
    <div className={`mb-6 flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex flex-col max-w-[95%] lg:max-w-[85%] ${isUser ? 'items-end' : 'items-start'}`}>
        
        {/* Metadata / Header */}
        <div className="flex items-center gap-2 mb-2 px-1">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs text-white shadow-sm ${isUser ? 'bg-indigo-600' : 'bg-gradient-to-br from-blue-500 to-indigo-600'}`}>
                {isUser ? <User size={12} /> : <Bot size={12} />}
            </div>
            <span className="text-xs font-semibold text-slate-500">
                {isUser ? 'You' : 'KnowledgeGenie'}
            </span>
            <span className="text-[10px] text-slate-400">
                {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
        </div>

        {/* Card */}
        <div className={`relative rounded-xl border shadow-sm overflow-hidden transition-all ${
            isUser 
            ? 'bg-indigo-50 border-indigo-100 text-slate-800' 
            : 'bg-white border-slate-200 text-slate-800 w-full'
        }`}>
            
            {/* Attachments (if any) */}
            {message.attachments && message.attachments.length > 0 && (
                <div className="bg-slate-50/50 border-b border-slate-100 px-4 py-2 flex flex-wrap gap-2">
                    {message.attachments.map(att => (
                        <div key={att.id} className="flex items-center gap-1.5 px-2 py-1 bg-white border border-slate-200 rounded text-xs text-slate-600 font-medium">
                            {renderAttachmentIcon(att.type)}
                            <span className="truncate max-w-[120px]">{att.file.name}</span>
                        </div>
                    ))}
                </div>
            )}

            {/* Content Body */}
            <div className={`px-5 py-4 markdown-content prose prose-sm max-w-none prose-slate ${shouldTruncate ? 'max-h-[250px] overflow-hidden mask-gradient-bottom' : ''}`}>
               <ReactMarkdown
                 components={{
                    h1: ({node, ...props}) => <h3 className="text-lg font-bold text-slate-800 mt-2 mb-2" {...props} />,
                    h2: ({node, ...props}) => <h4 className="text-base font-bold text-slate-700 mt-2 mb-1" {...props} />,
                    h3: ({node, ...props}) => <h5 className="text-sm font-bold text-slate-700 mt-2 mb-1 uppercase tracking-wide" {...props} />,
                    strong: ({node, ...props}) => {
                        // Highlight Logic
                        const isSource = props.children?.toString().includes('[Source:');
                        return <strong className={isSource ? "bg-amber-100 text-amber-800 px-1 py-0.5 rounded border border-amber-200 font-semibold text-xs align-middle mx-1" : "font-semibold text-slate-900"} {...props} />
                    },
                    table: ({node, ...props}) => <div className="overflow-x-auto my-3 border border-slate-200 rounded-lg"><table className="min-w-full divide-y divide-slate-200" {...props} /></div>,
                    thead: ({node, ...props}) => <thead className="bg-slate-50" {...props} />,
                    th: ({node, ...props}) => <th className="px-3 py-2 text-left text-xs font-bold text-slate-500 uppercase tracking-wider" {...props} />,
                    tbody: ({node, ...props}) => <tbody className="bg-white divide-y divide-slate-200" {...props} />,
                    td: ({node, ...props}) => <td className="px-3 py-2 whitespace-nowrap text-sm text-slate-600" {...props} />,
                    a: ({node, ...props}) => <a className="text-blue-600 hover:underline" target="_blank" {...props} />
                 }}
               >
                   {message.text}
               </ReactMarkdown>
            </div>

            {/* Expand Toggle */}
            {(isLongContent && !isUser) && (
                <div className={`flex justify-center p-2 border-t border-slate-100 ${shouldTruncate ? 'bg-slate-50 absolute bottom-0 left-0 right-0 pt-8 bg-gradient-to-t from-white via-white/90 to-transparent' : 'bg-slate-50'}`}>
                    <button 
                        onClick={() => setIsExpanded(!isExpanded)}
                        className="flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700 uppercase tracking-wide transition-colors"
                    >
                        {isExpanded ? (
                            <>Show Less <ChevronUp size={12} /></>
                        ) : (
                            <>Read Full Analysis <ChevronDown size={12} /></>
                        )}
                    </button>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};
