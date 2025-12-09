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
} from "./components";
import { useTreeData } from "./hooks";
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

function App() {
  // Tree data state
  const {
    nodes,
    categories,
    isLoading,
    error,
    loadFromCDN,
    loadFromFile,
    updateNode,
    addNode,
    deleteNode,
    exportTreeData,
    setNodes,
    addCategory,
    updateCategory,
    deleteCategory,
  } = useTreeData();

  // UI state
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [showAddNodeDialog, setShowAddNodeDialog] = useState(false);
  const [showArticleWizard, setShowArticleWizard] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  // Auto-load from CDN on mount
  useEffect(() => {
    loadFromCDN();
  }, [loadFromCDN]);

  // Snackbar state
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: "success" | "error" | "warning" | "info";
  }>({ open: false, message: "", severity: "info" });

  const showMessage = (
    message: string,
    severity: "success" | "error" | "warning" | "info" = "info"
  ) => {
    setSnackbar({ open: true, message, severity });
  };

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

  // Handle save to local filesystem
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

    const success = await saveToLocalFilesystem(treeData);
    if (success) {
      setIsDirty(false);
      showMessage("File saved successfully", "success");
    } else {
      // Fallback to download
      exportTreeJSON(treeData);
      showMessage(
        "Downloaded tree.json (File System API not available)",
        "info"
      );
    }
  }, [exportTreeData]);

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

export default App;
