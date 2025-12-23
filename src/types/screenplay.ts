// Screenplay element types following industry standards
export type ScreenplayElementType =
  | 'scene-heading'
  | 'action'
  | 'character'
  | 'dialogue'
  | 'parenthetical'
  | 'transition';

export interface ScreenplayElement {
  type: ScreenplayElementType;
  content: string;
  id: string;
}

export interface Script {
  id: string;
  title: string;
  content: ScreenplayElement[];
  createdAt: Date;
  updatedAt: Date;
  branchId: string;
}

export interface Branch {
  id: string;
  scriptId: string;
  name: string;
  parentBranchId: string | null;
  forkPointElementId: string | null;
  createdAt: Date;
}

export interface ScriptWithBranches {
  script: Script;
  branches: Branch[];
  currentBranchId: string;
}

// TipTap document structure
export interface TipTapDocument {
  type: 'doc';
  content: TipTapNode[];
}

export interface TipTapNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: TipTapNode[];
  text?: string;
}

// PDF parsing result
export interface ParsedScreenplay {
  title: string;
  elements: ScreenplayElement[];
  metadata?: {
    author?: string;
    pageCount?: number;
  };
}

// AI suggestion types
export interface AISuggestion {
  id: string;
  type: 'dialogue' | 'action' | 'scene' | 'plot';
  content: string;
  context: string;
  accepted: boolean | null;
  createdAt: Date;
}

// User settings
export interface UserSettings {
  storageMode: 'local' | 'google-drive' | 'both';
  theme: 'light' | 'dark' | 'system';
  aiEnabled: boolean;
  autoSaveInterval: number; // milliseconds
}
