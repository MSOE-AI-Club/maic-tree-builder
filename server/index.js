/**
 * Local file system API server for maic-tree-builder
 * Provides cross-browser file system access for the React app
 */

import express from 'express';
import cors from 'cors';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import { execFile } from 'child_process';
import { promisify } from 'util';

const execFilePromise = promisify(execFile);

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

// POST /api/sync - Run git pull, add, commit, and push in the configured repoPath
app.post('/api/sync', async (req, res) => {
  try {
    const config = await loadConfig();
    
    if (!config.repoPath) {
      return res.status(400).json({ error: 'No repository configured' });
    }

    const repoPath = config.repoPath;
    const { commitMessage } = req.body;
    const msg = commitMessage || "Update learning tree via MAIC Tree Builder";

    const runGit = async (args) => {
      console.log(`Running: git ${args.join(' ')} in ${repoPath}`);
      const { stdout, stderr } = await execFilePromise('git', args, { cwd: repoPath });
      return { stdout: stdout.trim(), stderr: stderr.trim() };
    };

    const steps = [];

    // Step 1: Verify it is a git repository
    try {
      await runGit(['rev-parse', '--is-inside-work-tree']);
      steps.push({ step: 'init', status: 'success', message: 'Validated Git repository' });
    } catch (err) {
      return res.status(400).json({
        error: `The configured path is not a valid Git repository: ${err.message}`,
        steps: [{ step: 'init', status: 'error', message: 'Not a Git repository' }]
      });
    }

    // Step 2: Git pull --rebase
    try {
      steps.push({ step: 'pull', status: 'pending', message: 'Pulling latest changes from GitHub...' });
      const { stdout } = await runGit(['pull', '--rebase', '--autostash']);
      steps[steps.length - 1] = { step: 'pull', status: 'success', message: stdout || 'Already up to date' };
    } catch (err) {
      const errMsg = err.stderr || err.message;
      steps[steps.length - 1] = { step: 'pull', status: 'error', message: errMsg };
      return res.status(500).json({
        error: `Git pull failed: ${errMsg}`,
        steps
      });
    }

    // Step 3: Git add
    try {
      steps.push({ step: 'add', status: 'pending', message: 'Staging tree.json...' });
      await runGit(['add', TREE_JSON_PATH]);
      steps[steps.length - 1] = { step: 'add', status: 'success', message: 'Staged tree.json' };
    } catch (err) {
      const errMsg = err.stderr || err.message;
      steps[steps.length - 1] = { step: 'add', status: 'error', message: errMsg };
      return res.status(500).json({
        error: `Git add failed: ${errMsg}`,
        steps
      });
    }

    // Step 4: Git commit
    let committed = false;
    try {
      steps.push({ step: 'commit', status: 'pending', message: 'Committing changes...' });
      
      // Check if there are changes to commit
      const { stdout } = await runGit(['diff', '--cached', '--name-only']);
      if (stdout.includes(TREE_JSON_PATH)) {
        const { stdout: commitOut } = await runGit(['commit', '-m', msg]);
        steps[steps.length - 1] = { step: 'commit', status: 'success', message: commitOut || 'Committed changes' };
        committed = true;
      } else {
        steps[steps.length - 1] = { step: 'commit', status: 'success', message: 'No changes to commit (tree.json matches remote)' };
      }
    } catch (err) {
      const errMsg = err.stderr || err.message;
      steps[steps.length - 1] = { step: 'commit', status: 'error', message: errMsg };
      return res.status(500).json({
        error: `Git commit failed: ${errMsg}`,
        steps
      });
    }

    // Step 5: Git push
    if (committed) {
      try {
        steps.push({ step: 'push', status: 'pending', message: 'Pushing changes to GitHub...' });
        const { stdout } = await runGit(['push']);
        steps[steps.length - 1] = { step: 'push', status: 'success', message: stdout || 'Pushed successfully!' };
      } catch (err) {
        const errMsg = err.stderr || err.message;
        steps[steps.length - 1] = { step: 'push', status: 'error', message: errMsg };
        return res.status(500).json({
          error: `Git push failed: ${errMsg}\n\nPlease check your internet connection and verify that you have write permissions to this repository.`,
          steps
        });
      }
    } else {
      steps.push({ step: 'push', status: 'success', message: 'Skip push (no changes to commit)' });
    }

    res.json({ success: true, steps });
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
