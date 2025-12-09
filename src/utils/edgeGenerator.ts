/**
 * Edge generation utilities for React Flow
 * Derives edges from parent/children relationships in tree nodes
 */

import type { Edge, Node } from "@xyflow/react";
import type { FlowNodeData } from "../types";
import { colorToHex } from "./colorUtils";

export type CustomNode = Node<
  FlowNodeData & Record<string, unknown>,
  "treeNode"
>;

/**
 * Generate React Flow edges from node children relationships
 */
export function generateEdges(nodes: CustomNode[]): Edge[] {
  const edges: Edge[] = [];
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  for (const node of nodes) {
    const children = node.data.children || [];

    for (let index = 0; index < children.length; index++) {
      const childId = children[index];
      const targetNode = nodeMap.get(childId);

      if (targetNode) {
        edges.push({
          id: `${node.id}-${childId}-${index}`,
          source: node.id,
          target: childId,
          type: "default",
          animated: true,
          style: {
            stroke: colorToHex(targetNode.data.category_color),
            strokeWidth: 4,
          },
        });
      }
    }
  }

  return edges;
}

/**
 * Add a new edge between two nodes
 * Updates both parent and child arrays
 */
export function addEdge(
  nodes: CustomNode[],
  sourceId: string,
  targetId: string
): CustomNode[] {
  return nodes.map((node) => {
    if (node.id === sourceId) {
      // Add child to source node
      const children = [...(node.data.children || [])];
      if (!children.includes(targetId)) {
        children.push(targetId);
      }
      return {
        ...node,
        data: { ...node.data, children },
      };
    }
    if (node.id === targetId) {
      // Add parent to target node
      const parents = [...(node.data.parents || [])];
      if (!parents.includes(sourceId)) {
        parents.push(sourceId);
      }
      return {
        ...node,
        data: { ...node.data, parents },
      };
    }
    return node;
  });
}

/**
 * Remove an edge between two nodes
 */
export function removeEdge(
  nodes: CustomNode[],
  sourceId: string,
  targetId: string
): CustomNode[] {
  return nodes.map((node) => {
    if (node.id === sourceId) {
      const children = (node.data.children || []).filter(
        (id) => id !== targetId
      );
      return {
        ...node,
        data: { ...node.data, children },
      };
    }
    if (node.id === targetId) {
      const parents = (node.data.parents || []).filter((id) => id !== sourceId);
      return {
        ...node,
        data: { ...node.data, parents },
      };
    }
    return node;
  });
}

/**
 * Validate edge connections (prevent cycles, self-loops)
 */
export function canConnect(
  nodes: CustomNode[],
  sourceId: string,
  targetId: string
): boolean {
  // Prevent self-loops
  if (sourceId === targetId) return false;

  // Check if edge already exists
  const sourceNode = nodes.find((n) => n.id === sourceId);
  if (sourceNode?.data.children?.includes(targetId)) return false;

  // Check for cycles (simple DFS)
  const visited = new Set<string>();
  const hasPathToSource = (nodeId: string): boolean => {
    if (nodeId === sourceId) return true;
    if (visited.has(nodeId)) return false;
    visited.add(nodeId);

    const node = nodes.find((n) => n.id === nodeId);
    const children = node?.data.children || [];
    return children.some(hasPathToSource);
  };

  return !hasPathToSource(targetId);
}
