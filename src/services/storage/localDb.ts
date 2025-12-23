import Dexie, { type EntityTable } from 'dexie';

// Database entity types
export interface ScriptRecord {
  id: string;
  title: string;
  content: string; // JSON string of TipTap document
  branchId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface BranchRecord {
  id: string;
  scriptId: string;
  name: string;
  parentBranchId: string | null;
  forkPointIndex: number | null;
  createdAt: Date;
}

export interface SettingsRecord {
  id: string;
  key: string;
  value: string;
}

// Database class
class ScreenwritingDatabase extends Dexie {
  scripts!: EntityTable<ScriptRecord, 'id'>;
  branches!: EntityTable<BranchRecord, 'id'>;
  settings!: EntityTable<SettingsRecord, 'id'>;

  constructor() {
    super('WarpScreenwriting');

    this.version(1).stores({
      scripts: 'id, title, branchId, updatedAt',
      branches: 'id, scriptId, parentBranchId',
      settings: 'id, key',
    });
  }
}

// Singleton database instance
export const db = new ScreenwritingDatabase();

// Helper functions
export async function getAllScripts(): Promise<ScriptRecord[]> {
  return db.scripts.orderBy('updatedAt').reverse().toArray();
}

export async function getScript(id: string): Promise<ScriptRecord | undefined> {
  return db.scripts.get(id);
}

export async function saveScript(script: Omit<ScriptRecord, 'updatedAt'> & { updatedAt?: Date }): Promise<string> {
  const record: ScriptRecord = {
    ...script,
    updatedAt: script.updatedAt || new Date(),
  };
  await db.scripts.put(record);
  return record.id;
}

export async function deleteScript(id: string): Promise<void> {
  await db.scripts.delete(id);
  // Also delete associated branches
  await db.branches.where('scriptId').equals(id).delete();
}

export async function createScript(title: string, content: string): Promise<ScriptRecord> {
  const id = crypto.randomUUID();
  const branchId = crypto.randomUUID();
  const now = new Date();

  const script: ScriptRecord = {
    id,
    title,
    content,
    branchId,
    createdAt: now,
    updatedAt: now,
  };

  // Create the main branch
  const branch: BranchRecord = {
    id: branchId,
    scriptId: id,
    name: 'main',
    parentBranchId: null,
    forkPointIndex: null,
    createdAt: now,
  };

  await db.scripts.add(script);
  await db.branches.add(branch);

  return script;
}

export async function updateScriptContent(id: string, content: string): Promise<void> {
  await db.scripts.update(id, {
    content,
    updatedAt: new Date(),
  });
}

export async function updateScriptTitle(id: string, title: string): Promise<void> {
  await db.scripts.update(id, {
    title,
    updatedAt: new Date(),
  });
}

// Settings helpers
export async function getSetting(key: string): Promise<string | undefined> {
  const record = await db.settings.where('key').equals(key).first();
  return record?.value;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const existing = await db.settings.where('key').equals(key).first();
  if (existing) {
    await db.settings.update(existing.id, { value });
  } else {
    await db.settings.add({
      id: crypto.randomUUID(),
      key,
      value,
    });
  }
}
