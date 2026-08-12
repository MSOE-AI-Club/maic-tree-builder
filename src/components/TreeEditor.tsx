/**
 * Main Tree Editor component with React Flow canvas
 */

import { useCallback, useMemo, useEffect, useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Panel,
  useNodesState,
  useEdgesState,
  type NodeTypes,
  type OnNodesChange,
  type OnConnect,
  type FitViewOptions,
  addEdge as rfAddEdge,
  BackgroundVariant,
  useReactFlow,
  ReactFlowProvider,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  Box,
  CircularProgress,
  Alert,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Checkbox,
  FormControlLabel,
  FormGroup,
} from "@mui/material";
import TreeNode from "./TreeNode";
import { generateEdges, type CustomNode } from "../utils/edgeGenerator";
import { addEdge as addTreeEdge, canConnect } from "../utils/edgeGenerator";
import { colorToHex } from "../utils/colorUtils";
import { DEFAULT_DISCIPLINES } from "../hooks/useTreeData";

interface TreeEditorProps {
  nodes: CustomNode[];
  setNodes: React.Dispatch<React.SetStateAction<CustomNode[]>>;
  isLoading?: boolean;
  error?: string | null;
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string | null) => void;
  onEditNode: (nodeId: string) => void;
  onDeleteNode: (nodeId: string) => void;
}

const fitViewOptions: FitViewOptions = {
  minZoom: 0.1,
  maxZoom: 1.5,
  padding: 0.2,
};

function TreeEditorContent({
  nodes: inputNodes,
  setNodes: setInputNodes,
  isLoading,
  error,
  selectedNodeId,
  onSelectNode,
  onEditNode,
  onDeleteNode,
}: TreeEditorProps) {
  // Create custom node types with callbacks
  const nodeTypes: NodeTypes = useMemo(
    () => ({
      treeNode: (props: React.ComponentProps<typeof TreeNode>) => (
        <TreeNode {...props} onEdit={onEditNode} onDelete={onDeleteNode} />
      ),
    }),
    [onEditNode, onDeleteNode]
  );

  const [activeDiscipline, setActiveDiscipline] = useState<string | null>(null);
  const [showOutlines, setShowOutlines] = useState<boolean>(false);
  const [isolateSubtree, setIsolateSubtree] = useState<boolean>(false);

  // Use React Flow state management
  const [nodes, setNodes, onNodesChange] = useNodesState(inputNodes);
  const edges = useMemo(() => generateEdges(nodes as CustomNode[]), [nodes]);
  const [, setEdges, onEdgesChange] = useEdgesState(edges);

  const { fitView } = useReactFlow();

  const handleZoomToDiscipline = useCallback(
    (discipline: string) => {
      const matchingNodes = nodes.filter((node) => {
        const disciplines = (node.data?.disciplines || []) as string[];
        return disciplines.includes(discipline);
      });

      if (matchingNodes.length > 0) {
        fitView({
          nodes: matchingNodes,
          duration: 800,
          padding: 0.3,
        });
      }
    },
    [nodes, fitView]
  );

  // Sync external nodes to internal state
  useEffect(() => {
    setNodes(inputNodes);
  }, [inputNodes, setNodes]);

  const processedNodes = useMemo(() => {
    return nodes.map((node) => {
      const nodeDisciplines = (node.data.disciplines || []) as string[];
      const isHidden =
        isolateSubtree &&
        activeDiscipline &&
        !nodeDisciplines.includes(activeDiscipline);

      return {
        ...node,
        hidden: !!isHidden,
        data: {
          ...node.data,
          activeDiscipline,
          showOutlines,
        },
      };
    });
  }, [nodes, isolateSubtree, activeDiscipline, showOutlines]);

  // Sync internal state back to parent
  const handleNodesChange: OnNodesChange<CustomNode> = useCallback(
    (changes) => {
      onNodesChange(changes);
    },
    [onNodesChange]
  );

  // Handle node selection
  const handleNodeClick = useCallback(
    (_: React.MouseEvent, node: CustomNode) => {
      onSelectNode(node.id);
    },
    [onSelectNode]
  );

  // Handle pane click (deselect)
  const handlePaneClick = useCallback(() => {
    onSelectNode(null);
  }, [onSelectNode]);

  // Handle node drag stop (sync to parent)
  const handleNodeDragStop = useCallback(
    (_: React.MouseEvent, node: CustomNode) => {
      setInputNodes((prevNodes) => {
        const index = prevNodes.findIndex((n) => n.id === node.id);
        if (index !== -1) {
          const newNodes = [...prevNodes];
          newNodes[index] = {
            ...newNodes[index],
            position: node.position,
          };
          return newNodes;
        }
        return prevNodes;
      });
    },
    [setInputNodes]
  );

  // Handle new edge connections
  const onConnect: OnConnect = useCallback(
    (params) => {
      if (!params.source || !params.target) return;

      if (canConnect(nodes as CustomNode[], params.source, params.target)) {
        // Update the tree data (parent/child relationships)
        setInputNodes((prevNodes) =>
          addTreeEdge(prevNodes as CustomNode[], params.source!, params.target!)
        );

        // Add visual edge
        setEdges((eds) => rfAddEdge(params, eds));
      }
    },
    [nodes, setInputNodes, setEdges]
  );

  // MiniMap node color function
  const getNodeColor = useCallback((node: CustomNode) => {
    return colorToHex(node.data.category_color || "gray");
  }, []);

  if (isLoading) {
    return (
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: "100%",
          flexDirection: "column",
          gap: 2,
        }}
      >
        <CircularProgress size={48} />
        <Typography variant="body1" color="text.secondary">
          Loading tree data...
        </Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ width: "100%", height: "100%" }}>
      <ReactFlow
        nodes={processedNodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={handleNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={handleNodeClick}
        onNodeDragStop={handleNodeDragStop}
        onPaneClick={handlePaneClick}
        onInit={() => {
          // Ready for future use
        }}
        fitView
        fitViewOptions={fitViewOptions}
        colorMode="dark"
        minZoom={0.05}
        maxZoom={2}
        snapToGrid
        snapGrid={[25, 25]}
        defaultEdgeOptions={{
          type: "default",
          animated: true,
          style: { strokeWidth: 4 },
        }}
        connectionLineStyle={{ strokeWidth: 3 }}
        attributionPosition="bottom-left"
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={25}
          size={1}
          color="#374151"
        />
        <Controls showInteractive />
        <MiniMap
          nodeColor={getNodeColor as (node: unknown) => string}
          nodeStrokeWidth={3}
          zoomable
          pannable
          style={{
            backgroundColor: "#1f2937",
            border: "1px solid #374151",
          }}
        />
        <Panel position="top-left">
          <Box
            sx={{
              backgroundColor: "rgba(31, 41, 55, 0.9)",
              borderRadius: 1,
              p: 1,
              border: "1px solid #374151",
            }}
          >
            <Typography variant="caption" sx={{ color: "#9ca3af" }}>
              Nodes: {nodes.length} | Edges: {edges.length}
              {selectedNodeId && ` | Selected: ${selectedNodeId}`}
            </Typography>
          </Box>
        </Panel>

        <Panel position="top-right">
          <Box
            sx={{
              backgroundColor: "rgba(31, 41, 55, 0.95)",
              backdropFilter: "blur(8px)",
              borderRadius: 2,
              p: 2,
              border: "1px solid #374151",
              boxShadow: "0 10px 15px -3px rgba(0,0,0,0.5)",
              display: "flex",
              flexDirection: "column",
              gap: 1.5,
              minWidth: 220,
            }}
          >
            <Typography
              variant="subtitle2"
              sx={{ color: "#f9fafb", fontWeight: 600 }}
            >
              Discipline Visualizer
            </Typography>

            <FormControl fullWidth size="small">
              <InputLabel
                id="discipline-select-label"
                sx={{ color: "#9ca3af" }}
              >
                Field / Discipline
              </InputLabel>
              <Select
                labelId="discipline-select-label"
                value={activeDiscipline || ""}
                label="Field / Discipline"
                onChange={(e) => {
                  const val = e.target.value;
                  const newDisc = val === "" ? null : val;
                  setActiveDiscipline(newDisc);
                  if (newDisc) {
                    setTimeout(() => handleZoomToDiscipline(newDisc), 50);
                  }
                }}
                sx={{
                  color: "#fff",
                  ".MuiOutlinedInput-notchedOutline": {
                    borderColor: "#4b5563",
                  },
                  "&:hover .MuiOutlinedInput-notchedOutline": {
                    borderColor: "#6b7280",
                  },
                  "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                    borderColor: "#3b82f6",
                  },
                }}
              >
                <MenuItem value="">
                  <em>All Fields</em>
                </MenuItem>
                {Object.keys(DEFAULT_DISCIPLINES).map((disc) => (
                  <MenuItem key={disc} value={disc}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <Box
                        sx={{
                          width: 10,
                          height: 10,
                          borderRadius: "50%",
                          backgroundColor: DEFAULT_DISCIPLINES[disc],
                        }}
                      />
                      {disc}
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormGroup>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={showOutlines}
                    onChange={(e) => setShowOutlines(e.target.checked)}
                    sx={{
                      color: "#9ca3af",
                      "&.Mui-checked": { color: "#3b82f6" },
                    }}
                  />
                }
                label={
                  <Typography variant="body2" sx={{ color: "#d1d5db" }}>
                    Show Outlines
                  </Typography>
                }
              />
              <FormControlLabel
                control={
                  <Checkbox
                    checked={isolateSubtree}
                    onChange={(e) => setIsolateSubtree(e.target.checked)}
                    disabled={!activeDiscipline}
                    sx={{
                      color: "#9ca3af",
                      "&.Mui-checked": { color: "#3b82f6" },
                      "&.Mui-disabled": { color: "#4b5563" },
                    }}
                  />
                }
                label={
                  <Typography
                    variant="body2"
                    sx={{ color: activeDiscipline ? "#d1d5db" : "#6b7280" }}
                  >
                    Isolate Subtree
                  </Typography>
                }
              />
            </FormGroup>
          </Box>
        </Panel>
      </ReactFlow>
    </Box>
  );
}

export default function TreeEditor(props: TreeEditorProps) {
  return (
    <ReactFlowProvider>
      <TreeEditorContent {...props} />
    </ReactFlowProvider>
  );
}
