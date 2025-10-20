export enum FileType {
  FOLDER = 'folder',
  IMAGE = 'image',
  TEXT = 'text',
  PDF = 'pdf',
  UNKNOWN = 'unknown',
}

// Represents the match metadata from Fuse.js for highlighting
export interface FuseMatch {
  indices: readonly [number, number][];
  key?: string;
}

export interface FileItem {
  id: string;
  name: string;
  type: FileType;
  size?: number; // in bytes
  lastModified: Date;
  parentId: string | null;
  content?: string; // for text files
  base64?: string; // for images
  mimeType?: string; // e.g., 'image/png'
  progress?: number; // Upload progress 0-100
  matches?: FuseMatch[]; // For search result highlighting
}

export type SortKey = 'name' | 'lastModified' | 'size';
export type SortOrder = 'asc' | 'desc';