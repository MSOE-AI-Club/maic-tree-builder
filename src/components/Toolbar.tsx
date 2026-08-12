/**
 * Toolbar component - Actions for tree management
 */

import { useRef } from "react";
import {
  Box,
  Button,
  IconButton,
  Tooltip,
  Divider,
  Typography,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Chip,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DownloadIcon from "@mui/icons-material/Download";
import UploadIcon from "@mui/icons-material/Upload";
import CloudDownloadIcon from "@mui/icons-material/CloudDownload";
import AutoFixHighIcon from "@mui/icons-material/AutoFixHigh";
import ArticleIcon from "@mui/icons-material/Article";
import SaveIcon from "@mui/icons-material/Save";
import FolderOpenIcon from "@mui/icons-material/FolderOpen";
import LinkOffIcon from "@mui/icons-material/LinkOff";
import FolderSpecialIcon from "@mui/icons-material/FolderSpecial";
import SyncIcon from "@mui/icons-material/Sync";
import { useState } from "react";
import { useRepo } from "../context";

interface ToolbarProps {
  onLoadFromCDN: () => void;
  onLoadFromFile: (file: File) => void;
  onExport: () => void;
  onSaveLocal: () => void;
  onAddNode: () => void;
  onAutoLayout: () => void;
  onOpenArticleWizard: () => void;
  onOpenRepoSetup: () => void;
  onOpenSync: () => void;
  isLoading: boolean;
  isDirty: boolean;
  nodeCount: number;
}

export default function Toolbar({
  onLoadFromCDN,
  onLoadFromFile,
  onExport,
  onSaveLocal,
  onAddNode,
  onAutoLayout,
  onOpenArticleWizard,
  onOpenRepoSetup,
  onOpenSync,
  isLoading,
  isDirty,
  nodeCount,
}: ToolbarProps) {
  const { isConnected, repoPath, disconnect } = useRepo();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loadMenuAnchor, setLoadMenuAnchor] = useState<null | HTMLElement>(
    null
  );

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onLoadFromFile(file);
    }
    // Reset input so same file can be loaded again
    event.target.value = "";
  };

  const handleLoadMenuClick = (event: React.MouseEvent<HTMLElement>) => {
    setLoadMenuAnchor(event.currentTarget);
  };

  const handleLoadMenuClose = () => {
    setLoadMenuAnchor(null);
  };

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1,
        p: 1,
        backgroundColor: "#111827",
        borderBottom: "1px solid #374151",
      }}
    >
      {/* Logo/Title */}
      <Typography
        variant="h6"
        sx={{
          color: "#f9fafb",
          fontWeight: 700,
          mr: 2,
          background: "linear-gradient(90deg, #3b82f6, #8b5cf6)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
        }}
      >
        MAIC Tree Builder
      </Typography>

      <Divider
        orientation="vertical"
        flexItem
        sx={{ borderColor: "#374151" }}
      />

      {/* Load Actions */}
      <Button
        variant="outlined"
        size="small"
        startIcon={<UploadIcon />}
        onClick={handleLoadMenuClick}
        disabled={isLoading}
        sx={{ borderColor: "#374151", color: "#d1d5db" }}
      >
        Load
      </Button>
      <Menu
        anchorEl={loadMenuAnchor}
        open={Boolean(loadMenuAnchor)}
        onClose={handleLoadMenuClose}
      >
        <MenuItem
          onClick={() => {
            onLoadFromCDN();
            handleLoadMenuClose();
          }}
        >
          <ListItemIcon>
            <CloudDownloadIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Load from CDN</ListItemText>
        </MenuItem>
        <MenuItem
          onClick={() => {
            fileInputRef.current?.click();
            handleLoadMenuClose();
          }}
        >
          <ListItemIcon>
            <FolderOpenIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Load from File</ListItemText>
        </MenuItem>
      </Menu>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        onChange={handleFileChange}
        style={{ display: "none" }}
      />

      <Divider
        orientation="vertical"
        flexItem
        sx={{ borderColor: "#374151" }}
      />

      {/* Edit Actions */}
      <Tooltip title="Add new node">
        <IconButton
          size="small"
          onClick={onAddNode}
          disabled={isLoading || nodeCount === 0}
          sx={{ color: "#22c55e" }}
        >
          <AddIcon />
        </IconButton>
      </Tooltip>

      <Tooltip title="Auto-layout nodes">
        <IconButton
          size="small"
          onClick={onAutoLayout}
          disabled={isLoading || nodeCount === 0}
          sx={{ color: "#eab308" }}
        >
          <AutoFixHighIcon />
        </IconButton>
      </Tooltip>

      <Tooltip title="Article Wizard">
        <IconButton
          size="small"
          onClick={onOpenArticleWizard}
          disabled={isLoading}
          sx={{ color: "#8b5cf6" }}
        >
          <ArticleIcon />
        </IconButton>
      </Tooltip>

      <Divider
        orientation="vertical"
        flexItem
        sx={{ borderColor: "#374151" }}
      />

      {/* Save/Export Actions */}
      <Button
        variant="outlined"
        size="small"
        startIcon={<SaveIcon />}
        onClick={onSaveLocal}
        disabled={isLoading || nodeCount === 0}
        sx={{
          borderColor: isDirty ? "#f59e0b" : "#374151",
          color: isDirty ? "#f59e0b" : "#d1d5db",
        }}
      >
        Save
      </Button>

      {isConnected && (
        <Button
          variant="contained"
          size="small"
          startIcon={<SyncIcon />}
          onClick={onOpenSync}
          disabled={isLoading || nodeCount === 0}
          sx={{
            background: "linear-gradient(90deg, #10b981, #059669)",
            color: "#ffffff",
            fontWeight: 600,
            "&:hover": {
              background: "linear-gradient(90deg, #059669, #047857)",
            },
          }}
        >
          Sync & Publish
        </Button>
      )}

      <Button
        variant="contained"
        size="small"
        startIcon={<DownloadIcon />}
        onClick={onExport}
        disabled={isLoading || nodeCount === 0}
        sx={{
          backgroundColor: "#3b82f6",
          "&:hover": { backgroundColor: "#2563eb" },
        }}
      >
        Export JSON
      </Button>

      {/* Spacer */}
      <Box sx={{ flex: 1 }} />

      {/* Repo Connection Status */}
      {isConnected ? (
        <Chip
          icon={<FolderSpecialIcon />}
          label={repoPath?.split(/[/\\]/).pop() || "Connected"}
          size="small"
          color="success"
          variant="outlined"
          onDelete={disconnect}
          deleteIcon={
            <Tooltip title="Disconnect from repository">
              <LinkOffIcon />
            </Tooltip>
          }
          sx={{ mr: 2 }}
        />
      ) : (
        <Chip
          icon={<FolderOpenIcon />}
          label="No repo"
          size="small"
          variant="outlined"
          onClick={onOpenRepoSetup}
          sx={{
            mr: 2,
            cursor: "pointer",
            borderColor: "#6b7280",
            color: "#9ca3af",
          }}
        />
      )}

      {/* Status */}
      <Typography variant="caption" sx={{ color: "#6b7280" }}>
        {nodeCount} nodes
        {isDirty && " • Unsaved changes"}
      </Typography>
    </Box>
  );
}
