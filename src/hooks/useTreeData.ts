/**
 * Hook for loading and managing tree data from maic-content CDN or local files
 */

import { useState, useCallback } from "react";
import type {
  TreeData,
  TreeNodeData,
  Categories,
  FlowNodeData,
} from "../types";
import type { CustomNode } from "../utils/edgeGenerator";

// CDN URLs
const DEFAULT_CONTENT_BASE_URL = "https://msoe-ai-club.github.io/maic-content";
const TREE_JSON_PATH = "/data/learning-tree/tree.json";

export const DEFAULT_DISCIPLINES: Record<string, string> = {
  "Computer Vision": "#3b82f6",
  "NLP": "#f97316",
  "Generative AI": "#22c55e",
  "Medical": "#ef4444",
  "Finance": "#eab308",
  "Sports": "#a855f7",
  "Games": "#ec4899",
  "Core CS": "#6b7280"
};

interface UseTreeDataReturn {
  treeData: TreeData | null;
  nodes: CustomNode[];
  categories: Categories;
  isLoading: boolean;
  error: string | null;
  loadFromCDN: () => Promise<void>;
  loadFromFile: (file: File) => Promise<void>;
  loadFromJSON: (json: string) => void;
  updateNode: (nodeId: string, updates: Partial<FlowNodeData>) => void;
  addNode: (node: TreeNodeData, category: string) => void;
  deleteNode: (nodeId: string) => void;
  updateNodePosition: (
    nodeId: string,
    position: { x: number; y: number }
  ) => void;
  addCategory: (name: string, color: string) => void;
  updateCategory: (name: string, color: string) => void;
  deleteCategory: (name: string) => void;
  exportTreeData: () => TreeData;
  setNodes: React.Dispatch<React.SetStateAction<CustomNode[]>>;
}

/**
 * Convert tree.json data to React Flow nodes with hierarchical layout
 * This replicates the positioning algorithm from maic-website/Tree.tsx
 */
function treeDataToNodes(data: TreeData): CustomNode[] {
  const allNodes: CustomNode[] = [];
  const nodeMap = new Map<string, CustomNode>();

  // First pass: Create all nodes with basic data (no positions yet)
  for (const [categoryName, category] of Object.entries(data.categories)) {
    for (const nodeData of category.nodes) {
      const node: CustomNode = {
        id: nodeData.id,
        type: "treeNode",
        position: { x: 0, y: 0 }, // Will be calculated
        data: {
          name: nodeData.name,
          description: nodeData.description,
          category: categoryName,
          category_color: category.category_color,
          api_image_path: nodeData.api_image_path,
          link: nodeData.link,
          highlighted_path: nodeData.highlighted_path,
          filename: nodeData.filename,
          parents: nodeData.parents || [],
          children: nodeData.children || [],
          disciplines: nodeData.disciplines || [],
        },
      };
      allNodes.push(node);
      nodeMap.set(nodeData.id, node);
    }
  }

  // Build a flat lookup for original node data (for parents array)
  const originalNodeData = new Map<string, TreeNodeData>();
  for (const category of Object.values(data.categories)) {
    for (const node of category.nodes) {
      originalNodeData.set(node.id, node);
    }
  }

  // Sort nodes by ID to process them in order (matching maic-website algorithm)
  allNodes.sort((a, b) => parseInt(a.id) - parseInt(b.id));

  // Second pass: Calculate positions using hierarchical algorithm
  const DEFAULT_HORIZONTAL_SPACING = 400;

  // Track children per parent for horizontal distribution
  // const childrenPlaced = new Map<string, number>();

  allNodes.forEach((node) => {
    const original = originalNodeData.get(node.id);
    if (!original) return;

    if (node.id === "1" || original.parents.length === 0) {
      // Root node or orphan node - place at origin or offset
      if (node.id === "1") {
        node.position = { x: 0, y: 0 };
      } else {
        // Place orphan nodes off to the side based on their ID
        const orphanIndex = parseInt(node.id);
        node.position = { x: orphanIndex * DEFAULT_HORIZONTAL_SPACING, y: 0 };
      }
    } else {
      // Calculate position based on parents
      const parents = original.parents;

      // Calculate average horizontal position from parents' horizontal_displacement values
      let totalHorizontalDisplacement = 0;
      parents.forEach((parentId) => {
        // Note: We don't have horizontal_displacement in tree.json, so we'll use the existing x position
        const parentNode = nodeMap.get(parentId);
        if (parentNode) {
          totalHorizontalDisplacement += parentNode.position.x;
        }
      });
      const averageX =
        parents.length > 0 ? totalHorizontalDisplacement / parents.length : 0;

      // Use existing horizontal position from tree.json as displacement
      const horizontalDisplacement = original.position?.x || 0;
      const x =
        horizontalDisplacement !== 0 ? horizontalDisplacement : averageX;

      // Calculate Y position: parent's Y + vertical displacement (default 500)
      const verticalDisplacement = original.position?.y || 0;
      let y = 0;
      if (verticalDisplacement === 0) {
        const firstParent = nodeMap.get(parents[0]);
        y = firstParent ? firstParent.position.y : 0;
        y += 500; // Default vertical displacement
      } else {
        y = verticalDisplacement;
      }

      node.position = { x, y };
    }
  });

  return allNodes;
}

/**
 * Convert React Flow nodes back to tree.json format
 */
function nodesToTreeData(
  nodes: CustomNode[],
  existingCategories: Categories,
  existingDisciplines?: Record<string, string>
): TreeData {
  const categories: Categories = {};

  // Initialize categories from existing
  for (const [name, cat] of Object.entries(existingCategories)) {
    categories[name] = {
      category_color: cat.category_color,
      nodes: [],
    };
  }

  // Group nodes by category
  for (const node of nodes) {
    const categoryName = node.data.category;

    if (!categories[categoryName]) {
      categories[categoryName] = {
        category_color: node.data.category_color || "gray",
        nodes: [],
      };
    }

    categories[categoryName].nodes.push({
      id: node.id,
      filename: node.data.filename,
      name: node.data.name,
      description: node.data.description,
      category: categoryName,
      api_image_path: node.data.api_image_path,
      link: node.data.link,
      highlighted_path: node.data.highlighted_path,
      position: {
        x: Math.round(node.position.x),
        y: Math.round(node.position.y),
      },
      parents: node.data.parents,
      children: node.data.children,
      disciplines: node.data.disciplines || [],
    });
  }

  // Sort nodes by ID within each category
  for (const category of Object.values(categories)) {
    category.nodes.sort((a, b) => parseInt(a.id) - parseInt(b.id));
  }

  return {
    categories,
    metadata: {
      total_nodes: nodes.length,
      total_categories: Object.keys(categories).length,
      generated_at: new Date().toISOString().split("T")[0],
      disciplines: existingDisciplines || DEFAULT_DISCIPLINES,
    },
  };
}

export function useTreeData(): UseTreeDataReturn {
  const [treeData, setTreeData] = useState<TreeData | null>(null);
  const [nodes, setNodes] = useState<CustomNode[]>([]);
  const [categories, setCategories] = useState<Categories>({});
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load tree data from CDN
  const loadFromCDN = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `${DEFAULT_CONTENT_BASE_URL}${TREE_JSON_PATH}`
      );

      if (!response.ok) {
        throw new Error(
          `Failed to fetch tree.json: ${response.status} ${response.statusText}`
        );
      }

      const data: TreeData = await response.json();
      setTreeData(data);
      setCategories(data.categories);
      setNodes(treeDataToNodes(data));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load tree data");
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Load tree data from local file
  const loadFromFile = useCallback(async (file: File) => {
    setIsLoading(true);
    setError(null);

    try {
      const text = await file.text();
      const data: TreeData = JSON.parse(text);
      setTreeData(data);
      setCategories(data.categories);
      setNodes(treeDataToNodes(data));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to parse tree file"
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Load tree data from JSON string
  const loadFromJSON = useCallback((json: string) => {
    try {
      const data: TreeData = JSON.parse(json);
      setTreeData(data);
      setCategories(data.categories);
      setNodes(treeDataToNodes(data));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid JSON");
    }
  }, []);

  // Update a specific node
  const updateNode = useCallback(
    (nodeId: string, updates: Partial<FlowNodeData>) => {
      setNodes((prevNodes) =>
        prevNodes.map((node) =>
          node.id === nodeId
            ? { ...node, data: { ...node.data, ...updates } }
            : node
        )
      );
    },
    []
  );

  // Add a new node
  const addNode = useCallback(
    (nodeData: TreeNodeData, category: string) => {
      const categoryData = categories[category];

      const newNode: CustomNode = {
        id: nodeData.id,
        type: "treeNode",
        position: nodeData.position || { x: 0, y: 0 },
        data: {
          name: nodeData.name,
          description: nodeData.description,
          category: category,
          category_color: categoryData?.category_color || "gray",
          api_image_path: nodeData.api_image_path,
          link: nodeData.link,
          highlighted_path: nodeData.highlighted_path,
          filename: nodeData.filename,
          parents: nodeData.parents || [],
          children: nodeData.children || [],
          disciplines: nodeData.disciplines || [],
        },
      };

      setNodes((prevNodes) => [...prevNodes, newNode]);
    },
    [categories]
  );

  // Delete a node
  const deleteNode = useCallback((nodeId: string) => {
    setNodes((prevNodes) => {
      // Remove node and clean up references
      return prevNodes
        .filter((node) => node.id !== nodeId)
        .map((node) => ({
          ...node,
          data: {
            ...node.data,
            parents: node.data.parents.filter((id) => id !== nodeId),
            children: node.data.children.filter((id) => id !== nodeId),
          },
        }));
    });
  }, []);

  // Update node position
  const updateNodePosition = useCallback(
    (nodeId: string, position: { x: number; y: number }) => {
      setNodes((prevNodes) =>
        prevNodes.map((node) =>
          node.id === nodeId ? { ...node, position } : node
        )
      );
    },
    []
  );

  // Add a new category
  const addCategory = useCallback((name: string, color: string) => {
    setCategories((prev) => ({
      ...prev,
      [name]: {
        category_color: color,
        nodes: [],
      },
    }));
  }, []);

  // Update category color
  const updateCategory = useCallback((name: string, color: string) => {
    setCategories((prev) => ({
      ...prev,
      [name]: {
        ...prev[name],
        category_color: color,
      },
    }));

    // Update all nodes in this category
    setNodes((prevNodes) =>
      prevNodes.map((node) =>
        node.data.category === name
          ? { ...node, data: { ...node.data, category_color: color } }
          : node
      )
    );
  }, []);

  // Delete a category (and all its nodes)
  const deleteCategory = useCallback((name: string) => {
    setCategories((prev) => {
      const newCategories = { ...prev };
      delete newCategories[name];
      return newCategories;
    });

    setNodes((prevNodes) =>
      prevNodes.filter((node) => node.data.category !== name)
    );
  }, []);

  // Export current state as TreeData
  const exportTreeData = useCallback((): TreeData => {
    return nodesToTreeData(nodes, categories, treeData?.metadata?.disciplines);
  }, [nodes, categories, treeData]);

  return {
    treeData,
    nodes,
    categories,
    isLoading,
    error,
    loadFromCDN,
    loadFromFile,
    loadFromJSON,
    updateNode,
    addNode,
    deleteNode,
    updateNodePosition,
    addCategory,
    updateCategory,
    deleteCategory,
    exportTreeData,
    setNodes,
  };
}
