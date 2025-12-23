import { Editor } from '@tiptap/react';
import { useScriptStore } from '../../stores/scriptStore';

interface FormattingToolbarProps {
  editor: Editor;
}

const elementTypes = [
  { id: 'sceneHeading', label: 'Scene', shortcut: '⌘1', command: 'setSceneHeading' },
  { id: 'action', label: 'Action', shortcut: '⌘2', command: 'setAction' },
  { id: 'character', label: 'Character', shortcut: '⌘3', command: 'setCharacter' },
  { id: 'dialogue', label: 'Dialogue', shortcut: '⌘4', command: 'setDialogue' },
  { id: 'parenthetical', label: 'Paren', shortcut: '⌘5', command: 'setParenthetical' },
  { id: 'transition', label: 'Transition', shortcut: '⌘6', command: 'setTransition' },
] as const;

type CommandName = typeof elementTypes[number]['command'];

export function FormattingToolbar({ editor }: FormattingToolbarProps) {
  const applyFormat = (command: CommandName) => {
    const cmd = editor.chain().focus();
    
    switch (command) {
      case 'setSceneHeading':
        cmd.setSceneHeading().run();
        break;
      case 'setAction':
        cmd.setAction().run();
        break;
      case 'setCharacter':
        cmd.setCharacter().run();
        break;
      case 'setDialogue':
        cmd.setDialogue().run();
        break;
      case 'setParenthetical':
        cmd.setParenthetical().run();
        break;
      case 'setTransition':
        cmd.setTransition().run();
        break;
    }
  };

  // Get current node type for active state
  const currentNodeType = editor.state.selection.$from.parent.type.name;

  return (
    <div className="formatting-toolbar">
      <span className="text-xs text-gray-500 dark:text-gray-400 mr-2 self-center">
        Format:
      </span>
      {elementTypes.map((element) => (
        <button
          key={element.id}
          onClick={() => applyFormat(element.command)}
          title={`${element.label} (${element.shortcut})`}
          className={currentNodeType === element.id ? 'active' : ''}
        >
          {element.label}
        </button>
      ))}
      <div className="ml-4 text-xs text-gray-400 self-center">
        Tab: cycle | Enter: smart next | ⌘+Enter: new character
      </div>
      <div className="flex-1" />
      <SaveStatusIndicator />
    </div>
  );
}

function SaveStatusIndicator() {
  const { saveStatus } = useScriptStore();

  const statusConfig = {
    saved: { className: 'saved', text: 'Saved' },
    saving: { className: 'saving', text: 'Saving...' },
    unsaved: { className: 'saving', text: 'Unsaved' },
    error: { className: 'error', text: 'Error saving' },
  };

  const config = statusConfig[saveStatus];

  return <span className={`save-status ${config.className}`}>{config.text}</span>;
}
