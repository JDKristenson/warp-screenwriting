import { Node, mergeAttributes } from '@tiptap/core';

export interface SceneHeadingOptions {
  HTMLAttributes: Record<string, unknown>;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    sceneHeading: {
      setSceneHeading: () => ReturnType;
      toggleSceneHeading: () => ReturnType;
    };
  }
}

export const SceneHeading = Node.create<SceneHeadingOptions>({
  name: 'sceneHeading',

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
        tag: 'p.screenplay-scene-heading',
      },
      {
        tag: 'div[data-type="scene-heading"]',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'p',
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        class: 'screenplay-scene-heading',
        'data-type': 'scene-heading',
      }),
      0,
    ];
  },

  addCommands() {
    return {
      setSceneHeading:
        () =>
        ({ commands }) => {
          return commands.setNode(this.name);
        },
      toggleSceneHeading:
        () =>
        ({ commands }) => {
          return commands.toggleNode(this.name, 'paragraph');
        },
    };
  },

  addKeyboardShortcuts() {
    return {
      'Mod-1': () => this.editor.commands.setSceneHeading(),
    };
  },
});
