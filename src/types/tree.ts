/**
 * TypeScript type definitions matching maic-content tree.json schema
 */

// Base node data stored in tree.json categories
export interface TreeNodeData {
  id: string;
  filename: string;
  name: string;
  description: string;
  category: string;
  api_image_path: string;
  link: string;
  highlighted_path: string; // "True" or "False" as string
  position: {
    x: number;
    y: number;
  };
  parents: string[];
  children: string[];
  disciplines?: string[];
}

// Category definition
export interface Category {
  category_color: string;
  nodes: TreeNodeData[];
}

// Categories map
export interface Categories {
  [categoryName: string]: Category;
}

// Full tree.json structure
export interface TreeData {
  categories: Categories;
  nodes?: TreeNodeData[]; // Legacy flat nodes array (optional)
  metadata: {
    total_nodes: number;
    total_categories: number;
    generated_at: string;
    disciplines?: Record<string, string>;
  };
}

// React Flow node with custom data
export interface FlowNodeData {
  name: string;
  description: string;
  category: string;
  category_color: string;
  api_image_path: string;
  link: string;
  highlighted_path: string;
  filename: string;
  parents: string[];
  children: string[];
  disciplines?: string[];
}

// Article metadata schema (metadata.json)
export interface ArticleMetadata {
  title: string;
  date: string;
  authors: string;
  summary: string;
  image: string;
  type: string; // "md" for markdown
  difficulty: string; // "easy" | "intermediate" | "advanced"
  categories: string[] | string;
}

// Generated article folder structure
export interface ArticleOutput {
  folderName: string;
  markdownFilename: string;
  markdownContent: string;
  metadata: ArticleMetadata;
}

// CDN Manifest structure
export interface Manifest {
  generated_at: string;
  files: string[];
}

// Export configuration
export interface ExportConfig {
  treeJsonPath: string;
  articlesBasePath: string;
  imagesBasePath: string;
}

// Color scheme for categories
export interface ColorScheme {
  baseColor: string;
  gradientTop: string;
  gradientBottom: string;
  textColor: string;
}

// Editor state
export interface EditorState {
  selectedNodeId: string | null;
  isDirty: boolean;
  lastSaved: Date | null;
}

// Node form data for editing
export interface NodeFormData {
  id: string;
  name: string;
  description: string;
  category: string;
  link: string;
  api_image_path: string;
  highlighted_path: boolean;
  parents: string[];
  children: string[];
  disciplines: string[];
}
