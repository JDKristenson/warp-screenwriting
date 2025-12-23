import { useEffect, useState } from 'react';
import { Editor } from '@tiptap/react';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { AppHeader } from './components/Header/AppHeader';
import { SidebarTabs } from './components/Sidebar/SidebarTabs';
import { ScreenplayEditor } from './components/Editor/ScreenplayEditor';
import { AIPanel } from './components/Sidebar/AIPanel';
import { SettingsModal } from './components/Settings/SettingsModal';
import { useScriptStore } from './stores/scriptStore';
import { useSettingsStore } from './stores/settingsStore';

function App() {
  const {
    currentScript,
    loadScripts,
    updateTitle,
    createNewScript,
  } = useScriptStore();
  
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [aiPanelOpen, setAiPanelOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editor, setEditor] = useState<Editor | null>(null);
  const { googleClientId } = useSettingsStore();

  // Load scripts on mount
  useEffect(() => {
    loadScripts().then(() => {
      // If no scripts exist, create a welcome script
      const { scripts } = useScriptStore.getState();
      if (scripts.length === 0) {
        createNewScript('My First Screenplay');
      }
    });
  }, [loadScripts, createNewScript]);

  const handleTitleChange = (title: string) => {
    updateTitle(title);
  };

  const content = (
    <div className="h-screen flex flex-col bg-gray-100 dark:bg-gray-900">
      <AppHeader
        scriptTitle={currentScript?.title || 'Untitled Screenplay'}
        onTitleChange={handleTitleChange}
        onSettingsClick={() => setSettingsOpen(true)}
      />
      
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar Toggle (mobile) */}
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="lg:hidden fixed bottom-4 left-4 z-50 p-3 bg-indigo-600 text-white rounded-full shadow-lg"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        {/* Sidebar */}
        <div className={`${sidebarOpen ? 'block' : 'hidden'} lg:block`}>
          <SidebarTabs />
        </div>

        {/* Main Editor Area */}
        <div className="flex-1 overflow-hidden">
          <ScreenplayEditor onEditorReady={setEditor} />
        </div>

        {/* AI Panel */}
        {aiPanelOpen && (
          <div className="w-80 border-l border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
            <div className="h-full flex flex-col">
              <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
                <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                  AI Assistant
                </h2>
                <button
                  onClick={() => setAiPanelOpen(false)}
                  className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="flex-1 overflow-hidden">
                <AIPanel editor={editor} />
              </div>
            </div>
          </div>
        )}

        {/* AI Panel Toggle (floating button) */}
        {!aiPanelOpen && (
          <button
            onClick={() => setAiPanelOpen(true)}
            className="fixed bottom-4 right-4 p-4 bg-indigo-600 text-white rounded-full shadow-lg hover:bg-indigo-700 z-50"
            title="Open AI Assistant"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
          </button>
        )}
      </div>

      {/* Settings Modal */}
      <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );

  // Wrap with Google OAuth Provider if client ID is available
  if (googleClientId) {
    return (
      <GoogleOAuthProvider clientId={googleClientId}>
        {content}
      </GoogleOAuthProvider>
    );
  }

  return content;
}

export default App;
