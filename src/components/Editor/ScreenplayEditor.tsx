import { useEffect, useMemo } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import { FormattingToolbar } from './FormattingToolbar';
import {
  SceneHeading,
  Action,
  Character,
  Dialogue,
  Parenthetical,
  Transition,
  SmartEnter,
} from './extensions';
import { useScriptStore } from '../../stores/scriptStore';
import { useAutosave } from '../../hooks/useAutosave';

// Default content for new scripts
const defaultContent = {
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
};

import { Editor } from '@tiptap/react';

interface ScreenplayEditorProps {
  onEditorReady?: (editor: Editor) => void;
}

export function ScreenplayEditor({ onEditorReady }: ScreenplayEditorProps = {}) {
  const { currentScript, currentScriptId } = useScriptStore();

  // Parse content from store or use default
  const initialContent = useMemo(() => {
    if (currentScript?.content) {
      try {
        return JSON.parse(currentScript.content);
      } catch {
        return defaultContent;
      }
    }
    return defaultContent;
  }, [currentScript?.content]);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        // Disable features we're replacing with screenplay elements
        blockquote: false,
        bulletList: false,
        orderedList: false,
        listItem: false,
        codeBlock: false,
        code: false,
        horizontalRule: false,
        heading: false,
      }),
      Placeholder.configure({
        placeholder: 'Start writing your screenplay... (INT. LOCATION - TIME)',
        showOnlyWhenEditable: true,
        showOnlyCurrent: true,
      }),
      // Screenplay-specific extensions
      SceneHeading,
      Action,
      Character,
      Dialogue,
      Parenthetical,
      Transition,
      SmartEnter,
    ],
    content: initialContent,
    editorProps: {
      attributes: {
        class: 'tiptap',
      },
    },
  });

  // Set up autosave
  useAutosave(editor);

  // Notify parent when editor is ready
  useEffect(() => {
    if (editor && onEditorReady) {
      onEditorReady(editor);
    }
  }, [editor, onEditorReady]);

  // Update editor content when switching scripts
  useEffect(() => {
    if (editor && currentScript?.content) {
      try {
        const content = JSON.parse(currentScript.content);
        // Only update if content is different (prevents infinite loops)
        const currentContent = JSON.stringify(editor.getJSON());
        if (currentContent !== currentScript.content) {
          editor.commands.setContent(content);
        }
      } catch (e) {
        console.error('Failed to parse script content:', e);
      }
    }
  }, [editor, currentScriptId]); // Only trigger on script ID change, not content

  if (!editor) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-gray-500">Loading editor...</p>
      </div>
    );
  }

  if (!currentScript) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <p className="text-gray-500 mb-4">No script selected</p>
          <p className="text-sm text-gray-400">Create a new script to get started</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <FormattingToolbar editor={editor} />
      <div className="flex-1 overflow-auto bg-gray-100 dark:bg-gray-900 py-8">
        <div className="screenplay-page">
          <EditorContent editor={editor} />
        </div>
      </div>
    </div>
  );
}
