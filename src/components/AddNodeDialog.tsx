/**
 * Add Node Dialog - Form for creating new nodes
 */

import { useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Autocomplete,
  Chip,
} from "@mui/material";
import type { Categories, TreeNodeData } from "../types";
import type { CustomNode } from "../utils/edgeGenerator";
import { getColorScheme } from "../utils/colorUtils";
import { getSuggestedPosition } from "../utils/positionCalculator";

interface AddNodeDialogProps {
  open: boolean;
  onClose: () => void;
  onAdd: (node: TreeNodeData, category: string) => void;
  categories: Categories;
  existingNodes: CustomNode[];
}

export default function AddNodeDialog({
  open,
  onClose,
  onAdd,
  categories,
  existingNodes,
}: AddNodeDialogProps) {
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    category: Object.keys(categories)[0] || "",
    link: "",
    api_image_path: "",
    filename: "",
    parents: [] as string[],
  });

  // Generate next available ID
  const getNextId = () => {
    const existingIds = existingNodes.map((n) => parseInt(n.id));
    const maxId = Math.max(...existingIds, 0);
    return String(maxId + 1);
  };

  const handleAdd = () => {
    const newId = getNextId();
    const suggestedPos = getSuggestedPosition(
      existingNodes,
      formData.parents[0]
    );

    const newNode: TreeNodeData = {
      id: newId,
      filename: formData.filename || `node-${newId}`,
      name: formData.name,
      description: formData.description,
      category: formData.category,
      api_image_path: formData.api_image_path,
      link: formData.link,
      highlighted_path: "False",
      position: suggestedPos,
      parents: formData.parents,
      children: [],
    };

    onAdd(newNode, formData.category);
    handleClose();
  };

  const handleClose = () => {
    setFormData({
      name: "",
      description: "",
      category: Object.keys(categories)[0] || "",
      link: "",
      api_image_path: "",
      filename: "",
      parents: [],
    });
    onClose();
  };

  const categoryOptions = Object.keys(categories);
  const nodeOptions = existingNodes.map((n) => ({
    id: n.id,
    label: `${n.id}: ${n.data.name}`,
  }));

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>Add New Node</DialogTitle>
      <DialogContent>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 1 }}>
          <TextField
            label="Node Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            fullWidth
            size="small"
            required
            autoFocus
          />

          <TextField
            label="Description"
            value={formData.description}
            onChange={(e) =>
              setFormData({ ...formData, description: e.target.value })
            }
            fullWidth
            multiline
            rows={2}
            size="small"
          />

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

          <TextField
            label="Filename (optional)"
            value={formData.filename}
            onChange={(e) =>
              setFormData({ ...formData, filename: e.target.value })
            }
            fullWidth
            size="small"
            placeholder="auto-generated if empty"
          />

          <TextField
            label="Link (optional)"
            value={formData.link}
            onChange={(e) => setFormData({ ...formData, link: e.target.value })}
            fullWidth
            size="small"
            placeholder="/library?nav=Articles&article=..."
          />

          <TextField
            label="Image Path (optional)"
            value={formData.api_image_path}
            onChange={(e) =>
              setFormData({ ...formData, api_image_path: e.target.value })
            }
            fullWidth
            size="small"
            placeholder="images/tree-thumbnails/..."
          />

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
              <TextField
                {...params}
                label="Parent Nodes (optional)"
                size="small"
              />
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
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose}>Cancel</Button>
        <Button
          onClick={handleAdd}
          variant="contained"
          disabled={!formData.name.trim() || !formData.category}
        >
          Add Node
        </Button>
      </DialogActions>
    </Dialog>
  );
}
