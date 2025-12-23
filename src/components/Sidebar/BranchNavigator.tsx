import { useEffect, useState } from 'react';
import { useBranchStore } from '../../stores/branchStore';
import { useScriptStore } from '../../stores/scriptStore';

export function BranchNavigator() {
  const { currentScript } = useScriptStore();
  const {
    branches,
    currentBranchId,
    isLoadingBranches,
    loadBranches,
    createBranch,
    switchBranch,
    renameBranch,
    deleteBranch,
  } = useBranchStore();

  const [showNewBranchInput, setShowNewBranchInput] = useState(false);
  const [newBranchName, setNewBranchName] = useState('');
  const [editingBranchId, setEditingBranchId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  // Load branches when script changes
  useEffect(() => {
    if (currentScript) {
      loadBranches(currentScript.id);
    }
  }, [currentScript?.id, loadBranches]);

  const handleCreateBranch = async () => {
    if (!newBranchName.trim()) return;

    try {
      await createBranch(newBranchName.trim());
      setNewBranchName('');
      setShowNewBranchInput(false);
    } catch (error) {
      console.error('Failed to create branch:', error);
      alert('Failed to create branch');
    }
  };

  const handleSwitchBranch = async (branchId: string) => {
    if (branchId === currentBranchId) return;
    
    try {
      await switchBranch(branchId);
    } catch (error) {
      console.error('Failed to switch branch:', error);
      alert('Failed to switch branch');
    }
  };

  const handleRename = async (branchId: string) => {
    if (!editingName.trim()) return;

    try {
      await renameBranch(branchId, editingName.trim());
      setEditingBranchId(null);
      setEditingName('');
    } catch (error) {
      console.error('Failed to rename branch:', error);
      alert('Failed to rename branch');
    }
  };

  const handleDelete = async (branchId: string) => {
    if (!confirm('Delete this branch? This cannot be undone.')) return;

    try {
      await deleteBranch(branchId);
    } catch (error) {
      console.error('Failed to delete branch:', error);
      alert(error instanceof Error ? error.message : 'Failed to delete branch');
    }
  };

  if (!currentScript) {
    return (
      <div className="p-4 text-sm text-gray-500 dark:text-gray-400">
        No script selected
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
            Branches
          </h3>
          <button
            onClick={() => setShowNewBranchInput(true)}
            className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            + New
          </button>
        </div>
        
        {showNewBranchInput && (
          <div className="mt-2">
            <input
              type="text"
              value={newBranchName}
              onChange={(e) => setNewBranchName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreateBranch();
                if (e.key === 'Escape') {
                  setShowNewBranchInput(false);
                  setNewBranchName('');
                }
              }}
              placeholder="Branch name"
              className="w-full px-2 py-1 text-xs border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
              autoFocus
            />
            <div className="flex gap-1 mt-1">
              <button
                onClick={handleCreateBranch}
                className="flex-1 px-2 py-1 text-xs bg-indigo-600 text-white rounded hover:bg-indigo-700"
              >
                Create
              </button>
              <button
                onClick={() => {
                  setShowNewBranchInput(false);
                  setNewBranchName('');
                }}
                className="flex-1 px-2 py-1 text-xs bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-300 dark:hover:bg-gray-600"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Branch List */}
      <div className="flex-1 overflow-auto">
        {isLoadingBranches ? (
          <div className="p-4 text-sm text-gray-500 dark:text-gray-400">
            Loading branches...
          </div>
        ) : branches.length === 0 ? (
          <div className="p-4 text-sm text-gray-500 dark:text-gray-400">
            No branches yet
          </div>
        ) : (
          <ul className="py-2">
            {branches.map((branch) => (
              <li
                key={branch.id}
                className={`group px-4 py-2 hover:bg-gray-50 dark:hover:bg-gray-700 ${
                  currentBranchId === branch.id
                    ? 'bg-indigo-50 dark:bg-indigo-900/30 border-l-2 border-indigo-600'
                    : ''
                }`}
              >
                {editingBranchId === branch.id ? (
                  <input
                    type="text"
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleRename(branch.id);
                      if (e.key === 'Escape') {
                        setEditingBranchId(null);
                        setEditingName('');
                      }
                    }}
                    onBlur={() => handleRename(branch.id)}
                    className="w-full px-2 py-1 text-xs border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800"
                    autoFocus
                  />
                ) : (
                  <div className="flex items-center justify-between">
                    <button
                      onClick={() => handleSwitchBranch(branch.id)}
                      className="flex-1 text-left"
                    >
                      <div className="flex items-center gap-2">
                        {currentBranchId === branch.id && (
                          <span className="text-indigo-600 dark:text-indigo-400">●</span>
                        )}
                        <span className="text-sm text-gray-900 dark:text-white font-medium">
                          {branch.name}
                        </span>
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        Created {new Date(branch.createdAt).toLocaleDateString()}
                      </div>
                    </button>

                    {branch.name !== 'main' && (
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => {
                            setEditingBranchId(branch.id);
                            setEditingName(branch.name);
                          }}
                          className="p-1 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                          title="Rename"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        {currentBranchId !== branch.id && (
                          <button
                            onClick={() => handleDelete(branch.id)}
                            className="p-1 text-red-500 hover:text-red-700 dark:hover:text-red-400"
                            title="Delete"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
