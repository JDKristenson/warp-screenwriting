import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SettingsState {
  // AI Settings
  aiEnabled: boolean;
  anthropicApiKey: string | null;
  
  // Google Drive Settings
  googleClientId: string | null;
  googleDriveEnabled: boolean;
  
  // UI Settings
  theme: 'light' | 'dark' | 'system';
  
  // Actions
  setAiEnabled: (enabled: boolean) => void;
  setAnthropicApiKey: (key: string) => void;
  setGoogleClientId: (id: string) => void;
  setGoogleDriveEnabled: (enabled: boolean) => void;
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      // Initial state
      aiEnabled: true,
      anthropicApiKey: null,
      googleClientId: null,
      googleDriveEnabled: false,
      theme: 'system',

      // Actions
      setAiEnabled: (enabled) => set({ aiEnabled: enabled }),
      setAnthropicApiKey: (key) => set({ anthropicApiKey: key }),
      setGoogleClientId: (id) => set({ googleClientId: id }),
      setGoogleDriveEnabled: (enabled) => set({ googleDriveEnabled: enabled }),
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: 'warp-settings', // localStorage key
    }
  )
);
