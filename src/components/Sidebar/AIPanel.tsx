import { useState } from 'react';
import { Editor } from '@tiptap/react';
import { useSettingsStore } from '../../stores/settingsStore';
import {
  extractContext,
  getSuggestion,
  type SuggestionType,
} from '../../services/ai/claudeService';

interface AIPanelProps {
  editor: Editor | null;
}

export function AIPanel({ editor }: AIPanelProps) {
  const { aiEnabled, anthropicApiKey, setAnthropicApiKey } = useSettingsStore();
  const [isGenerating, setIsGenerating] = useState(false);
  const [suggestion, setSuggestion] = useState('');
  const [error, setError] = useState('');
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);
  const [tempApiKey, setTempApiKey] = useState('');

  const handleGenerate = async (type: SuggestionType) => {
    if (!editor) return;
    
    if (!anthropicApiKey) {
      setShowApiKeyInput(true);
      setError('Please enter your Anthropic API key');
      return;
    }

    setIsGenerating(true);
    setError('');
    setSuggestion('');

    try {
      const content = editor.getJSON();
      const context = extractContext(content);

      await getSuggestion(
        anthropicApiKey,
        { type, context },
        (chunk) => {
          setSuggestion((prev) => prev + chunk);
        }
      );
    } catch (err) {
      console.error('AI generation error:', err);
      setError(
        err instanceof Error 
          ? err.message 
          : 'Failed to generate suggestion'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAccept = () => {
    if (!editor || !suggestion) return;

    // Insert suggestion at cursor
    editor.chain().focus().insertContent(suggestion).run();
    setSuggestion('');
  };

  const handleReject = () => {
    setSuggestion('');
  };

  const handleSaveApiKey = () => {
    if (tempApiKey.trim()) {
      setAnthropicApiKey(tempApiKey.trim());
      setShowApiKeyInput(false);
      setTempApiKey('');
      setError('');
    }
  };

  if (!aiEnabled) {
    return (
      <div className="p-4 text-sm text-gray-500 dark:text-gray-400">
        AI suggestions are disabled. Enable them in settings.
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
          AI Assistant
        </h3>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          Powered by Claude
        </p>
      </div>

      {/* API Key Input */}
      {showApiKeyInput && (
        <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 border-b border-yellow-200 dark:border-yellow-800">
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
            Anthropic API Key
          </label>
          <input
            type="password"
            value={tempApiKey}
            onChange={(e) => setTempApiKey(e.target.value)}
            placeholder="sk-ant-..."
            className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
          />
          <button
            onClick={handleSaveApiKey}
            className="mt-2 w-full px-3 py-1.5 text-sm bg-indigo-600 text-white rounded hover:bg-indigo-700"
          >
            Save Key
          </button>
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">
            Get your API key from{' '}
            <a
              href="https://console.anthropic.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              console.anthropic.com
            </a>
          </p>
        </div>
      )}

      {/* Suggestion Buttons */}
      <div className="p-4 space-y-2">
        <button
          onClick={() => handleGenerate('dialogue')}
          disabled={isGenerating}
          className="w-full px-3 py-2 text-sm text-left bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50"
        >
          💬 Suggest Dialogue
        </button>
        <button
          onClick={() => handleGenerate('scene')}
          disabled={isGenerating}
          className="w-full px-3 py-2 text-sm text-left bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50"
        >
          🎬 Continue Scene
        </button>
        <button
          onClick={() => handleGenerate('plot')}
          disabled={isGenerating}
          className="w-full px-3 py-2 text-sm text-left bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50"
        >
          🌟 Plot Alternatives
        </button>
        <button
          onClick={() => handleGenerate('character')}
          disabled={isGenerating}
          className="w-full px-3 py-2 text-sm text-left bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50"
        >
          👤 Character Analysis
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="mx-4 mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded">
          <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
        </div>
      )}

      {/* Suggestion Display */}
      {(suggestion || isGenerating) && (
        <div className="flex-1 flex flex-col overflow-hidden border-t border-gray-200 dark:border-gray-700">
          <div className="flex-1 overflow-auto p-4">
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <p className="text-sm text-gray-900 dark:text-white whitespace-pre-wrap font-mono">
                {suggestion}
                {isGenerating && <span className="animate-pulse">▊</span>}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          {suggestion && !isGenerating && (
            <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex gap-2">
              <button
                onClick={handleAccept}
                className="flex-1 px-3 py-2 text-sm bg-green-600 text-white rounded hover:bg-green-700"
              >
                ✓ Accept
              </button>
              <button
                onClick={handleReject}
                className="flex-1 px-3 py-2 text-sm bg-gray-600 text-white rounded hover:bg-gray-700"
              >
                ✕ Reject
              </button>
            </div>
          )}
        </div>
      )}

      {/* Empty State */}
      {!suggestion && !isGenerating && !error && (
        <div className="flex-1 flex items-center justify-center p-8 text-center">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Click a button above to get AI suggestions based on your current scene.
          </p>
        </div>
      )}
    </div>
  );
}
