/**
 * Sync & Publish Dialog
 * Initiates the Git pull/add/commit/push pipeline to sync changes to GitHub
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
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Collapse,
} from "@mui/material";
import CloudSyncIcon from "@mui/icons-material/CloudSync";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import PendingIcon from "@mui/icons-material/Pending";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import { useRepo } from "../context";

interface SyncDialogProps {
  open: boolean;
  onClose: () => void;
  onSync: (commitMessage: string) => Promise<{
    success: boolean;
    error?: string;
    steps?: Array<{ step: string; status: "success" | "error" | "pending"; message: string }>;
  }>;
}

interface SyncStep {
  step: string;
  status: "idle" | "pending" | "success" | "error";
  label: string;
  message?: string;
}

const INITIAL_STEPS: SyncStep[] = [
  { step: "init", status: "idle", label: "Verify local Git repository" },
  { step: "pull", status: "idle", label: "Pull latest remote changes (git pull --rebase)" },
  { step: "add", status: "idle", label: "Stage modified tree.json (git add)" },
  { step: "commit", status: "idle", label: "Commit tree updates (git commit)" },
  { step: "push", status: "idle", label: "Push changes to GitHub (git push)" },
];

export default function SyncDialog({ open, onClose, onSync }: SyncDialogProps) {
  const { isLoading, repoPath } = useRepo();
  const [commitMessage, setCommitMessage] = useState("Update learning tree via MAIC Tree Builder");
  const [steps, setSteps] = useState<SyncStep[]>(INITIAL_STEPS);
  const [syncStarted, setSyncStarted] = useState(false);
  const [syncFinished, setSyncFinished] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [logsExpanded, setLogsExpanded] = useState(false);
  const [allLogs, setAllLogs] = useState<string[]>([]);

  // Reset state when the dialog transitions from closed to open
  // (render-phase adjustment — see react.dev "You Might Not Need an Effect")
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setCommitMessage("Update learning tree via MAIC Tree Builder");
      setSteps(INITIAL_STEPS.map((s) => ({ ...s, status: "idle", message: "" })));
      setSyncStarted(false);
      setSyncFinished(false);
      setSyncError(null);
      setAllLogs([]);
      setLogsExpanded(false);
    }
  }

  const handleStartSync = async () => {
    setSyncStarted(true);
    setSyncError(null);
    setAllLogs(["Starting sync pipeline..."]);

    // Initialize all steps to pending/idle visually
    setSteps((prev) =>
      prev.map((s, index) => ({
        ...s,
        status: index === 0 ? "pending" : "idle",
        message: "",
      }))
    );

    const result = await onSync(commitMessage.trim());

    // Process the steps returned by the server to update the UI
    if (result.steps) {
      const serverSteps = result.steps;
      const logs: string[] = ["Sync pipeline output:"];

      setSteps((prev) =>
        prev.map((uiStep) => {
          const matched = serverSteps.find((s) => s.step === uiStep.step);
          if (matched) {
            logs.push(`[${matched.step.toUpperCase()}] ${matched.status.toUpperCase()}: ${matched.message}`);
            return {
              ...uiStep,
              status: matched.status as "success" | "error" | "pending",
              message: matched.message,
            };
          }
          return uiStep;
        })
      );
      setAllLogs((prev) => [...prev, ...logs]);
    }

    if (result.success) {
      setSyncFinished(true);
      setAllLogs((prev) => [...prev, "Sync completed successfully!"]);
    } else {
      setSyncFinished(true);
      setSyncError(result.error || "Sync failed unexpectedly.");
      setLogsExpanded(true); // Auto expand logs on error
      setAllLogs((prev) => [...prev, `Error: ${result.error || "Sync failed"}`]);
      // Don't leave any step spinning after a failure (e.g. server unreachable,
      // so no per-step results came back)
      setSteps((prev) =>
        prev.map((s) =>
          s.status === "pending" ? { ...s, status: "error" } : s
        )
      );
    }
  };

  const getStepIcon = (status: "idle" | "pending" | "success" | "error") => {
    switch (status) {
      case "success":
        return <CheckCircleIcon sx={{ color: "#22c55e" }} />;
      case "error":
        return <CancelIcon sx={{ color: "#ef4444" }} />;
      case "pending":
        return <CircularProgress size={20} sx={{ color: "#3b82f6" }} />;
      default:
        return <PendingIcon sx={{ color: "#6b7280" }} />;
    }
  };

  return (
    <Dialog
      open={open}
      onClose={isLoading && syncStarted && !syncFinished ? undefined : onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          backgroundColor: "#1f2937",
          border: "1px solid #374151",
          borderRadius: 2,
        },
      }}
    >
      <DialogTitle sx={{ color: "#f9fafb", borderBottom: "1px solid #374151", pb: 2 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <CloudSyncIcon sx={{ color: "#3b82f6", fontSize: 28 }} />
          <Typography variant="h6" component="span" sx={{ fontWeight: 600 }}>
            Sync & Publish to MAIC Website
          </Typography>
        </Box>
      </DialogTitle>

      <DialogContent sx={{ pt: 3 }}>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
          {/* Repository Info */}
          <Box
            sx={{
              p: 1.5,
              borderRadius: 1,
              backgroundColor: "#111827",
              border: "1px solid #374151",
            }}
          >
            <Typography variant="caption" sx={{ color: "#9ca3af", display: "block" }}>
              Target Repository Path:
            </Typography>
            <Typography variant="body2" sx={{ color: "#f3f4f6", fontFamily: "monospace", wordBreak: "break-all" }}>
              {repoPath}
            </Typography>
          </Box>

          {!syncStarted ? (
            /* Phase 1: Input Commit Message */
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <Typography variant="body2" sx={{ color: "#d1d5db" }}>
                This will automatically save your visual learning tree data, pull latest remote changes, commit the updates, and push to GitHub.
              </Typography>
              <TextField
                label="Git Commit Message"
                fullWidth
                multiline
                rows={2}
                value={commitMessage}
                onChange={(e) => setCommitMessage(e.target.value)}
                helperText="Keep it short and descriptive of your tree changes."
                sx={{
                  "& .MuiOutlinedInput-root": {
                    backgroundColor: "#111827",
                  },
                }}
              />
            </Box>
          ) : (
            /* Phase 2: Show Sync Progress Steps */
            <Box>
              <Typography variant="subtitle2" sx={{ color: "#9ca3af", mb: 1 }}>
                Publishing Progress:
              </Typography>
              <List disablePadding>
                {steps.map((s, index) => (
                  <ListItem key={index} disableGutters sx={{ py: 0.75 }}>
                    <ListItemIcon sx={{ minWidth: 36 }}>{getStepIcon(s.status)}</ListItemIcon>
                    <ListItemText
                      primary={
                        <Typography
                          variant="body2"
                          sx={{
                            color: s.status === "error" ? "#f87171" : s.status === "success" ? "#f3f4f6" : s.status === "pending" ? "#60a5fa" : "#9ca3af",
                            fontWeight: s.status === "pending" ? 600 : 400,
                          }}
                        >
                          {s.label}
                        </Typography>
                      }
                      secondary={
                        s.message && s.status !== "pending" ? (
                          <Typography
                            variant="caption"
                            sx={{
                              color: s.status === "error" ? "#f87171" : "#9ca3af",
                              fontFamily: "monospace",
                              display: "block",
                              mt: 0.25,
                              whiteSpace: "pre-wrap",
                            }}
                          >
                            {s.message}
                          </Typography>
                        ) : null
                      }
                    />
                  </ListItem>
                ))}
              </List>

              {/* Status Banners */}
              {syncFinished && !syncError && (
                <Alert severity="success" sx={{ mt: 2, backgroundColor: "rgba(34, 197, 94, 0.15)", color: "#4ade80" }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    Successfully synced and published!
                  </Typography>
                  <Typography variant="caption" sx={{ display: "block", mt: 0.5 }}>
                    It will take about 2-3 minutes for GitHub Actions to rebuild and deploy. Your changes will automatically reflect on the MAIC website soon!
                  </Typography>
                </Alert>
              )}

              {syncError && (
                <Alert severity="error" sx={{ mt: 2, backgroundColor: "rgba(239, 68, 68, 0.15)", color: "#f87171" }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    Sync failed
                  </Typography>
                  <Typography variant="caption" sx={{ display: "block", mt: 0.5 }}>
                    {syncError}
                  </Typography>
                </Alert>
              )}

              {/* Logs Toggle */}
              <Box sx={{ mt: 2 }}>
                <Button
                  size="small"
                  startIcon={logsExpanded ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />}
                  onClick={() => setLogsExpanded(!logsExpanded)}
                  sx={{ color: "#9ca3af" }}
                >
                  {logsExpanded ? "Hide Execution Logs" : "Show Execution Logs"}
                </Button>
                <Collapse in={logsExpanded}>
                  <Box
                    sx={{
                      mt: 1,
                      p: 1.5,
                      borderRadius: 1,
                      backgroundColor: "#111827",
                      border: "1px solid #374151",
                      maxHeight: 180,
                      overflowY: "auto",
                    }}
                  >
                    {allLogs.map((log, i) => (
                      <Box key={i} sx={{ display: "flex", gap: 1, alignItems: "flex-start", py: 0.25 }}>
                        <PlayArrowIcon sx={{ fontSize: 12, color: "#4b5563", mt: 0.5 }} />
                        <Typography
                          variant="caption"
                          sx={{
                            fontFamily: "monospace",
                            color: log.startsWith("Error:") || log.includes("ERROR:") ? "#f87171" : log.includes("SUCCESS:") ? "#4ade80" : "#d1d5db",
                            whiteSpace: "pre-wrap",
                            wordBreak: "break-all",
                          }}
                        >
                          {log}
                        </Typography>
                      </Box>
                    ))}
                  </Box>
                </Collapse>
              </Box>
            </Box>
          )}
        </Box>
      </DialogContent>

      <DialogActions sx={{ p: 3, borderTop: "1px solid #374151", gap: 1 }}>
        {!syncStarted ? (
          <>
            <Button onClick={onClose} variant="outlined" sx={{ color: "#d1d5db", borderColor: "#374151" }}>
              Cancel
            </Button>
            <Button
              onClick={handleStartSync}
              variant="contained"
              disabled={!commitMessage.trim()}
              sx={{
                background: "linear-gradient(90deg, #3b82f6, #8b5cf6)",
                color: "#ffffff",
                fontWeight: 600,
                "&:hover": {
                  background: "linear-gradient(90deg, #2563eb, #7c3aed)",
                },
              }}
            >
              Sync & Publish
            </Button>
          </>
        ) : (
          <Button onClick={onClose} variant="contained" disabled={!syncFinished} sx={{ px: 3 }}>
            Close
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
