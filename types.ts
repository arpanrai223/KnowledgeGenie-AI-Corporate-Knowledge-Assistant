import React from 'react';

export enum Role {
  USER = 'user',
  MODEL = 'model'
}

export interface Attachment {
  id: string;
  file: File;
  previewUrl?: string; // For images
  base64: string;
  mimeType: string;
  type: 'image' | 'document' | 'spreadsheet' | 'text';
}

export interface Message {
  id: string;
  role: Role;
  text: string;
  attachments?: Attachment[];
  timestamp: Date;
  isStreaming?: boolean;
}

export interface ChatSessionState {
  messages: Message[];
  isLoading: boolean;
}

export interface KnowledgeSource {
  id: string;
  name: string;
  icon: React.ReactNode;
  connected: boolean;
  color: string;
}