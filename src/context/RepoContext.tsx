/**
 * React Context for managing maic-content repository connection
 * Provides API for connecting, loading, and saving to local repo
 */

/* eslint-disable react-refresh/only-export-components */

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  type ReactNode,
} from "react";

const API_BASE = "http://localhost:3001/api";

interface RepoConfig {
  repoPath: string | null;
}

interface RepoContextType {
  isConnected: boolean;
  repoPath: string | null;
  isLoading: boolean;
  error: string | null;
  serverAvailable: boolean;
  connect: (path: string) => Promise<boolean>;
  disconnect: () => Promise<void>;
  loadTreeData: () => Promise<unknown>;
  saveTreeData: (data: unknown) => Promise<boolean>;
  syncTreeData: (commitMessage?: string) => Promise<{ success: boolean; error?: string; steps?: Array<{ step: string; status: 'success' | 'error' | 'pending'; message: string }> }>;
  checkConnection: () => Promise<void>;
}

const RepoContext = createContext<RepoContextType | null>(null);

export function useRepo(): RepoContextType {
  const context = useContext(RepoContext);
  if (!context) {
    throw new Error("useRepo must be used within a RepoProvider");
  }
  return context;
}

interface RepoProviderProps {
  children: ReactNode;
}

export function RepoProvider({ children }: RepoProviderProps) {
  const [repoPath, setRepoPath] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [serverAvailable, setServerAvailable] = useState(false);

  const isConnected = !!repoPath && serverAvailable;

  /**
   * Check if the API server is running and get current config
   */
  const checkConnection = useCallback(async () => {
    try {
      const healthRes = await fetch(`${API_BASE}/health`, {
        signal: AbortSignal.timeout(2000),
      });

      if (!healthRes.ok) {
        setServerAvailable(false);
        return;
      }

      setServerAvailable(true);

      const configRes = await fetch(`${API_BASE}/config`);
      if (configRes.ok) {
        const config: RepoConfig = await configRes.json();
        setRepoPath(config.repoPath);
      }
    } catch {
      setServerAvailable(false);
      setRepoPath(null);
    }
  }, []);

  /**
   * Connect to a maic-content repository
   */
  const connect = useCallback(async (path: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch(`${API_BASE}/config`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repoPath: path }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to connect");
        return false;
      }

      setRepoPath(data.repoPath);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Connection failed");
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Disconnect from repository
   */
  const disconnect = useCallback(async () => {
    try {
      await fetch(`${API_BASE}/config`, { method: "DELETE" });
      setRepoPath(null);
    } catch (err) {
      console.error("Failed to disconnect:", err);
    }
  }, []);

  /**
   * Load tree data from connected repository
   */
  const loadTreeData = useCallback(async (): Promise<unknown> => {
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch(`${API_BASE}/tree`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to load tree data");
      }

      return data;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Load failed";
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Save tree data to connected repository
   */
  const saveTreeData = useCallback(async (data: unknown): Promise<boolean> => {
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch(`${API_BASE}/tree`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.error || "Failed to save");
      }

      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Save failed";
      setError(message);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Sync tree data with remote repository (pull, stage, commit, push)
   */
  const syncTreeData = useCallback(async (commitMessage?: string): Promise<{ success: boolean; error?: string; steps?: Array<{ step: string; status: 'success' | 'error' | 'pending'; message: string }> }> => {
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch(`${API_BASE}/sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ commitMessage }),
      });

      const data = await res.json();

      if (!res.ok) {
        return { 
          success: false, 
          error: data.error || "Failed to sync changes",
          steps: data.steps 
        };
      }

      return { success: true, steps: data.steps };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Sync failed";
      setError(message);
      return { success: false, error: message };
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Check server connection on mount
  useEffect(() => {
    checkConnection();
  }, [checkConnection]);

  const value: RepoContextType = {
    isConnected,
    repoPath,
    isLoading,
    error,
    serverAvailable,
    connect,
    disconnect,
    loadTreeData,
    saveTreeData,
    syncTreeData,
    checkConnection,
  };

  return <RepoContext.Provider value={value}>{children}</RepoContext.Provider>;
}
