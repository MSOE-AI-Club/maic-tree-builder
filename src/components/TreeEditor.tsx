/**
 * Main Tree Editor component with React Flow canvas
 */

import { useCallback, useMemo, useEffect } from "react";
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
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Box, CircularProgress, Alert, Typography } from "@mui/material";
import TreeNode from "./TreeNode";
import { generateEdges, type CustomNode } from "../utils/edgeGenerator";
import { addEdge as addTreeEdge, canConnect } from "../utils/edgeGenerator";
import { colorToHex } from "../utils/colorUtils";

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

export default function TreeEditor({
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

  // Use React Flow state management
  const [nodes, setNodes, onNodesChange] = useNodesState(inputNodes);
  const edges = useMemo(() => generateEdges(nodes as CustomNode[]), [nodes]);
  const [, setEdges, onEdgesChange] = useEdgesState(edges);

  // Sync external nodes to internal state
  useEffect(() => {
    setNodes(inputNodes);
  }, [inputNodes, setNodes]);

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
        nodes={nodes}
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
      </ReactFlow>
    </Box>
  );
}
