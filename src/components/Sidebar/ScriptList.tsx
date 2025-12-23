import { useScriptStore } from '../../stores/scriptStore';

export function ScriptList() {
  const {
    scripts,
    currentScriptId,
    isLoadingScripts,
    loadScript,
    createNewScript,
  } = useScriptStore();

  const handleNewScript = async () => {
    await createNewScript();
  };

  const formatDate = (date: Date) => {
    const d = new Date(date);
    return d.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <button
          onClick={handleNewScript}
          className="w-full px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 text-sm font-medium"
        >
          + New Script
        </button>
      </div>

      {/* Script List */}
      <div className="flex-1 overflow-auto">
        {isLoadingScripts ? (
          <div className="p-4 text-center text-gray-500 dark:text-gray-400 text-sm">
            Loading scripts...
          </div>
        ) : scripts.length === 0 ? (
          <div className="p-4 text-center text-gray-500 dark:text-gray-400 text-sm">
            No scripts yet.
            <br />
            Create one to get started!
          </div>
        ) : (
          <ul className="py-2">
            {scripts.map((script) => (
              <li key={script.id}>
                <button
                  onClick={() => loadScript(script.id)}
                  className={`w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700 ${
                    currentScriptId === script.id
                      ? 'bg-indigo-50 dark:bg-indigo-900/30 border-r-2 border-indigo-600'
                      : ''
                  }`}
                >
                  <div className="font-medium text-gray-900 dark:text-white truncate">
                    {script.title || 'Untitled'}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {formatDate(script.updatedAt)}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700 text-xs text-gray-500 dark:text-gray-400">
        {scripts.length} script{scripts.length !== 1 ? 's' : ''}
      </div>
    </div>
  );
}
