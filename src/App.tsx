/**
 * Main Application Component
 * MAIC Tree Builder - Visual editor for learning tree management
 */

import { useState, useCallback } from "react";
import {
  ThemeProvider,
  createTheme,
  CssBaseline,
  Box,
  Snackbar,
  Alert,
} from "@mui/material";
import {
  TreeEditor,
  NodeEditor,
  CategoryPanel,
  Toolbar,
  AddNodeDialog,
  ArticleWizard,
  RepoSetupDialog,
  SyncDialog,
} from "./components";
import { useTreeData } from "./hooks";
import { RepoProvider, useRepo } from "./context";
import {
  exportTreeJSON,
  exportArticle,
  saveToLocalFilesystem,
  validateTreeData,
} from "./utils/exportUtils";
import { autoLayout } from "./utils/positionCalculator";
import type { FlowNodeData, TreeNodeData, ArticleOutput } from "./types";
import type { CustomNode } from "./utils/edgeGenerator";

// Dark theme configuration
const darkTheme = createTheme({
  palette: {
    mode: "dark",
    primary: {
      main: "#3b82f6",
    },
    secondary: {
      main: "#8b5cf6",
    },
    background: {
      default: "#111827",
      paper: "#1f2937",
    },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: "none",
        },
      },
    },
  },
});

import { useEffect } from "react";

function AppContent() {
  // Tree data state
  const {
    nodes,
    categories,
    isLoading,
    error,
    loadFromCDN,
    loadFromFile,
    loadFromJSON,
    updateNode,
    addNode,
    deleteNode,
    exportTreeData,
    setNodes,
    addCategory,
    updateCategory,
    deleteCategory,
  } = useTreeData();

  // Repo context
  const repo = useRepo();

  // UI state
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [showAddNodeDialog, setShowAddNodeDialog] = useState(false);
  const [showArticleWizard, setShowArticleWizard] = useState(false);
  const [showRepoSetup, setShowRepoSetup] = useState(false);
  const [showSyncDialog, setShowSyncDialog] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  // Snackbar state
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: "success" | "error" | "warning" | "info";
  }>({ open: false, message: "", severity: "info" });

  const showMessage = useCallback(
    (
      message: string,
      severity: "success" | "error" | "warning" | "info" = "info"
    ) => {
      setSnackbar({ open: true, message, severity });
    },
    []
  );

  // Load data on mount - from repo if connected, otherwise show setup or load from CDN
  useEffect(() => {
    const loadData = async () => {
      if (repo.isConnected) {
        try {
          const data = await repo.loadTreeData();
          loadFromJSON(JSON.stringify(data));
          showMessage("Loaded from local repository", "success");
        } catch {
          showMessage("Failed to load from repository", "error");
        }
      } else if (repo.serverAvailable && !repo.repoPath) {
        // Server running but no repo configured - show setup
        setShowRepoSetup(true);
      } else {
        // Fallback to CDN
        loadFromCDN();
      }
    };
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repo.isConnected, repo.serverAvailable, repo.repoPath]);

  // Handle node selection
  const handleSelectNode = useCallback((nodeId: string | null) => {
    setSelectedNodeId(nodeId);
    if (nodeId) {
      setEditingNodeId(nodeId);
    }
  }, []);

  // Handle node edit
  const handleEditNode = useCallback((nodeId: string) => {
    setEditingNodeId(nodeId);
    setSelectedNodeId(nodeId);
  }, []);

  // Handle node delete
  const handleDeleteNode = useCallback(
    (nodeId: string) => {
      if (
        window.confirm(
          "Delete this node? This will also remove all edge connections."
        )
      ) {
        deleteNode(nodeId);
        if (selectedNodeId === nodeId) {
          setSelectedNodeId(null);
          setEditingNodeId(null);
        }
        setIsDirty(true);
        showMessage("Node deleted", "success");
      }
    },
    [deleteNode, selectedNodeId]
  );

  // Handle node save
  const handleSaveNode = useCallback(
    (nodeId: string, updates: Partial<FlowNodeData>) => {
      updateNode(nodeId, updates);
      setIsDirty(true);
      showMessage("Node updated", "success");
    },
    [updateNode]
  );

  // Handle add node
  const handleAddNode = useCallback(
    (nodeData: TreeNodeData, category: string) => {
      addNode(nodeData, category);
      setIsDirty(true);
      showMessage(`Node "${nodeData.name}" added`, "success");
    },
    [addNode]
  );

  // Handle auto-layout
  const handleAutoLayout = useCallback(() => {
    setNodes((prevNodes) => autoLayout(prevNodes));
    setIsDirty(true);
    showMessage("Auto-layout applied", "success");
  }, [setNodes]);

  // Handle export
  const handleExport = useCallback(() => {
    const treeData = exportTreeData();
    const validation = validateTreeData(treeData);

    if (!validation.valid) {
      showMessage(
        `Validation errors: ${validation.errors.join(", ")}`,
        "warning"
      );
    }

    exportTreeJSON(treeData);
    showMessage("tree.json exported", "success");
  }, [exportTreeData]);

  // Handle save - to repo if connected, otherwise local filesystem
  const handleSaveLocal = useCallback(async () => {
    const treeData = exportTreeData();
    const validation = validateTreeData(treeData);

    if (!validation.valid) {
      const proceed = window.confirm(
        `Validation errors found:\n${validation.errors.join(
          "\n"
        )}\n\nDo you want to save anyway?`
      );
      if (!proceed) return;
    }

    // Try repo first if connected
    if (repo.isConnected) {
      const success = await repo.saveTreeData(treeData);
      if (success) {
        setIsDirty(false);
        showMessage("Saved to repository", "success");
        return;
      }
    }

    // Fallback to File System API or download
    const success = await saveToLocalFilesystem(treeData);
    if (success) {
      setIsDirty(false);
      showMessage("File saved successfully", "success");
    } else {
      exportTreeJSON(treeData);
      showMessage(
        "Downloaded tree.json (File System API not available)",
        "info"
      );
    }
  }, [exportTreeData, repo]);

  // Handle Sync / Publish (via Git SyncDialog)
  const handleSync = useCallback(async (commitMessage: string) => {
    const treeData = exportTreeData();
    const validation = validateTreeData(treeData);

    if (!validation.valid) {
      const proceed = window.confirm(
        `Validation errors found:\n${validation.errors.join(
          "\n"
        )}\n\nDo you want to sync anyway?`
      );
      if (!proceed) return { success: false, error: "Validation aborted by user" };
    }

    if (!repo.isConnected) {
      return { success: false, error: "Repository is not connected" };
    }

    // Save tree data locally first
    const saveSuccess = await repo.saveTreeData(treeData);
    if (!saveSuccess) {
      return { success: false, error: "Failed to save tree data locally before syncing" };
    }

    setIsDirty(false);
    
    // Execute the Git Sync pipeline
    return await repo.syncTreeData(commitMessage);
  }, [exportTreeData, repo]);

  // Handle load from CDN
  const handleLoadFromCDN = useCallback(async () => {
    await loadFromCDN();
    setIsDirty(false);
    showMessage("Loaded tree data from CDN", "success");
  }, [loadFromCDN]);

  // Handle load from file
  const handleLoadFromFile = useCallback(
    async (file: File) => {
      await loadFromFile(file);
      setIsDirty(false);
      showMessage(`Loaded ${file.name}`, "success");
    },
    [loadFromFile]
  );

  // Handle article generation
  const handleGenerateArticle = useCallback((article: ArticleOutput) => {
    exportArticle(article);
    showMessage("Article files downloaded", "success");
  }, []);

  // Handle category updates
  const handleAddCategory = useCallback(
    (name: string, color: string) => {
      addCategory(name, color);
      setIsDirty(true);
      showMessage(`Category "${name}" added`, "success");
    },
    [addCategory]
  );

  const handleUpdateCategory = useCallback(
    (name: string, color: string) => {
      updateCategory(name, color);
      setIsDirty(true);
      showMessage(`Category "${name}" updated`, "success");
    },
    [updateCategory]
  );

  const handleDeleteCategory = useCallback(
    (name: string) => {
      deleteCategory(name);
      setIsDirty(true);
      showMessage(`Category "${name}" deleted`, "success");
    },
    [deleteCategory]
  );

  // Close editor panel
  const handleCloseEditor = useCallback(() => {
    setEditingNodeId(null);
  }, []);

  // Get selected node for editor
  const selectedNode = editingNodeId
    ? nodes.find((n) => n.id === editingNodeId) || null
    : null;

  return (
    <ThemeProvider theme={darkTheme}>
      <CssBaseline />
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          height: "100vh",
          overflow: "hidden",
        }}
      >
        {/* Toolbar */}
        <Toolbar
          onLoadFromCDN={handleLoadFromCDN}
          onLoadFromFile={handleLoadFromFile}
          onExport={handleExport}
          onSaveLocal={handleSaveLocal}
          onAddNode={() => setShowAddNodeDialog(true)}
          onAutoLayout={handleAutoLayout}
          onOpenArticleWizard={() => setShowArticleWizard(true)}
          onOpenRepoSetup={() => setShowRepoSetup(true)}
          onOpenSync={() => setShowSyncDialog(true)}
          isLoading={isLoading}
          isDirty={isDirty}
          nodeCount={nodes.length}
        />

        {/* Main content area */}
        <Box sx={{ flex: 1, display: "flex", overflow: "hidden" }}>
          {/* Left sidebar - Category Panel */}
          <Box
            sx={{ width: 280, flexShrink: 0, borderRight: "1px solid #374151" }}
          >
            <CategoryPanel
              categories={categories}
              nodes={nodes}
              onAddCategory={handleAddCategory}
              onUpdateCategory={handleUpdateCategory}
              onDeleteCategory={handleDeleteCategory}
              onSelectNode={handleSelectNode}
              selectedNodeId={selectedNodeId}
            />
          </Box>

          {/* Center - Tree Editor */}
          <Box sx={{ flex: 1, position: "relative" }}>
            <TreeEditor
              nodes={nodes}
              setNodes={
                setNodes as React.Dispatch<React.SetStateAction<CustomNode[]>>
              }
              isLoading={isLoading}
              error={error}
              selectedNodeId={selectedNodeId}
              onSelectNode={handleSelectNode}
              onEditNode={handleEditNode}
              onDeleteNode={handleDeleteNode}
            />
          </Box>

          {/* Right sidebar - Node Editor (shown when editing) */}
          {editingNodeId && (
            <Box
              sx={{
                width: 360,
                flexShrink: 0,
                borderLeft: "1px solid #374151",
              }}
            >
              <NodeEditor
                node={selectedNode}
                categories={categories}
                allNodes={nodes}
                onSave={handleSaveNode}
                onClose={handleCloseEditor}
              />
            </Box>
          )}
        </Box>

        {/* Dialogs */}
        <AddNodeDialog
          open={showAddNodeDialog}
          onClose={() => setShowAddNodeDialog(false)}
          onAdd={handleAddNode}
          categories={categories}
          existingNodes={nodes}
        />

        <ArticleWizard
          open={showArticleWizard}
          onClose={() => setShowArticleWizard(false)}
          onGenerate={handleGenerateArticle}
        />

        <RepoSetupDialog
          open={showRepoSetup}
          onClose={() => setShowRepoSetup(false)}
          onConnected={async () => {
            try {
              const data = await repo.loadTreeData();
              loadFromJSON(JSON.stringify(data));
              setIsDirty(false);
              showMessage("Connected and loaded from repository", "success");
            } catch {
              showMessage("Connected but failed to load data", "warning");
            }
          }}
        />

        <SyncDialog
          open={showSyncDialog}
          onClose={() => setShowSyncDialog(false)}
          onSync={handleSync}
        />

        {/* Snackbar for notifications */}
        <Snackbar
          open={snackbar.open}
          autoHideDuration={4000}
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        >
          <Alert
            onClose={() => setSnackbar({ ...snackbar, open: false })}
            severity={snackbar.severity}
            sx={{ width: "100%" }}
          >
            {snackbar.message}
          </Alert>
        </Snackbar>
      </Box>
    </ThemeProvider>
  );
}

/**
 * Main App component wrapped with RepoProvider
 */
function App() {
  return (
    <RepoProvider>
      <AppContent />
    </RepoProvider>
  );
}

export default App;
