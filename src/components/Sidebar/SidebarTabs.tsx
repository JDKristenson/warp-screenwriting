import { useState } from 'react';
import { ScriptList } from './ScriptList';
import { BranchNavigator } from './BranchNavigator';

type TabType = 'scripts' | 'branches';

export function SidebarTabs() {
  const [activeTab, setActiveTab] = useState<TabType>('scripts');

  return (
    <div className="w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col h-full">
      {/* Tab Headers */}
      <div className="flex border-b border-gray-200 dark:border-gray-700">
        <button
          onClick={() => setActiveTab('scripts')}
          className={`flex-1 px-4 py-3 text-sm font-medium ${
            activeTab === 'scripts'
              ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600'
              : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          Scripts
        </button>
        <button
          onClick={() => setActiveTab('branches')}
          className={`flex-1 px-4 py-3 text-sm font-medium ${
            activeTab === 'branches'
              ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600'
              : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          Branches
        </button>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'scripts' && <ScriptList />}
        {activeTab === 'branches' && <BranchNavigator />}
      </div>
    </div>
  );
}
