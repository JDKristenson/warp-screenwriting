import { create } from 'zustand';
import { db, type BranchRecord } from '../services/storage/localDb';
import { useScriptStore } from './scriptStore';

interface BranchState {
  // Current branches for active script
  branches: BranchRecord[];
  currentBranchId: string | null;
  isLoadingBranches: boolean;

  // Actions
  loadBranches: (scriptId: string) => Promise<void>;
  createBranch: (name: string, fromContent?: string) => Promise<BranchRecord>;
  switchBranch: (branchId: string) => Promise<void>;
  renameBranch: (branchId: string, newName: string) => Promise<void>;
  deleteBranch: (branchId: string) => Promise<void>;
}

export const useBranchStore = create<BranchState>((set, get) => ({
  branches: [],
  currentBranchId: null,
  isLoadingBranches: false,

  loadBranches: async (scriptId: string) => {
    set({ isLoadingBranches: true });
    try {
      const branches = await db.branches
        .where('scriptId')
        .equals(scriptId)
        .toArray();
      
      // Sort by creation date
      branches.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
      
      set({ branches, isLoadingBranches: false });

      // Set current branch from script if not already set
      const { currentScript } = useScriptStore.getState();
      if (currentScript && !get().currentBranchId) {
        set({ currentBranchId: currentScript.branchId });
      }
    } catch (error) {
      console.error('Failed to load branches:', error);
      set({ isLoadingBranches: false });
    }
  },

  createBranch: async (name: string, fromContent?: string) => {
    const { currentScript } = useScriptStore.getState();
    if (!currentScript) {
      throw new Error('No active script');
    }

    const now = new Date();
    const branchId = crypto.randomUUID();

    // Use provided content or current content
    const content = fromContent || currentScript.content;

    const branch: BranchRecord = {
      id: branchId,
      scriptId: currentScript.id,
      name,
      parentBranchId: currentScript.branchId,
      forkPointIndex: null, // Could track position in future
      createdAt: now,
    };

    // Save branch to DB
    await db.branches.add(branch);

    // Update script to use new branch and save content
    await db.scripts.update(currentScript.id, {
      branchId,
      content,
      updatedAt: now,
    });

    // Refresh branches list
    const branches = await db.branches
      .where('scriptId')
      .equals(currentScript.id)
      .toArray();
    
    branches.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

    set({
      branches,
      currentBranchId: branchId,
    });

    // Update script store
    const updatedScript = { ...currentScript, branchId, content, updatedAt: now };
    useScriptStore.setState({
      currentScript: updatedScript,
      scripts: useScriptStore.getState().scripts.map(s =>
        s.id === currentScript.id ? updatedScript : s
      ),
    });

    return branch;
  },

  switchBranch: async (branchId: string) => {
    const { currentScript } = useScriptStore.getState();
    if (!currentScript) return;

    const branch = get().branches.find(b => b.id === branchId);
    if (!branch) return;

    // Find the script snapshot for this branch
    // In a real implementation, we'd store separate content per branch
    // For now, we'll just switch the branch ID
    const now = new Date();
    await db.scripts.update(currentScript.id, {
      branchId,
      updatedAt: now,
    });

    set({ currentBranchId: branchId });

    // Update script store
    const updatedScript = { ...currentScript, branchId, updatedAt: now };
    useScriptStore.setState({
      currentScript: updatedScript,
    });
  },

  renameBranch: async (branchId: string, newName: string) => {
    await db.branches.update(branchId, { name: newName });

    // Update local state
    set(state => ({
      branches: state.branches.map(b =>
        b.id === branchId ? { ...b, name: newName } : b
      ),
    }));
  },

  deleteBranch: async (branchId: string) => {
    const { currentScript } = useScriptStore.getState();
    if (!currentScript) return;

    const branch = get().branches.find(b => b.id === branchId);
    if (!branch) return;

    // Can't delete current branch
    if (branchId === get().currentBranchId) {
      throw new Error('Cannot delete current branch');
    }

    // Can't delete main branch
    if (branch.name === 'main') {
      throw new Error('Cannot delete main branch');
    }

    await db.branches.delete(branchId);

    // Update local state
    set(state => ({
      branches: state.branches.filter(b => b.id !== branchId),
    }));
  },
}));
