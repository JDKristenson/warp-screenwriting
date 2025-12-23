/**
 * Claude API Service
 * 
 * Handles interactions with Anthropic's Claude API for screenplay suggestions.
 * Uses streaming for real-time feedback.
 */

import Anthropic from '@anthropic-ai/sdk';

export type SuggestionType = 'dialogue' | 'scene' | 'plot' | 'character';

export interface SceneContext {
  currentScene: string;
  previousScenes: string[];
  characters: string[];
}

export interface SuggestionRequest {
  type: SuggestionType;
  context: SceneContext;
  userPrompt?: string;
}

export interface SuggestionResponse {
  suggestion: string;
  type: SuggestionType;
}

/**
 * Extract screenplay context from TipTap document
 */
export function extractContext(content: any, _cursorPosition?: number): SceneContext {
  const nodes = content?.content || [];
  
  const characters = new Set<string>();
  const scenes: string[] = [];
  let currentScene = '';
  
  for (const node of nodes) {
    const text = getNodeText(node);
    
    if (node.type === 'character') {
      characters.add(text);
    }
    
    if (node.type === 'sceneHeading') {
      if (currentScene) {
        scenes.push(currentScene);
      }
      currentScene = text + '\n';
    } else {
      currentScene += text + '\n';
    }
  }
  
  if (currentScene) {
    scenes.push(currentScene);
  }
  
  // Get last 2-3 scenes for context
  const previousScenes = scenes.slice(-3, -1);
  const lastScene = scenes[scenes.length - 1] || '';
  
  return {
    currentScene: lastScene,
    previousScenes,
    characters: Array.from(characters),
  };
}

function getNodeText(node: any): string {
  if (!node.content) return '';
  return node.content
    .map((n: any) => n.text || '')
    .join('')
    .trim();
}

/**
 * Build system prompt for Claude
 */
function buildSystemPrompt(): string {
  return `You are an expert screenwriting assistant. You help writers craft compelling screenplays by suggesting dialogue, plot developments, and character actions.

Key guidelines:
- Keep suggestions concise and focused (2-3 lines of dialogue, or 1-2 action beats)
- Match the tone and style of the existing script
- Ensure character voices remain consistent
- Follow industry-standard screenplay format
- Be creative but grounded in the story's logic
- Avoid clichés and predictable dialogue

When suggesting dialogue, write only the spoken words without character names or parentheticals.
When suggesting action, write vivid, visual descriptions in present tense.`;
}

/**
 * Build user prompt based on suggestion type
 */
function buildUserPrompt(request: SuggestionRequest): string {
  const { type, context, userPrompt } = request;
  
  let prompt = '';
  
  // Add context
  if (context.previousScenes.length > 0) {
    prompt += '## Previous scenes:\n';
    context.previousScenes.forEach((scene, i) => {
      prompt += `### Scene ${i + 1}:\n${scene}\n\n`;
    });
  }
  
  prompt += '## Current scene:\n';
  prompt += context.currentScene + '\n\n';
  
  if (context.characters.length > 0) {
    prompt += `## Characters introduced so far:\n${context.characters.join(', ')}\n\n`;
  }
  
  // Add type-specific instructions
  switch (type) {
    case 'dialogue':
      prompt += userPrompt 
        ? `Suggest dialogue for: ${userPrompt}`
        : 'Suggest the next line of dialogue. Provide only the spoken words, keeping it natural and character-appropriate.';
      break;
      
    case 'scene':
      prompt += userPrompt
        ? `Continue the scene: ${userPrompt}`
        : 'Suggest what happens next in this scene. Provide 1-2 action beats that advance the story.';
      break;
      
    case 'plot':
      prompt += userPrompt
        ? `Suggest plot directions: ${userPrompt}`
        : 'Suggest 3 different directions this story could go from here. Keep each suggestion to 1-2 sentences.';
      break;
      
    case 'character':
      prompt += userPrompt
        ? `Analyze character consistency: ${userPrompt}`
        : 'Analyze whether the character voices are consistent and suggest improvements if needed.';
      break;
  }
  
  return prompt;
}

/**
 * Get AI suggestion from Claude (streaming)
 */
export async function getSuggestion(
  apiKey: string,
  request: SuggestionRequest,
  onChunk?: (text: string) => void
): Promise<SuggestionResponse> {
  const client = new Anthropic({
    apiKey,
    dangerouslyAllowBrowser: true, // Note: In production, proxy through backend
  });
  
  const systemPrompt = buildSystemPrompt();
  const userPrompt = buildUserPrompt(request);
  
  let fullResponse = '';
  
  const stream = await client.messages.stream({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1024,
    system: systemPrompt,
    messages: [
      {
        role: 'user',
        content: userPrompt,
      },
    ],
  });
  
  for await (const chunk of stream) {
    if (
      chunk.type === 'content_block_delta' &&
      chunk.delta.type === 'text_delta'
    ) {
      const text = chunk.delta.text;
      fullResponse += text;
      onChunk?.(text);
    }
  }
  
  return {
    suggestion: fullResponse.trim(),
    type: request.type,
  };
}

/**
 * Quick dialogue suggestion (helper)
 */
export async function suggestDialogue(
  apiKey: string,
  context: SceneContext,
  characterName?: string,
  onChunk?: (text: string) => void
): Promise<string> {
  const prompt = characterName ? `for ${characterName}` : undefined;
  const response = await getSuggestion(
    apiKey,
    { type: 'dialogue', context, userPrompt: prompt },
    onChunk
  );
  return response.suggestion;
}

/**
 * Quick scene continuation suggestion (helper)
 */
export async function suggestNextBeat(
  apiKey: string,
  context: SceneContext,
  onChunk?: (text: string) => void
): Promise<string> {
  const response = await getSuggestion(
    apiKey,
    { type: 'scene', context },
    onChunk
  );
  return response.suggestion;
}

/**
 * Get multiple plot alternatives
 */
export async function suggestPlotAlternatives(
  apiKey: string,
  context: SceneContext,
  onChunk?: (text: string) => void
): Promise<string> {
  const response = await getSuggestion(
    apiKey,
    { type: 'plot', context },
    onChunk
  );
  return response.suggestion;
}
