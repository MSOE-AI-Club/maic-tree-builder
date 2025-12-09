/**
 * Export utilities for saving tree data and articles
 */

import type { TreeData, ArticleOutput } from "../types";

/**
 * Download JSON data as a file
 */
export function downloadJSON(data: object, filename: string): void {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Download tree.json
 */
export function exportTreeJSON(treeData: TreeData): void {
  downloadJSON(treeData, "tree.json");
}

/**
 * Download article files as a zip (requires JSZip - fallback to individual downloads)
 */
export async function exportArticle(article: ArticleOutput): Promise<void> {
  // Download markdown file
  const mdBlob = new Blob([article.markdownContent], { type: "text/markdown" });
  const mdUrl = URL.createObjectURL(mdBlob);
  const mdLink = document.createElement("a");
  mdLink.href = mdUrl;
  mdLink.download = article.markdownFilename;
  document.body.appendChild(mdLink);
  mdLink.click();
  document.body.removeChild(mdLink);
  URL.revokeObjectURL(mdUrl);

  // Download metadata.json
  setTimeout(() => {
    downloadJSON(article.metadata, "metadata.json");
  }, 100);
}

/**
 * Save to local filesystem using File System Access API
 * Returns true if successful, false if API not supported or user cancelled
 */
export async function saveToLocalFilesystem(
  treeData: TreeData,
  suggestedName: string = "tree.json"
): Promise<boolean> {
  // Check if File System Access API is available
  if (!("showSaveFilePicker" in window)) {
    console.warn("File System Access API not supported");
    return false;
  }

  try {
    const handle = await (
      window as Window & {
        showSaveFilePicker: (options: {
          suggestedName: string;
          types: { description: string; accept: Record<string, string[]> }[];
        }) => Promise<FileSystemFileHandle>;
      }
    ).showSaveFilePicker({
      suggestedName,
      types: [
        {
          description: "JSON Files",
          accept: { "application/json": [".json"] },
        },
      ],
    });

    const writable = await handle.createWritable();
    const json = JSON.stringify(treeData, null, 2);
    await writable.write(json);
    await writable.close();

    return true;
  } catch (err) {
    if ((err as Error).name === "AbortError") {
      // User cancelled
      return false;
    }
    console.error("Error saving file:", err);
    return false;
  }
}

/**
 * Copy tree.json to clipboard
 */
export async function copyToClipboard(treeData: TreeData): Promise<boolean> {
  try {
    const json = JSON.stringify(treeData, null, 2);
    await navigator.clipboard.writeText(json);
    return true;
  } catch (err) {
    console.error("Failed to copy to clipboard:", err);
    return false;
  }
}

/**
 * Generate Git commands for committing changes
 */
export function generateGitCommands(article?: ArticleOutput): string[] {
  const commands: string[] = [];

  commands.push("# Navigate to maic-content repository");
  commands.push("cd path/to/maic-content");
  commands.push("");
  commands.push("# Pull latest changes");
  commands.push("git pull origin main");
  commands.push("");

  if (article) {
    commands.push(`# Create article folder`);
    commands.push(`mkdir -p articles/[category]/${article.folderName}`);
    commands.push("");
    commands.push("# Copy generated files");
    commands.push(`# - ${article.markdownFilename}`);
    commands.push(`# - metadata.json`);
    commands.push("");
  }

  commands.push("# Stage changes");
  commands.push("git add .");
  commands.push("");
  commands.push("# Commit");
  commands.push('git commit -m "Update learning tree data"');
  commands.push("");
  commands.push("# Push to remote");
  commands.push("git push origin main");

  return commands;
}

/**
 * Validate tree data before export
 */
export function validateTreeData(treeData: TreeData): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  const nodeIds = new Set<string>();

  // Check for duplicate IDs
  for (const [categoryName, category] of Object.entries(treeData.categories)) {
    for (const node of category.nodes) {
      if (nodeIds.has(node.id)) {
        errors.push(
          `Duplicate node ID: ${node.id} in category ${categoryName}`
        );
      }
      nodeIds.add(node.id);
    }
  }

  // Validate parent/child references
  for (const [, category] of Object.entries(treeData.categories)) {
    for (const node of category.nodes) {
      for (const parentId of node.parents || []) {
        if (!nodeIds.has(parentId)) {
          errors.push(
            `Node ${node.id} references non-existent parent: ${parentId}`
          );
        }
      }
      for (const childId of node.children || []) {
        if (!nodeIds.has(childId)) {
          errors.push(
            `Node ${node.id} references non-existent child: ${childId}`
          );
        }
      }
    }
  }

  // Check for required fields
  for (const [, category] of Object.entries(treeData.categories)) {
    for (const node of category.nodes) {
      if (!node.name) {
        errors.push(`Node ${node.id} in ${node.category} is missing name`);
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
