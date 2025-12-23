import { useState } from 'react';
import { GoogleLogin, googleLogout } from '@react-oauth/google';
import { useSettingsStore } from '../../stores/settingsStore';
import { useScriptStore } from '../../stores/scriptStore';
import { syncAllScriptsToDrive, syncAllScriptsFromDrive } from '../../services/storage/googleDrive';
import { saveScript } from '../../services/storage/localDb';

interface GoogleDriveSettingsProps {
  accessToken: string | null;
  onTokenChange: (token: string | null) => void;
}

export function GoogleDriveSettings({ accessToken, onTokenChange }: GoogleDriveSettingsProps) {
  const { googleClientId, setGoogleClientId } = useSettingsStore();
  const { scripts } = useScriptStore();
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState('');
  const [showClientIdInput, setShowClientIdInput] = useState(!googleClientId);
  const [tempClientId, setTempClientId] = useState('');

  const handleLoginSuccess = (credentialResponse: any) => {
    // The credential response contains an access token
    // In a real app, you'd exchange this for a long-lived token
    console.log('Login success:', credentialResponse);
    onTokenChange(credentialResponse.access_token || credentialResponse.credential);
    setSyncStatus('Connected to Google Drive');
  };

  const handleLoginError = () => {
    console.error('Login failed');
    setSyncStatus('Failed to connect to Google Drive');
  };

  const handleLogout = () => {
    googleLogout();
    onTokenChange(null);
    setSyncStatus('Disconnected from Google Drive');
  };

  const handleSyncToCloud = async () => {
    if (!accessToken) {
      setSyncStatus('Please sign in to Google Drive first');
      return;
    }

    setIsSyncing(true);
    setSyncStatus('Uploading scripts to Google Drive...');

    try {
      const result = await syncAllScriptsToDrive(accessToken, scripts);
      setSyncStatus(`Synced ${result.success} scripts to Google Drive. ${result.failed} failed.`);
    } catch (error) {
      console.error('Sync error:', error);
      setSyncStatus('Failed to sync to Google Drive');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSyncFromCloud = async () => {
    if (!accessToken) {
      setSyncStatus('Please sign in to Google Drive first');
      return;
    }

    setIsSyncing(true);
    setSyncStatus('Downloading scripts from Google Drive...');

    try {
      const driveScripts = await syncAllScriptsFromDrive(accessToken);
      
      // Merge with local (simple last-write-wins)
      for (const script of driveScripts) {
        await saveScript(script);
      }

      setSyncStatus(`Downloaded ${driveScripts.length} scripts from Google Drive`);
      
      // Refresh local script list
      useScriptStore.getState().loadScripts();
    } catch (error) {
      console.error('Sync error:', error);
      setSyncStatus('Failed to sync from Google Drive');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSaveClientId = () => {
    if (tempClientId.trim()) {
      setGoogleClientId(tempClientId.trim());
      setShowClientIdInput(false);
      setSyncStatus('Google Client ID saved. Please refresh and sign in.');
    }
  };

  if (showClientIdInput || !googleClientId) {
    return (
      <div className="p-4 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">
            Google Drive Setup
          </h3>
          <p className="text-xs text-gray-600 dark:text-gray-400 mb-3">
            Enter your Google OAuth Client ID to enable Google Drive sync.
          </p>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
            Google Client ID
          </label>
          <input
            type="text"
            value={tempClientId}
            onChange={(e) => setTempClientId(e.target.value)}
            placeholder="304300913402-...apps.googleusercontent.com"
            className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
          />
          <button
            onClick={handleSaveClientId}
            className="mt-2 w-full px-3 py-2 text-sm bg-indigo-600 text-white rounded hover:bg-indigo-700"
          >
            Save Client ID
          </button>
        </div>

        {googleClientId && (
          <button
            onClick={() => setShowClientIdInput(false)}
            className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Cancel
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">
          Google Drive Sync
        </h3>
        <button
          onClick={() => setShowClientIdInput(true)}
          className="text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
        >
          Change Client ID
        </button>
      </div>

      {!accessToken ? (
        <div className="space-y-2">
          <p className="text-xs text-gray-600 dark:text-gray-400">
            Sign in to sync your scripts with Google Drive
          </p>
          <GoogleLogin
            onSuccess={handleLoginSuccess}
            onError={handleLoginError}
            useOneTap={false}
          />
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-green-600 dark:text-green-400">
              ✓ Connected
            </span>
            <button
              onClick={handleLogout}
              className="text-xs text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
            >
              Sign Out
            </button>
          </div>

          <div className="space-y-2">
            <button
              onClick={handleSyncToCloud}
              disabled={isSyncing}
              className="w-full px-3 py-2 text-sm bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-50"
            >
              {isSyncing ? 'Syncing...' : '↑ Upload to Drive'}
            </button>
            <button
              onClick={handleSyncFromCloud}
              disabled={isSyncing}
              className="w-full px-3 py-2 text-sm border border-indigo-600 text-indigo-600 dark:text-indigo-400 rounded hover:bg-indigo-50 dark:hover:bg-indigo-900/20 disabled:opacity-50"
            >
              {isSyncing ? 'Syncing...' : '↓ Download from Drive'}
            </button>
          </div>
        </div>
      )}

      {syncStatus && (
        <div className="p-2 bg-gray-50 dark:bg-gray-800 rounded text-xs text-gray-600 dark:text-gray-400">
          {syncStatus}
        </div>
      )}
    </div>
  );
}
