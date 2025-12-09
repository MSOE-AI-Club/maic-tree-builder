/**
 * Category Panel - Manage tree categories
 */

import { useState } from "react";
import {
  Box,
  Typography,
  Paper,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  IconButton,
  TextField,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Collapse,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import ExpandLess from "@mui/icons-material/ExpandLess";
import ExpandMore from "@mui/icons-material/ExpandMore";
import CircleIcon from "@mui/icons-material/Circle";
import type { Categories } from "../types";
import type { CustomNode } from "../utils/edgeGenerator";
import { getAvailableColors, colorToHex } from "../utils/colorUtils";

interface CategoryPanelProps {
  categories: Categories;
  nodes: CustomNode[];
  onAddCategory: (name: string, color: string) => void;
  onUpdateCategory: (name: string, color: string) => void;
  onDeleteCategory: (name: string) => void;
  onSelectNode: (nodeId: string) => void;
  selectedNodeId: string | null;
}

export default function CategoryPanel({
  categories,
  nodes,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
  onSelectNode,
  selectedNodeId,
}: CategoryPanelProps) {
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(
    new Set()
  );
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryColor, setNewCategoryColor] = useState("gray");

  const availableColors = getAvailableColors();

  const toggleCategory = (categoryName: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(categoryName)) {
        next.delete(categoryName);
      } else {
        next.add(categoryName);
      }
      return next;
    });
  };

  const handleOpenDialog = (categoryName?: string) => {
    if (categoryName) {
      setEditingCategory(categoryName);
      setNewCategoryName(categoryName);
      setNewCategoryColor(categories[categoryName]?.category_color || "gray");
    } else {
      setEditingCategory(null);
      setNewCategoryName("");
      setNewCategoryColor("gray");
    }
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingCategory(null);
    setNewCategoryName("");
    setNewCategoryColor("gray");
  };

  const handleSaveCategory = () => {
    if (editingCategory) {
      onUpdateCategory(editingCategory, newCategoryColor);
    } else if (newCategoryName.trim()) {
      onAddCategory(newCategoryName.trim(), newCategoryColor);
    }
    handleCloseDialog();
  };

  const handleDeleteCategory = (categoryName: string) => {
    if (
      window.confirm(`Delete category "${categoryName}" and all its nodes?`)
    ) {
      onDeleteCategory(categoryName);
    }
  };

  // Group nodes by category
  const nodesByCategory = nodes.reduce((acc, node) => {
    const cat = node.data.category;
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(node);
    return acc;
  }, {} as Record<string, CustomNode[]>);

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
        }}
      >
        <Typography variant="h6" sx={{ color: "#f9fafb" }}>
          Categories
        </Typography>
        <IconButton
          size="small"
          onClick={() => handleOpenDialog()}
          sx={{ color: "#9ca3af" }}
        >
          <AddIcon />
        </IconButton>
      </Box>

      {/* Category List */}
      <Box sx={{ flex: 1, overflow: "auto" }}>
        <List dense disablePadding>
          {Object.entries(categories).map(([categoryName, category]) => {
            const categoryNodes = nodesByCategory[categoryName] || [];
            const isExpanded = expandedCategories.has(categoryName);

            return (
              <Box key={categoryName}>
                <ListItem
                  disablePadding
                  secondaryAction={
                    <Box sx={{ display: "flex" }}>
                      <IconButton
                        size="small"
                        onClick={() => handleOpenDialog(categoryName)}
                        sx={{ color: "#6b7280" }}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        onClick={() => handleDeleteCategory(categoryName)}
                        sx={{ color: "#6b7280" }}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  }
                >
                  <ListItemButton onClick={() => toggleCategory(categoryName)}>
                    <ListItemIcon sx={{ minWidth: 32 }}>
                      <CircleIcon
                        sx={{
                          fontSize: 16,
                          color: colorToHex(category.category_color),
                        }}
                      />
                    </ListItemIcon>
                    <ListItemText
                      primary={categoryName}
                      secondary={`${categoryNodes.length} nodes`}
                      primaryTypographyProps={{ sx: { color: "#f9fafb" } }}
                      secondaryTypographyProps={{ sx: { color: "#9ca3af" } }}
                    />
                    {isExpanded ? (
                      <ExpandLess sx={{ color: "#6b7280" }} />
                    ) : (
                      <ExpandMore sx={{ color: "#6b7280" }} />
                    )}
                  </ListItemButton>
                </ListItem>

                <Collapse in={isExpanded} timeout="auto" unmountOnExit>
                  <List disablePadding sx={{ pl: 4 }}>
                    {categoryNodes
                      .sort((a, b) => parseInt(a.id) - parseInt(b.id))
                      .map((node) => (
                        <ListItemButton
                          key={node.id}
                          selected={selectedNodeId === node.id}
                          onClick={() => onSelectNode(node.id)}
                          sx={{
                            py: 0.5,
                            "&.Mui-selected": {
                              backgroundColor: "rgba(59, 130, 246, 0.2)",
                            },
                          }}
                        >
                          <ListItemText
                            primary={
                              <Box
                                sx={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 1,
                                }}
                              >
                                <Chip
                                  label={node.id}
                                  size="small"
                                  sx={{
                                    height: 18,
                                    fontSize: "0.65rem",
                                    backgroundColor: colorToHex(
                                      category.category_color
                                    ),
                                    color: "#fff",
                                  }}
                                />
                                <Typography
                                  variant="body2"
                                  sx={{
                                    color: "#d1d5db",
                                    whiteSpace: "nowrap",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                  }}
                                >
                                  {node.data.name}
                                </Typography>
                              </Box>
                            }
                          />
                        </ListItemButton>
                      ))}
                  </List>
                </Collapse>
              </Box>
            );
          })}
        </List>
      </Box>

      {/* Add/Edit Category Dialog */}
      <Dialog
        open={dialogOpen}
        onClose={handleCloseDialog}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>
          {editingCategory ? "Edit Category" : "Add Category"}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 1 }}>
            {!editingCategory && (
              <TextField
                label="Category Name"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                fullWidth
                size="small"
                autoFocus
              />
            )}
            <FormControl fullWidth size="small">
              <InputLabel>Color</InputLabel>
              <Select
                value={newCategoryColor}
                label="Color"
                onChange={(e) => setNewCategoryColor(e.target.value)}
              >
                {availableColors.map((color) => (
                  <MenuItem key={color} value={color}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <CircleIcon
                        sx={{ fontSize: 16, color: colorToHex(color) }}
                      />
                      {color}
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button
            onClick={handleSaveCategory}
            variant="contained"
            disabled={!editingCategory && !newCategoryName.trim()}
          >
            {editingCategory ? "Update" : "Add"}
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
}
