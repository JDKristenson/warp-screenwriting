import { Extension } from '@tiptap/core';

/**
 * SmartEnter Extension
 * 
 * Handles intelligent element transitions when pressing Enter:
 * - After Character → create Dialogue
 * - After Dialogue → create Action (or Character if empty)
 * - After Parenthetical → create Dialogue
 * - After Action → create Action
 * - After Scene Heading → create Action
 * - After Transition → create Scene Heading
 * 
 * Tab cycles through element types at current cursor position.
 */

const ELEMENT_CYCLE = [
  'action',
  'sceneHeading',
  'character',
  'dialogue',
  'parenthetical',
  'transition',
] as const;

type ElementType = typeof ELEMENT_CYCLE[number] | 'paragraph';

function getNextElementType(currentType: ElementType): ElementType {
  // Smart defaults based on screenplay conventions
  switch (currentType) {
    case 'character':
      return 'dialogue';
    case 'dialogue':
      return 'action';
    case 'parenthetical':
      return 'dialogue';
    case 'sceneHeading':
      return 'action';
    case 'transition':
      return 'sceneHeading';
    case 'action':
    default:
      return 'action';
  }
}

function getCycleNextType(currentType: ElementType): ElementType {
  const currentIndex = ELEMENT_CYCLE.indexOf(currentType as typeof ELEMENT_CYCLE[number]);
  if (currentIndex === -1) {
    return 'action';
  }
  const nextIndex = (currentIndex + 1) % ELEMENT_CYCLE.length;
  return ELEMENT_CYCLE[nextIndex];
}

function getCyclePrevType(currentType: ElementType): ElementType {
  const currentIndex = ELEMENT_CYCLE.indexOf(currentType as typeof ELEMENT_CYCLE[number]);
  if (currentIndex === -1) {
    return 'action';
  }
  const prevIndex = (currentIndex - 1 + ELEMENT_CYCLE.length) % ELEMENT_CYCLE.length;
  return ELEMENT_CYCLE[prevIndex];
}

export const SmartEnter = Extension.create({
  name: 'smartEnter',

  addKeyboardShortcuts() {
    return {
      // Smart Enter: create appropriate next element
      Enter: ({ editor }) => {
        const { selection } = editor.state;
        const { $from } = selection;
        const currentNode = $from.parent;
        const currentType = currentNode.type.name as ElementType;
        const isEmpty = currentNode.textContent.length === 0;

        // If current line is empty, convert it instead of creating new
        if (isEmpty && currentType !== 'paragraph') {
          const nextType = getCycleNextType(currentType);
          return editor.commands.setNode(nextType);
        }

        // Get the appropriate next element type
        const nextType = getNextElementType(currentType);

        // Insert a new paragraph first, then convert it
        return editor.chain()
          .splitBlock()
          .setNode(nextType)
          .run();
      },

      // Tab: cycle to next element type
      Tab: ({ editor }) => {
        const { selection } = editor.state;
        const { $from } = selection;
        const currentNode = $from.parent;
        const currentType = currentNode.type.name as ElementType;

        const nextType = getCycleNextType(currentType);
        return editor.commands.setNode(nextType);
      },

      // Shift+Tab: cycle to previous element type
      'Shift-Tab': ({ editor }) => {
        const { selection } = editor.state;
        const { $from } = selection;
        const currentNode = $from.parent;
        const currentType = currentNode.type.name as ElementType;

        const prevType = getCyclePrevType(currentType);
        return editor.commands.setNode(prevType);
      },

      // Double Enter on empty dialogue creates new character (for back-and-forth dialogue)
      'Mod-Enter': ({ editor }) => {
        return editor.chain()
          .splitBlock()
          .setNode('character')
          .run();
      },
    };
  },
});
