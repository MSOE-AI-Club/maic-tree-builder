/**
 * Position calculation utilities for learning tree nodes
 * Implements layout algorithm matching maic-website
 */

import type { CustomNode } from "./edgeGenerator";

const DEFAULT_Y_SPACING = 500;
const DEFAULT_X_SPACING = 300;

/**
 * Calculate node positions based on parent relationships
 * Root node starts at (0, 0), children are positioned below
 */
export function calculatePositions(nodes: CustomNode[]): CustomNode[] {
  const childrenMap = new Map<string, string[]>();
  const levels = new Map<string, number>();

  // Build children map
  nodes.forEach((node) => {
    if (node.data.parents) {
      node.data.parents.forEach((parentId) => {
        if (!childrenMap.has(parentId)) {
          childrenMap.set(parentId, []);
        }
        childrenMap.get(parentId)?.push(node.id);
      });
    }
  });

  // Calculate levels (depth)
  const queue: { id: string; level: number }[] = [];
  const visited = new Set<string>();

  // Find roots
  const roots = nodes.filter(
    (n) => !n.data.parents || n.data.parents.length === 0
  );
  roots.forEach((root) => {
    queue.push({ id: root.id, level: 0 });
    visited.add(root.id);
  });

  // If no roots, use node 1
  if (queue.length === 0) {
    const node1 = nodes.find((n) => n.id === "1");
    if (node1) {
      queue.push({ id: node1.id, level: 0 });
      visited.add(node1.id);
    }
  }

  while (queue.length > 0) {
    const { id, level } = queue.shift()!;
    levels.set(id, level);

    const children = childrenMap.get(id) || [];
    children.forEach((childId) => {
      if (!visited.has(childId)) {
        visited.add(childId);
        queue.push({ id: childId, level: level + 1 });
      }
    });
  }

  // Assign positions by level
  const levelNodes = new Map<number, string[]>();
  levels.forEach((level, id) => {
    if (!levelNodes.has(level)) {
      levelNodes.set(level, []);
    }
    levelNodes.get(level)?.push(id);
  });

  const newPositions = new Map<string, { x: number; y: number }>();

  levelNodes.forEach((ids, level) => {
    const count = ids.length;
    const totalWidth = (count - 1) * DEFAULT_X_SPACING;
    const startX = -totalWidth / 2;

    ids.forEach((id, index) => {
      newPositions.set(id, {
        x: startX + index * DEFAULT_X_SPACING,
        y: level * DEFAULT_Y_SPACING,
      });
    });
  });

  return nodes.map((node) => {
    const pos = newPositions.get(node.id);
    if (pos) {
      return { ...node, position: pos };
    }
    // If not reachable, place far away
    return { ...node, position: { x: 0, y: 0 } };
  });
}

/**
 * Auto-layout using a simple tree layout algorithm
 */
export function autoLayout(nodes: CustomNode[]): CustomNode[] {
  return calculatePositions(nodes);
}

/**
 * Get suggested position for a new node based on selected parent
 */
export function getSuggestedPosition(
  nodes: CustomNode[],
  parentId?: string
): { x: number; y: number } {
  if (!parentId) {
    // No parent - place at bottom of tree
    const maxY = Math.max(...nodes.map((n) => n.position.y), 0);
    return { x: 0, y: maxY + DEFAULT_Y_SPACING };
  }

  const parent = nodes.find((n) => n.id === parentId);
  if (!parent) {
    return { x: 0, y: DEFAULT_Y_SPACING };
  }

  // Find existing children positions
  const siblings = nodes.filter((n) => n.data.parents?.includes(parentId));

  if (siblings.length === 0) {
    // First child - place directly below parent
    return {
      x: parent.position.x,
      y: parent.position.y + DEFAULT_Y_SPACING,
    };
  }

  // Place to the right of rightmost sibling
  const maxSiblingX = Math.max(...siblings.map((s) => s.position.x));
  return {
    x: maxSiblingX + DEFAULT_X_SPACING,
    y: parent.position.y + DEFAULT_Y_SPACING,
  };
}

/**
 * Snap position to grid
 */
export function snapToGrid(
  position: { x: number; y: number },
  gridSize: number = 50
): { x: number; y: number } {
  return {
    x: Math.round(position.x / gridSize) * gridSize,
    y: Math.round(position.y / gridSize) * gridSize,
  };
}
