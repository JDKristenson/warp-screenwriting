/**
 * Screenplay Parser
 * 
 * Detects screenplay element types from raw text based on:
 * - Line content patterns (INT./EXT., character names, etc.)
 * - Indentation/positioning
 * - Context (what comes before/after)
 */

export type ElementType =
  | 'sceneHeading'
  | 'action'
  | 'character'
  | 'dialogue'
  | 'parenthetical'
  | 'transition';

export interface ParsedElement {
  type: ElementType;
  text: string;
  rawText: string;
  lineNumber: number;
}

export interface ParsedScreenplay {
  title: string;
  elements: ParsedElement[];
}

// Patterns for detecting element types
const SCENE_HEADING_PATTERN = /^(INT\.|EXT\.|INT\/EXT\.|I\/E\.)[\s.]/i;
const TRANSITION_PATTERN = /^(CUT TO:|FADE IN:|FADE OUT:|FADE TO:|DISSOLVE TO:|SMASH CUT:|MATCH CUT:|JUMP CUT:|TIME CUT:)$/i;
const TRANSITION_SUFFIX_PATTERN = /(CUT TO:|FADE OUT:?|DISSOLVE TO:)$/i;
const PARENTHETICAL_PATTERN = /^\s*\([^)]+\)\s*$/;
const CHARACTER_PATTERN = /^[A-Z][A-Z\s.'()-]+$/; // All caps, may include (V.O.), (O.S.), etc.

// TextLine interface for future position-based parsing
// interface TextLine {
//   text: string;
//   x: number;
//   y: number;
//   lineNumber: number;
// }

/**
 * Parse raw text lines into screenplay elements
 */
export function parseScreenplayText(lines: string[]): ParsedScreenplay {
  const elements: ParsedElement[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    const lineNumber = i + 1;

    // Skip empty lines
    if (!line) {
      i++;
      continue;
    }

    // Scene Heading (slugline)
    if (SCENE_HEADING_PATTERN.test(line)) {
      elements.push({
        type: 'sceneHeading',
        text: line.toUpperCase(),
        rawText: line,
        lineNumber,
      });
      i++;
      continue;
    }

    // Transition
    if (TRANSITION_PATTERN.test(line) || TRANSITION_SUFFIX_PATTERN.test(line)) {
      elements.push({
        type: 'transition',
        text: line.toUpperCase(),
        rawText: line,
        lineNumber,
      });
      i++;
      continue;
    }

    // Character name (followed by dialogue or parenthetical)
    if (CHARACTER_PATTERN.test(line) && isLikelyCharacter(line, lines, i)) {
      elements.push({
        type: 'character',
        text: line,
        rawText: line,
        lineNumber,
      });
      i++;

      // Check for parenthetical
      if (i < lines.length) {
        const nextLine = lines[i].trim();
        if (PARENTHETICAL_PATTERN.test(nextLine)) {
          // Remove parentheses for storage
          const parenText = nextLine.replace(/^\s*\(/, '').replace(/\)\s*$/, '');
          elements.push({
            type: 'parenthetical',
            text: parenText,
            rawText: nextLine,
            lineNumber: i + 1,
          });
          i++;
        }
      }

      // Collect dialogue (may span multiple lines)
      const dialogueLines: string[] = [];
      while (i < lines.length) {
        const dialogueLine = lines[i].trim();
        
        // Stop at empty line, new character, scene heading, or transition
        if (!dialogueLine) break;
        if (CHARACTER_PATTERN.test(dialogueLine) && isLikelyCharacter(dialogueLine, lines, i)) break;
        if (SCENE_HEADING_PATTERN.test(dialogueLine)) break;
        if (TRANSITION_PATTERN.test(dialogueLine)) break;
        
        // Check for parenthetical within dialogue
        if (PARENTHETICAL_PATTERN.test(dialogueLine)) {
          // Save current dialogue if any
          if (dialogueLines.length > 0) {
            elements.push({
              type: 'dialogue',
              text: dialogueLines.join(' '),
              rawText: dialogueLines.join('\n'),
              lineNumber: i,
            });
            dialogueLines.length = 0;
          }
          // Add parenthetical
          const parenText = dialogueLine.replace(/^\s*\(/, '').replace(/\)\s*$/, '');
          elements.push({
            type: 'parenthetical',
            text: parenText,
            rawText: dialogueLine,
            lineNumber: i + 1,
          });
          i++;
          continue;
        }

        dialogueLines.push(dialogueLine);
        i++;
      }

      if (dialogueLines.length > 0) {
        elements.push({
          type: 'dialogue',
          text: dialogueLines.join(' '),
          rawText: dialogueLines.join('\n'),
          lineNumber: lineNumber + 1,
        });
      }
      continue;
    }

    // Default to action
    const actionLines: string[] = [line];
    i++;
    
    // Collect consecutive action lines
    while (i < lines.length) {
      const nextLine = lines[i].trim();
      
      // Stop at empty line or other element types
      if (!nextLine) break;
      if (SCENE_HEADING_PATTERN.test(nextLine)) break;
      if (TRANSITION_PATTERN.test(nextLine)) break;
      if (CHARACTER_PATTERN.test(nextLine) && isLikelyCharacter(nextLine, lines, i)) break;
      
      actionLines.push(nextLine);
      i++;
    }

    elements.push({
      type: 'action',
      text: actionLines.join(' '),
      rawText: actionLines.join('\n'),
      lineNumber,
    });
  }

  return {
    title: extractTitle(elements),
    elements,
  };
}

/**
 * Check if an all-caps line is likely a character name
 * (as opposed to an action line that happens to be all caps)
 */
function isLikelyCharacter(line: string, lines: string[], index: number): boolean {
  // Too long for a character name
  if (line.length > 40) return false;
  
  // Contains common non-character words
  const nonCharacterWords = ['THE', 'AND', 'BUT', 'WITH', 'FROM', 'INTO', 'THEN'];
  const words = line.split(/\s+/);
  if (words.length > 1 && nonCharacterWords.some(w => words.includes(w))) {
    // Could still be character with extension like "JOHN AND MARY"
    if (!line.includes('(') && words.length > 3) return false;
  }

  // Check if followed by dialogue-like content
  if (index + 1 < lines.length) {
    const nextLine = lines[index + 1].trim();
    // If next line exists and isn't all caps, it's likely dialogue
    if (nextLine && !CHARACTER_PATTERN.test(nextLine) && !SCENE_HEADING_PATTERN.test(nextLine)) {
      return true;
    }
    // Parenthetical follows
    if (PARENTHETICAL_PATTERN.test(nextLine)) {
      return true;
    }
  }

  return false;
}

/**
 * Try to extract a title from the screenplay
 */
function extractTitle(elements: ParsedElement[]): string {
  // Look for a title in the first few elements
  // Often it's centered text before the first scene heading
  const firstSceneIndex = elements.findIndex(e => e.type === 'sceneHeading');
  if (firstSceneIndex > 0) {
    const potentialTitle = elements[0];
    if (potentialTitle.type === 'action' && potentialTitle.text.length < 100) {
      return potentialTitle.text;
    }
  }
  return 'Imported Screenplay';
}

/**
 * Convert parsed screenplay to TipTap document format
 */
export function toTipTapDocument(parsed: ParsedScreenplay): object {
  return {
    type: 'doc',
    content: parsed.elements.map(element => ({
      type: element.type,
      content: element.text ? [{ type: 'text', text: element.text }] : [],
    })),
  };
}
