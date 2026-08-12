/**
 * Custom tree node component for React Flow editor
 * Editable version of maic-website's LearningTreeNode
 */

import { memo, useState, useMemo } from "react";
import { Handle, Position, type NodeProps, type Node } from "@xyflow/react";
import {
  Card,
  CardContent,
  CardMedia,
  Typography,
  Box,
  IconButton,
  Tooltip,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import LinkIcon from "@mui/icons-material/Link";
import type { FlowNodeData } from "../types";
import { getColorScheme } from "../utils/colorUtils";
import { DEFAULT_DISCIPLINES } from "../hooks/useTreeData";

// CDN base URL for images
const CDN_BASE_URL = "https://msoe-ai-club.github.io/maic-content";

type TreeNodeComponentData = FlowNodeData & Record<string, unknown>;

interface TreeNodeProps
  extends NodeProps<Node<TreeNodeComponentData, "treeNode">> {
  onEdit?: (nodeId: string) => void;
  onDelete?: (nodeId: string) => void;
}

const TreeNode = memo(
  ({ id, data, selected, onEdit, onDelete }: TreeNodeProps) => {
    const [isHovered, setIsHovered] = useState(false);
    const colorScheme = getColorScheme(data.category_color || "gray");

    const isExpanded = selected || isHovered;

    const disciplines = (data.disciplines || []) as string[];
    const activeDiscipline = data.activeDiscipline as string | null;
    const showOutlines = data.showOutlines as boolean;

    const matchesActiveDiscipline = activeDiscipline
      ? disciplines.includes(activeDiscipline)
      : true;

    const isDimmed = activeDiscipline && !matchesActiveDiscipline;

    const activeDisciplineColor =
      activeDiscipline && disciplines.includes(activeDiscipline)
        ? DEFAULT_DISCIPLINES[activeDiscipline] || "#fff"
        : null;

    const outlineShadow = useMemo(() => {
      if (!showOutlines || disciplines.length === 0) return "none";
      const color = DEFAULT_DISCIPLINES[disciplines[0]] || "#6b7280";
      return `0 0 0 4px ${color}`;
    }, [showOutlines, disciplines]);

    // Resolve image URL
    const imageUrl = useMemo(() => {
      if (!data.api_image_path || data.api_image_path.trim() === "") {
        return "";
      }

      // Check if it's already a full URL
      if (
        data.api_image_path.startsWith("http://") ||
        data.api_image_path.startsWith("https://")
      ) {
        return data.api_image_path;
      }

      // Construct CDN URL
      const path = data.api_image_path.startsWith("/")
        ? data.api_image_path
        : `/${data.api_image_path}`;
      return `${CDN_BASE_URL}${path}`;
    }, [data.api_image_path]);

    return (
      <Box
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        sx={{
          transition: "all 0.2s ease-in-out",
          transform: isExpanded ? "scale(1.05)" : "scale(1)",
          opacity: isDimmed ? 0.15 : 1,
          pointerEvents: isDimmed ? "none" : "auto",
        }}
      >
        {/* Input Handle (top) */}
        <Handle
          type="target"
          position={Position.Top}
          style={{
            background: colorScheme.baseColor,
            width: 12,
            height: 12,
            border: "2px solid #1a1a2e",
          }}
        />

        <Card
          sx={{
            width: isExpanded ? 280 : 200,
            background: `linear-gradient(135deg, ${colorScheme.gradientTop}, ${colorScheme.gradientBottom})`,
            border: activeDisciplineColor
              ? `3px solid ${activeDisciplineColor}`
              : selected
              ? "3px solid #fff"
              : "2px solid rgba(255,255,255,0.2)",
            boxShadow: activeDisciplineColor
              ? `0 0 15px ${activeDisciplineColor}`
              : outlineShadow !== "none"
              ? outlineShadow
              : "none",
            borderRadius: 2,
            cursor: "grab",
            "&:active": { cursor: "grabbing" },
            overflow: "hidden",
          }}
        >
          {/* Thumbnail Image */}
          {imageUrl && (
            <CardMedia
              component="img"
              height={isExpanded ? 120 : 80}
              image={imageUrl}
              alt={data.name}
              sx={{
                objectFit: "cover",
              }}
              onError={(e) => {
                // Hide broken images
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
          )}

          <CardContent sx={{ p: 1.5, "&:last-child": { pb: 1.5 } }}>
            {/* Header with actions */}
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                mb: 0.5,
              }}
            >
              <Typography
                variant="caption"
                sx={{
                  color: colorScheme.textColor,
                  opacity: 0.8,
                  fontSize: "0.65rem",
                  textTransform: "uppercase",
                }}
              >
                {data.category}
              </Typography>

              {/* Disciplines Dots */}
              {disciplines.length > 0 && (
                <Box sx={{ display: "flex", gap: 0.5, ml: 1, mr: "auto" }}>
                  {disciplines.map((d) => {
                    const color = DEFAULT_DISCIPLINES[d] || "#6b7280";
                    return (
                      <Tooltip key={d} title={d} arrow>
                        <Box
                          sx={{
                            width: 8,
                            height: 8,
                            borderRadius: "50%",
                            backgroundColor: color,
                            boxShadow: `0 0 4px ${color}`,
                          }}
                        />
                      </Tooltip>
                    );
                  })}
                </Box>
              )}

              {isExpanded && (
                <Box sx={{ display: "flex", gap: 0.5 }}>
                  {data.link && (
                    <Tooltip title="Has link">
                      <LinkIcon
                        sx={{
                          fontSize: 14,
                          color: colorScheme.textColor,
                          opacity: 0.6,
                        }}
                      />
                    </Tooltip>
                  )}
                  <Tooltip title="Edit node">
                    <IconButton
                      size="small"
                      onClick={(e) => {
                        e.stopPropagation();
                        onEdit?.(id);
                      }}
                      sx={{ p: 0.25, color: colorScheme.textColor }}
                    >
                      <EditIcon sx={{ fontSize: 14 }} />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Delete node">
                    <IconButton
                      size="small"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete?.(id);
                      }}
                      sx={{ p: 0.25, color: colorScheme.textColor }}
                    >
                      <DeleteIcon sx={{ fontSize: 14 }} />
                    </IconButton>
                  </Tooltip>
                </Box>
              )}
            </Box>

            {/* Node name */}
            <Typography
              variant="subtitle2"
              sx={{
                color: colorScheme.textColor,
                fontWeight: 600,
                lineHeight: 1.2,
                mb: isExpanded ? 1 : 0,
              }}
            >
              {data.name}
            </Typography>

            {/* Expanded content */}
            {isExpanded && (
              <>
                <Typography
                  variant="body2"
                  sx={{
                    color: colorScheme.textColor,
                    opacity: 0.85,
                    fontSize: "0.75rem",
                    lineHeight: 1.4,
                    display: "-webkit-box",
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: "vertical",
                    overflow: "hidden",
                  }}
                >
                  {data.description || "No description"}
                </Typography>

                {/* Node info */}
                <Box
                  sx={{
                    mt: 1,
                    pt: 1,
                    borderTop: "1px solid rgba(255,255,255,0.2)",
                  }}
                >
                  <Typography
                    variant="caption"
                    sx={{
                      color: colorScheme.textColor,
                      opacity: 0.7,
                      fontSize: "0.6rem",
                      display: "block",
                    }}
                  >
                    ID: {id} | Parents: {data.parents?.length || 0} | Children:{" "}
                    {data.children?.length || 0}
                  </Typography>
                </Box>
              </>
            )}
          </CardContent>
        </Card>

        {/* Output Handle (bottom) */}
        <Handle
          type="source"
          position={Position.Bottom}
          style={{
            background: colorScheme.baseColor,
            width: 12,
            height: 12,
            border: "2px solid #1a1a2e",
          }}
        />
      </Box>
    );
  }
);

TreeNode.displayName = "TreeNode";

export default TreeNode;
