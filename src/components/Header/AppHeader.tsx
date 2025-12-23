import { useRef, useState } from 'react';
import { importPDF } from '../../services/pdf/pdfImporter';
import { downloadPDF } from '../../services/pdf/pdfExporter';
import { useScriptStore } from '../../stores/scriptStore';
import { createScript } from '../../services/storage/localDb';

interface AppHeaderProps {
  scriptTitle: string;
  onTitleChange?: (title: string) => void;
  onSettingsClick?: () => void;
}

export function AppHeader({ scriptTitle, onTitleChange, onSettingsClick }: AppHeaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isImporting, setIsImporting] = useState(false);
  const { currentScript, loadScripts, loadScript } = useScriptStore();

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    try {
      const result = await importPDF(file);
      
      if (result.success) {
        // Create new script with imported content
        const script = await createScript(
          result.title,
          JSON.stringify(result.content)
        );
        
        // Refresh script list and select new script
        await loadScripts();
        await loadScript(script.id);
        
        alert(`Successfully imported "${result.title}" (${result.pageCount} pages)`);
      } else {
        alert(`Import failed: ${result.error}`);
      }
    } catch (error) {
      console.error('Import error:', error);
      alert('Failed to import PDF');
    } finally {
      setIsImporting(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleExport = () => {
    if (!currentScript?.content) {
      alert('No script to export');
      return;
    }

    try {
      const document = JSON.parse(currentScript.content);
      downloadPDF(document, currentScript.title || 'Untitled');
    } catch (error) {
      console.error('Export error:', error);
      alert('Failed to export PDF');
    }
  };

  return (
    <header className="h-14 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex items-center px-4 gap-4">
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Logo */}
      <div className="flex items-center gap-2">
        <svg
          className="w-8 h-8 text-indigo-600"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
          />
        </svg>
        <span className="font-semibold text-gray-900 dark:text-white">
          Warp Screenwriting
        </span>
      </div>

      {/* Script Title */}
      <div className="flex-1 flex justify-center">
        <input
          type="text"
          value={scriptTitle}
          onChange={(e) => onTitleChange?.(e.target.value)}
          className="text-center text-lg font-medium bg-transparent border-none outline-none text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 rounded px-2"
          placeholder="Untitled Screenplay"
        />
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2">
        <button
          onClick={handleImportClick}
          disabled={isImporting}
          className="px-3 py-1.5 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded disabled:opacity-50"
        >
          {isImporting ? 'Importing...' : 'Import PDF'}
        </button>
        <button
          onClick={handleExport}
          className="px-3 py-1.5 text-sm bg-indigo-600 text-white hover:bg-indigo-700 rounded"
        >
          Export PDF
        </button>
        {onSettingsClick && (
          <button
            onClick={onSettingsClick}
            className="p-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
            title="Settings"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </button>
        )}
      </div>
    </header>
  );
}
