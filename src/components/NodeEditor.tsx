/**
 * Node Editor Panel - Form for editing node properties
 */

import { useState, useMemo } from "react";
import {
  Box,
  TextField,
  Button,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Switch,
  FormControlLabel,
  Chip,
  IconButton,
  Paper,
  Divider,
  Autocomplete,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import SaveIcon from "@mui/icons-material/Save";
import type { FlowNodeData, Categories } from "../types";
import type { CustomNode } from "../utils/edgeGenerator";
import { getColorScheme } from "../utils/colorUtils";
import { DEFAULT_DISCIPLINES } from "../hooks/useTreeData";

interface NodeEditorProps {
  node: CustomNode | null;
  categories: Categories;
  allNodes: CustomNode[];
  onSave: (nodeId: string, updates: Partial<FlowNodeData>) => void;
  onClose: () => void;
}

export default function NodeEditor({
  node,
  categories,
  allNodes,
  onSave,
  onClose,
}: NodeEditorProps) {
  // Reset form only when a different node is selected (by ID), not when data changes.
  // This prevents form from resetting while user is editing.
  // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/preserve-manual-memoization
  const initialFormData = useMemo(
    () => ({
      name: node?.data.name || "",
      description: node?.data.description || "",
      category: node?.data.category || "",
      link: node?.data.link || "",
      api_image_path: node?.data.api_image_path || "",
      filename: node?.data.filename || "",
      highlighted_path: node?.data.highlighted_path === "True",
      parents: node?.data.parents || [],
      children: node?.data.children || [],
      disciplines: node?.data.disciplines || [],
    }),
    [node?.id]
  );

  const [formData, setFormData] = useState(initialFormData);

  // Reset form when node changes by tracking node key
  const nodeKey = node?.id || "none";
  const [lastNodeKey, setLastNodeKey] = useState(nodeKey);
  if (nodeKey !== lastNodeKey) {
    setLastNodeKey(nodeKey);
    setFormData(initialFormData);
  }

  if (!node) {
    return (
      <Paper
        sx={{
          p: 3,
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#1f2937",
        }}
      >
        <Typography color="text.secondary">
          Select a node to edit its properties
        </Typography>
      </Paper>
    );
  }

  const handleSave = () => {
    onSave(node.id, {
      name: formData.name,
      description: formData.description,
      category: formData.category,
      category_color: categories[formData.category]?.category_color || "gray",
      link: formData.link,
      api_image_path: formData.api_image_path,
      filename: formData.filename,
      highlighted_path: formData.highlighted_path ? "True" : "False",
      parents: formData.parents,
      children: formData.children,
      disciplines: formData.disciplines,
    });
  };

  const categoryOptions = Object.keys(categories);
  const nodeOptions = allNodes
    .filter((n) => n.id !== node.id)
    .map((n) => ({ id: n.id, label: `${n.id}: ${n.data.name}` }));

  const colorScheme = getColorScheme(
    categories[formData.category]?.category_color || "gray"
  );

  return (
    <Paper
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        backgroundColor: "#1f2937",
        overflow: "hidden",
      }}
    >
      {/* Header */}
      <Box
        sx={{
          p: 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: "1px solid #374151",
          background: `linear-gradient(135deg, ${colorScheme.gradientTop}33, ${colorScheme.gradientBottom}33)`,
        }}
      >
        <Box>
          <Typography variant="h6" sx={{ color: "#f9fafb" }}>
            Edit Node
          </Typography>
          <Typography variant="caption" sx={{ color: "#9ca3af" }}>
            ID: {node.id}
          </Typography>
        </Box>
        <IconButton onClick={onClose} size="small" sx={{ color: "#9ca3af" }}>
          <CloseIcon />
        </IconButton>
      </Box>

      {/* Form */}
      <Box sx={{ flex: 1, overflow: "auto", p: 2 }}>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {/* Name */}
          <TextField
            label="Node Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            fullWidth
            size="small"
            required
          />

          {/* Description */}
          <TextField
            label="Description"
            value={formData.description}
            onChange={(e) =>
              setFormData({ ...formData, description: e.target.value })
            }
            fullWidth
            multiline
            rows={3}
            size="small"
          />

          {/* Category */}
          <FormControl fullWidth size="small">
            <InputLabel>Category</InputLabel>
            <Select
              value={formData.category}
              label="Category"
              onChange={(e) =>
                setFormData({ ...formData, category: e.target.value })
              }
            >
              {categoryOptions.map((cat) => (
                <MenuItem key={cat} value={cat}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <Box
                      sx={{
                        width: 12,
                        height: 12,
                        borderRadius: "50%",
                        backgroundColor: getColorScheme(
                          categories[cat].category_color
                        ).baseColor,
                      }}
                    />
                    {cat}
                  </Box>
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {/* Filename */}
          <TextField
            label="Filename"
            value={formData.filename}
            onChange={(e) =>
              setFormData({ ...formData, filename: e.target.value })
            }
            fullWidth
            size="small"
            helperText="Internal identifier (e.g., learning-tree-1)"
          />

          <Divider sx={{ my: 1 }} />

          {/* Link */}
          <TextField
            label="Link"
            value={formData.link}
            onChange={(e) => setFormData({ ...formData, link: e.target.value })}
            fullWidth
            size="small"
            placeholder="/library?nav=Articles&article=..."
            helperText="URL path to content"
          />

          {/* Image Path */}
          <TextField
            label="Image Path"
            value={formData.api_image_path}
            onChange={(e) =>
              setFormData({ ...formData, api_image_path: e.target.value })
            }
            fullWidth
            size="small"
            placeholder="images/tree-thumbnails/..."
            helperText="CDN-relative path to thumbnail"
          />

          {/* Highlighted */}
          <FormControlLabel
            control={
              <Switch
                checked={formData.highlighted_path}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    highlighted_path: e.target.checked,
                  })
                }
              />
            }
            label="Highlighted Path"
          />

          {/* Disciplines / Fields */}
          <Autocomplete
            multiple
            options={Object.keys(DEFAULT_DISCIPLINES)}
            value={formData.disciplines || []}
            onChange={(_, newValue) =>
              setFormData({ ...formData, disciplines: newValue })
            }
            renderInput={(params) => (
              <TextField {...params} label="Disciplines (Fields)" size="small" />
            )}
            renderTags={(value, getTagProps) =>
              value.map((option, index) => {
                const { key, ...tagProps } = getTagProps({ index });
                const color = DEFAULT_DISCIPLINES[option] || "#6b7280";
                return (
                  <Chip
                    key={key}
                    label={option}
                    size="small"
                    sx={{
                      backgroundColor: `${color}22`,
                      borderColor: color,
                      borderWidth: 1,
                      color: "#fff",
                    }}
                    {...tagProps}
                  />
                );
              })
            }
            size="small"
          />

          <Divider sx={{ my: 1 }} />

          {/* Parent Nodes */}
          <Autocomplete
            multiple
            options={nodeOptions}
            getOptionLabel={(option) => option.label}
            value={nodeOptions.filter((opt) =>
              formData.parents.includes(opt.id)
            )}
            onChange={(_, newValue) =>
              setFormData({ ...formData, parents: newValue.map((v) => v.id) })
            }
            renderInput={(params) => (
              <TextField {...params} label="Parent Nodes" size="small" />
            )}
            renderTags={(value, getTagProps) =>
              value.map((option, index) => {
                const { key, ...tagProps } = getTagProps({ index });
                return (
                  <Chip
                    key={key}
                    label={option.id}
                    size="small"
                    {...tagProps}
                  />
                );
              })
            }
            size="small"
          />

          {/* Child Nodes */}
          <Autocomplete
            multiple
            options={nodeOptions}
            getOptionLabel={(option) => option.label}
            value={nodeOptions.filter((opt) =>
              formData.children.includes(opt.id)
            )}
            onChange={(_, newValue) =>
              setFormData({ ...formData, children: newValue.map((v) => v.id) })
            }
            renderInput={(params) => (
              <TextField {...params} label="Child Nodes" size="small" />
            )}
            renderTags={(value, getTagProps) =>
              value.map((option, index) => {
                const { key, ...tagProps } = getTagProps({ index });
                return (
                  <Chip
                    key={key}
                    label={option.id}
                    size="small"
                    {...tagProps}
                  />
                );
              })
            }
            size="small"
          />
        </Box>
      </Box>

      {/* Footer */}
      <Box
        sx={{
          p: 2,
          borderTop: "1px solid #374151",
          display: "flex",
          gap: 1,
          justifyContent: "flex-end",
        }}
      >
        <Button variant="outlined" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="contained"
          startIcon={<SaveIcon />}
          onClick={handleSave}
        >
          Save Changes
        </Button>
      </Box>
    </Paper>
  );
}
