import { useEffect, useRef, useCallback } from 'react';
import { Editor } from '@tiptap/react';
import { useScriptStore } from '../stores/scriptStore';

const AUTOSAVE_DELAY = 2000; // 2 seconds

export function useAutosave(editor: Editor | null) {
  const { currentScriptId, updateContent, setSaveStatus } = useScriptStore();
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastContentRef = useRef<string>('');

  const save = useCallback(async () => {
    if (!editor || !currentScriptId) return;

    const content = JSON.stringify(editor.getJSON());
    
    // Only save if content actually changed
    if (content === lastContentRef.current) return;
    
    lastContentRef.current = content;
    await updateContent(content);
  }, [editor, currentScriptId, updateContent]);

  const debouncedSave = useCallback(() => {
    // Mark as unsaved immediately
    setSaveStatus('unsaved');

    // Clear existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Set new timeout
    timeoutRef.current = setTimeout(() => {
      save();
    }, AUTOSAVE_DELAY);
  }, [save, setSaveStatus]);

  // Subscribe to editor updates
  useEffect(() => {
    if (!editor) return;

    // Store initial content
    lastContentRef.current = JSON.stringify(editor.getJSON());

    const handleUpdate = () => {
      debouncedSave();
    };

    editor.on('update', handleUpdate);

    return () => {
      editor.off('update', handleUpdate);
      
      // Clear timeout on unmount
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [editor, debouncedSave]);

  // Save immediately on unmount or script change
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        // Trigger immediate save
        save();
      }
    };
  }, [save, currentScriptId]);

  return { save };
}
