import { Node, mergeAttributes } from '@tiptap/core';

export interface CharacterOptions {
  HTMLAttributes: Record<string, unknown>;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    character: {
      setCharacter: () => ReturnType;
      toggleCharacter: () => ReturnType;
    };
  }
}

export const Character = Node.create<CharacterOptions>({
  name: 'character',

  group: 'block',

  content: 'inline*',

  defining: true,

  addOptions() {
    return {
      HTMLAttributes: {},
    };
  },

  parseHTML() {
    return [
      {
        tag: 'p.screenplay-character',
      },
      {
        tag: 'div[data-type="character"]',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'p',
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        class: 'screenplay-character',
        'data-type': 'character',
      }),
      0,
    ];
  },

  addCommands() {
    return {
      setCharacter:
        () =>
        ({ commands }) => {
          return commands.setNode(this.name);
        },
      toggleCharacter:
        () =>
        ({ commands }) => {
          return commands.toggleNode(this.name, 'paragraph');
        },
    };
  },

  addKeyboardShortcuts() {
    return {
      'Mod-3': () => this.editor.commands.setCharacter(),
    };
  },
});
