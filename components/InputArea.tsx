import React, { useState, useRef, ChangeEvent, KeyboardEvent, ClipboardEvent } from 'react';
import { Paperclip, Send, X, File as FileIcon, Image as ImageIcon, FileSpreadsheet, Plus, Zap, ArrowRight, FileText, HelpCircle, Link } from 'lucide-react';
import { Attachment } from '../types';
import { fileToBase64, determineFileType, formatFileSize } from '../utils/fileUtils';

interface InputAreaProps {
  onSend: (text: string, attachments: Attachment[]) => void;
  isLoading: boolean;
}

export const InputArea: React.FC<InputAreaProps> = ({ onSend, isLoading }) => {
  const [text, setText] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const QUICK_ACTIONS = [
    { label: "Generate executive summary", icon: <FileText size={14} className="text-emerald-500"/> },
    { label: "Explain like I’m new", icon: <HelpCircle size={14} className="text-blue-500"/> },
    { label: "Show related documents", icon: <Link size={14} className="text-purple-500"/> },
    { label: "Extract key metrics", icon: <Zap size={14} className="text-amber-500"/> }
  ];

  const processFiles = async (files: FileList) => {
    const newAttachments: Attachment[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      try {
        const base64 = await fileToBase64(file);
        newAttachments.push({
          id: Math.random().toString(36).substring(7),
          file,
          base64,
          mimeType: file.type,
          type: determineFileType(file.type, file.name)
        });
      } catch (err) {
        console.error("Error reading file", err);
      }
    }
    setAttachments(prev => [...prev, ...newAttachments]);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(e.target.files);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData.items;
    const files: File[] = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.kind === 'file') {
        const file = item.getAsFile();
        if (file) files.push(file);
      }
    }
    if (files.length > 0) {
      e.preventDefault();
      const dt = new DataTransfer();
      files.forEach(f => dt.items.add(f));
      processFiles(dt.files);
    }
  };

  const removeAttachment = (id: string) => {
    setAttachments(prev => prev.filter(att => att.id !== id));
  };

  const handleSend = () => {
    if ((!text.trim() && attachments.length === 0) || isLoading) return;
    onSend(text, attachments);
    setText('');
    setAttachments([]);
  };

  const handleQuickAction = (actionLabel: string) => {
    if (isLoading) return;
    if (attachments.length > 0) {
        onSend(actionLabel, attachments);
        setAttachments([]);
        setText('');
    } else {
        onSend(actionLabel, []);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const renderFileIcon = (type: string) => {
      switch(type) {
          case 'image': return <ImageIcon size={14} className="text-purple-600"/>;
          case 'spreadsheet': return <FileSpreadsheet size={14} className="text-emerald-600"/>;
          default: return <FileIcon size={14} className="text-blue-600"/>;
      }
  };

  return (
    <div className="flex flex-col gap-3">
      
      {/* Attachments Preview List */}
      {attachments.length > 0 && (
         <div className="flex flex-wrap gap-2 mb-1">
             <div className="w-full flex justify-between items-center mb-1">
                <span className="text-xs font-semibold text-slate-500 uppercase">Attached Context</span>
                <button onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }} className="text-xs text-blue-600 font-medium hover:underline">
                    + Add more
                </button>
             </div>
             {attachments.map(att => (
                <div key={att.id} className="flex items-center gap-2 bg-white px-3 py-2 rounded-lg border border-slate-200 shadow-sm group animate-fadeIn">
                    <div className="p-1.5 bg-slate-100 rounded-md">
                        {renderFileIcon(att.type)}
                    </div>
                    <div className="max-w-[120px] min-w-0">
                        <p className="text-xs font-medium text-slate-700 truncate">{att.file.name}</p>
                        <p className="text-[10px] text-slate-400">{formatFileSize(att.file.size)}</p>
                    </div>
                    <button 
                        onClick={(e) => { e.stopPropagation(); removeAttachment(att.id); }}
                        className="p-1 text-slate-300 hover:text-red-500 transition-colors"
                    >
                        <X size={14} />
                    </button>
                </div>
             ))}
         </div>
      )}

      {/* Main Query Input Row */}
      <div className="flex items-end gap-2">
          {/* Compact File Upload Button */}
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="flex-none p-3 mb-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors border border-transparent hover:border-indigo-100"
            title="Attach files"
          >
             <Paperclip size={20} />
          </button>
          <input 
            type="file" 
            multiple 
            ref={fileInputRef} 
            className="hidden" 
            onChange={handleFileChange}
            accept="image/*,.pdf,.csv,.xlsx,.xls,.txt,.md,.json"
          />

          {/* Text Area */}
          <div className="flex-1 bg-white p-1 rounded-2xl shadow-sm border border-slate-300 focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-500 transition-all relative">
            <textarea
              ref={textareaRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
              placeholder="Ask anything..."
              className="w-full min-h-[56px] max-h-[200px] p-3 pr-12 text-slate-800 placeholder:text-slate-400 bg-transparent border-none focus:ring-0 resize-none text-base leading-relaxed custom-scrollbar"
              style={{ height: 'auto' }}
            />
            
            {/* Send Button Absolute */}
            <button 
                onClick={handleSend}
                disabled={isLoading || (!text.trim() && attachments.length === 0)}
                className={`absolute bottom-2 right-2 p-2 rounded-xl transition-all ${
                    isLoading || (!text.trim() && attachments.length === 0)
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-md active:scale-95'
                }`}
            >
                {isLoading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"/> : <ArrowRight size={20} />}
            </button>
          </div>
      </div>

      {/* Quick Actions - Responsive Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
         {QUICK_ACTIONS.map(action => (
             <button 
                key={action.label}
                onClick={() => handleQuickAction(action.label)}
                className="flex items-center justify-center gap-2 px-3 py-2 bg-slate-50 border border-slate-200 hover:border-indigo-300 hover:bg-white text-slate-600 hover:text-indigo-700 text-xs font-medium rounded-lg transition-all truncate"
             >
                <div className="flex-none">{action.icon}</div>
                <span className="truncate">{action.label}</span>
             </button>
         ))}
      </div>
    </div>
  );
};