/**
 * Local file system API server for maic-tree-builder
 * Provides cross-browser file system access for the React app
 */

import express from 'express';
import cors from 'cors';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';

const app = express();
const PORT = 3001;
const CONFIG_FILE = path.join(os.homedir(), '.maic-tree-builder.json');
const TREE_JSON_PATH = 'data/learning-tree/tree.json';

app.use(cors());
app.use(express.json());

/**
 * Load config from user's home directory
 */
async function loadConfig() {
  try {
    const data = await fs.readFile(CONFIG_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return { repoPath: null };
  }
}

/**
 * Save config to user's home directory
 */
async function saveConfig(config) {
  await fs.writeFile(CONFIG_FILE, JSON.stringify(config, null, 2));
}

/**
 * Validate that a path is a valid maic-content repository
 */
async function validateRepoPath(repoPath) {
  try {
    const treeJsonPath = path.join(repoPath, TREE_JSON_PATH);
    await fs.access(treeJsonPath);
    return { valid: true };
  } catch {
    return { valid: false, error: `Could not find ${TREE_JSON_PATH} in the specified directory` };
  }
}

// GET /api/config - Get current configuration
app.get('/api/config', async (req, res) => {
  try {
    const config = await loadConfig();
    res.json(config);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/config - Set repository path
app.post('/api/config', async (req, res) => {
  try {
    const { repoPath } = req.body;
    
    if (!repoPath) {
      return res.status(400).json({ error: 'repoPath is required' });
    }

    // Normalize and validate the path
    const normalizedPath = path.normalize(repoPath);
    const validation = await validateRepoPath(normalizedPath);
    
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    await saveConfig({ repoPath: normalizedPath });
    res.json({ success: true, repoPath: normalizedPath });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/tree - Read tree.json from configured repo
app.get('/api/tree', async (req, res) => {
  try {
    const config = await loadConfig();
    
    if (!config.repoPath) {
      return res.status(400).json({ error: 'No repository configured' });
    }

    const treeJsonPath = path.join(config.repoPath, TREE_JSON_PATH);
    const data = await fs.readFile(treeJsonPath, 'utf-8');
    res.json(JSON.parse(data));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/tree - Write tree.json to configured repo
app.post('/api/tree', async (req, res) => {
  try {
    const config = await loadConfig();
    
    if (!config.repoPath) {
      return res.status(400).json({ error: 'No repository configured' });
    }

    const treeJsonPath = path.join(config.repoPath, TREE_JSON_PATH);
    const json = JSON.stringify(req.body, null, 2);
    await fs.writeFile(treeJsonPath, json);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/config - Disconnect from repository
app.delete('/api/config', async (req, res) => {
  try {
    await saveConfig({ repoPath: null });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`🌲 MAIC Tree Builder API server running on http://localhost:${PORT}`);
});
