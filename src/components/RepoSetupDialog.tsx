/**
 * Repository Setup Dialog
 * Prompts user to configure the path to their local maic-content repository
 */

import { useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Box,
  Typography,
  Alert,
  CircularProgress,
} from "@mui/material";
import FolderIcon from "@mui/icons-material/Folder";
import { useRepo } from "../context";

interface RepoSetupDialogProps {
  open: boolean;
  onClose: () => void;
  onConnected: () => void;
}

export default function RepoSetupDialog({
  open,
  onClose,
  onConnected,
}: RepoSetupDialogProps) {
  const { connect, isLoading, error, serverAvailable } = useRepo();
  const [path, setPath] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const handleConnect = async () => {
    if (!path.trim()) {
      setLocalError("Please enter a path");
      return;
    }

    setLocalError(null);
    const success = await connect(path.trim());

    if (success) {
      onConnected();
      onClose();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !isLoading) {
      handleConnect();
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: { backgroundColor: "#1f2937" },
      }}
    >
      <DialogTitle sx={{ color: "#f9fafb" }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <FolderIcon sx={{ color: "#3b82f6" }} />
          Connect to maic-content Repository
        </Box>
      </DialogTitle>

      <DialogContent>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 1 }}>
          {!serverAvailable && (
            <Alert severity="warning">
              The local API server is not running. Please start it with{" "}
              <code>npm run server</code> or use <code>npm run dev</code> to
              start both servers.
            </Alert>
          )}

          <Typography variant="body2" sx={{ color: "#9ca3af" }}>
            Enter the full path to your local <strong>maic-content</strong>{" "}
            repository. This will enable loading and saving tree data directly.
          </Typography>

          <TextField
            label="Repository Path"
            placeholder="C:\Users\...\maic-content"
            value={path}
            onChange={(e) => setPath(e.target.value)}
            onKeyDown={handleKeyDown}
            fullWidth
            disabled={isLoading || !serverAvailable}
            helperText="Example: C:\Users\jankowskitb\source\maic-content"
            sx={{
              "& .MuiOutlinedInput-root": {
                fontFamily: "monospace",
              },
            }}
          />

          {(error || localError) && (
            <Alert severity="error">{error || localError}</Alert>
          )}

          <Typography variant="caption" sx={{ color: "#6b7280" }}>
            The path should contain <code>data/learning-tree/tree.json</code>
          </Typography>
        </Box>
      </DialogContent>

      <DialogActions sx={{ p: 2, gap: 1 }}>
        <Button onClick={onClose} variant="outlined" disabled={isLoading}>
          Skip for Now
        </Button>
        <Button
          onClick={handleConnect}
          variant="contained"
          disabled={isLoading || !serverAvailable || !path.trim()}
          startIcon={isLoading ? <CircularProgress size={16} /> : null}
        >
          {isLoading ? "Connecting..." : "Connect"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
