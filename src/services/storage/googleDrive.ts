/**
 * Google Drive Sync Service
 * 
 * Syncs scripts to Google Drive as JSON files in an app-specific folder.
 * Uses OAuth 2.0 for authentication.
 */

import type { ScriptRecord } from './localDb';

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';
const APP_FOLDER_NAME = 'Warp Screenwriting';

interface DriveFile {
  id: string;
  name: string;
  modifiedTime: string;
  appProperties?: Record<string, string>;
}

/**
 * Get or create the app-specific folder in Google Drive
 */
async function getAppFolder(accessToken: string): Promise<string> {
  // Search for existing folder
  const searchResponse = await fetch(
    `${DRIVE_API_BASE}/files?q=name='${APP_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  const searchData = await searchResponse.json();

  if (searchData.files && searchData.files.length > 0) {
    return searchData.files[0].id;
  }

  // Create folder if it doesn't exist
  const createResponse = await fetch(`${DRIVE_API_BASE}/files`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: APP_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });

  const createData = await createResponse.json();
  return createData.id;
}

/**
 * Upload script to Google Drive
 */
export async function uploadScriptToDrive(
  accessToken: string,
  script: ScriptRecord
): Promise<string> {
  const folderId = await getAppFolder(accessToken);

  // Check if file already exists
  const searchResponse = await fetch(
    `${DRIVE_API_BASE}/files?q='${folderId}' in parents and name='${script.id}.json' and trashed=false`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  const searchData = await searchResponse.json();
  const existingFile = searchData.files?.[0];

  const scriptData = {
    id: script.id,
    title: script.title,
    content: script.content,
    branchId: script.branchId,
    createdAt: script.createdAt.toISOString(),
    updatedAt: script.updatedAt.toISOString(),
  };

  const metadata = {
    name: `${script.id}.json`,
    parents: [folderId],
    appProperties: {
      scriptId: script.id,
      title: script.title,
    },
  };

  const form = new FormData();
  form.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json' })
  );
  form.append(
    'file',
    new Blob([JSON.stringify(scriptData)], { type: 'application/json' })
  );

  const url = existingFile
    ? `${DRIVE_UPLOAD_BASE}/files/${existingFile.id}?uploadType=multipart`
    : `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart`;

  const method = existingFile ? 'PATCH' : 'POST';

  const response = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: form,
  });

  if (!response.ok) {
    throw new Error(`Failed to upload to Drive: ${response.statusText}`);
  }

  const data = await response.json();
  return data.id;
}

/**
 * Download script from Google Drive
 */
export async function downloadScriptFromDrive(
  accessToken: string,
  fileId: string
): Promise<ScriptRecord> {
  const response = await fetch(
    `${DRIVE_API_BASE}/files/${fileId}?alt=media`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (!response.ok) {
    throw new Error(`Failed to download from Drive: ${response.statusText}`);
  }

  const data = await response.json();

  return {
    id: data.id,
    title: data.title,
    content: data.content,
    branchId: data.branchId,
    createdAt: new Date(data.createdAt),
    updatedAt: new Date(data.updatedAt),
  };
}

/**
 * List all scripts in app folder
 */
export async function listScriptsFromDrive(
  accessToken: string
): Promise<DriveFile[]> {
  const folderId = await getAppFolder(accessToken);

  const response = await fetch(
    `${DRIVE_API_BASE}/files?q='${folderId}' in parents and trashed=false&fields=files(id,name,modifiedTime,appProperties)`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (!response.ok) {
    throw new Error(`Failed to list Drive files: ${response.statusText}`);
  }

  const data = await response.json();
  return data.files || [];
}

/**
 * Delete script from Google Drive
 */
export async function deleteScriptFromDrive(
  accessToken: string,
  fileId: string
): Promise<void> {
  const response = await fetch(`${DRIVE_API_BASE}/files/${fileId}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok && response.status !== 404) {
    throw new Error(`Failed to delete from Drive: ${response.statusText}`);
  }
}

/**
 * Sync all local scripts to Drive
 */
export async function syncAllScriptsToDrive(
  accessToken: string,
  scripts: ScriptRecord[]
): Promise<{ success: number; failed: number }> {
  let success = 0;
  let failed = 0;

  for (const script of scripts) {
    try {
      await uploadScriptToDrive(accessToken, script);
      success++;
    } catch (error) {
      console.error(`Failed to sync script ${script.id}:`, error);
      failed++;
    }
  }

  return { success, failed };
}

/**
 * Download all scripts from Drive and merge with local
 */
export async function syncAllScriptsFromDrive(
  accessToken: string
): Promise<ScriptRecord[]> {
  const driveFiles = await listScriptsFromDrive(accessToken);
  const scripts: ScriptRecord[] = [];

  for (const file of driveFiles) {
    try {
      const script = await downloadScriptFromDrive(accessToken, file.id);
      scripts.push(script);
    } catch (error) {
      console.error(`Failed to download script ${file.id}:`, error);
    }
  }

  return scripts;
}
