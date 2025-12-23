import { create } from 'zustand';
import {
  getAllScripts,
  getScript,
  createScript,
  updateScriptContent,
  updateScriptTitle,
  deleteScript,
  type ScriptRecord,
} from '../services/storage/localDb';

export type SaveStatus = 'saved' | 'saving' | 'unsaved' | 'error';

interface ScriptState {
  // Script list
  scripts: ScriptRecord[];
  isLoadingScripts: boolean;

  // Current script
  currentScriptId: string | null;
  currentScript: ScriptRecord | null;
  
  // Save status
  saveStatus: SaveStatus;
  lastSavedAt: Date | null;

  // Actions
  loadScripts: () => Promise<void>;
  loadScript: (id: string) => Promise<void>;
  createNewScript: (title?: string) => Promise<ScriptRecord>;
  updateContent: (content: string) => Promise<void>;
  updateTitle: (title: string) => Promise<void>;
  deleteCurrentScript: () => Promise<void>;
  setSaveStatus: (status: SaveStatus) => void;
}

// Default empty document
const emptyDocument = JSON.stringify({
  type: 'doc',
  content: [
    {
      type: 'sceneHeading',
      content: [{ type: 'text', text: 'INT. LOCATION - DAY' }],
    },
    {
      type: 'action',
      content: [{ type: 'text', text: 'Description of the scene.' }],
    },
  ],
});

export const useScriptStore = create<ScriptState>((set, get) => ({
  // Initial state
  scripts: [],
  isLoadingScripts: true,
  currentScriptId: null,
  currentScript: null,
  saveStatus: 'saved',
  lastSavedAt: null,

  // Load all scripts from IndexedDB
  loadScripts: async () => {
    set({ isLoadingScripts: true });
    try {
      const scripts = await getAllScripts();
      set({ scripts, isLoadingScripts: false });
      
      // Auto-load first script if none selected
      if (scripts.length > 0 && !get().currentScriptId) {
        await get().loadScript(scripts[0].id);
      }
    } catch (error) {
      console.error('Failed to load scripts:', error);
      set({ isLoadingScripts: false });
    }
  },

  // Load a specific script
  loadScript: async (id: string) => {
    try {
      const script = await getScript(id);
      if (script) {
        set({
          currentScriptId: id,
          currentScript: script,
          saveStatus: 'saved',
          lastSavedAt: script.updatedAt,
        });
      }
    } catch (error) {
      console.error('Failed to load script:', error);
    }
  },

  // Create a new script
  createNewScript: async (title = 'Untitled Screenplay') => {
    try {
      const script = await createScript(title, emptyDocument);
      
      // Refresh script list and select new script
      const scripts = await getAllScripts();
      set({
        scripts,
        currentScriptId: script.id,
        currentScript: script,
        saveStatus: 'saved',
        lastSavedAt: script.createdAt,
      });
      
      return script;
    } catch (error) {
      console.error('Failed to create script:', error);
      throw error;
    }
  },

  // Update script content (called by autosave)
  updateContent: async (content: string) => {
    const { currentScriptId, currentScript } = get();
    if (!currentScriptId || !currentScript) return;

    set({ saveStatus: 'saving' });

    try {
      await updateScriptContent(currentScriptId, content);
      const now = new Date();
      
      set({
        saveStatus: 'saved',
        lastSavedAt: now,
        currentScript: {
          ...currentScript,
          content,
          updatedAt: now,
        },
      });

      // Update in scripts list
      set((state) => ({
        scripts: state.scripts.map((s) =>
          s.id === currentScriptId
            ? { ...s, content, updatedAt: now }
            : s
        ),
      }));
    } catch (error) {
      console.error('Failed to save content:', error);
      set({ saveStatus: 'error' });
    }
  },

  // Update script title
  updateTitle: async (title: string) => {
    const { currentScriptId, currentScript } = get();
    if (!currentScriptId || !currentScript) return;

    try {
      await updateScriptTitle(currentScriptId, title);
      const now = new Date();

      set({
        currentScript: {
          ...currentScript,
          title,
          updatedAt: now,
        },
      });

      // Update in scripts list
      set((state) => ({
        scripts: state.scripts.map((s) =>
          s.id === currentScriptId
            ? { ...s, title, updatedAt: now }
            : s
        ),
      }));
    } catch (error) {
      console.error('Failed to update title:', error);
    }
  },

  // Delete current script
  deleteCurrentScript: async () => {
    const { currentScriptId, scripts } = get();
    if (!currentScriptId) return;

    try {
      await deleteScript(currentScriptId);
      
      const remainingScripts = scripts.filter((s) => s.id !== currentScriptId);
      set({ scripts: remainingScripts });

      // Load another script or clear
      if (remainingScripts.length > 0) {
        await get().loadScript(remainingScripts[0].id);
      } else {
        set({
          currentScriptId: null,
          currentScript: null,
        });
      }
    } catch (error) {
      console.error('Failed to delete script:', error);
    }
  },

  setSaveStatus: (status: SaveStatus) => set({ saveStatus: status }),
}));
