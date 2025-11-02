// app/api/files/route.js
import fs from 'fs/promises';
import path from 'path';

const SUPPORTED_EXTENSIONS = {
  '.js': 'javascript',
  '.jsx': 'javascript',
  '.ts': 'typescript',
  '.tsx': 'typescript',
  '.py': 'python',
  '.css': 'css',
  '.html': 'html',
  '.json': 'json',
  '.md': 'markdown',
};

// Helper to validate file paths (for files only)
function validateFilePath(filePath, isFolder = false) {
  if (typeof filePath !== 'string' || !filePath.trim()) {
    throw new Error('File path is required');
  }

  // Prevent directory traversal
  if (filePath.includes('../') || filePath.includes('..\\')) {
    throw new Error('Directory traversal not allowed');
  }

  const ext = path.extname(filePath).toLowerCase();

  if (!isFolder) {
    if (!ext) {
      throw new Error('File extension is required');
    }
    if (!SUPPORTED_EXTENSIONS[ext]) {
      throw new Error(`Unsupported file extension: ${ext}`);
    }
  }

  return filePath;
}

async function readDirectoryRecursive(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const result = {};

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      result[entry.name] = await readDirectoryRecursive(fullPath);
    } else {
      try {
        validateFilePath(entry.name);
        const content = await fs.readFile(fullPath, 'utf-8');
        result[entry.name] = content;
      } catch (err) {
        console.warn(`Skipping invalid file: ${entry.name} - ${err.message}`);
      }
    }
  }

  return result;
}

// GET: read all files
export async function GET() {
  try {
    const filesDir = path.join(process.cwd(), 'files');

    try {
      const files = await readDirectoryRecursive(filesDir);
      return Response.json({ success: true, files });
    } catch (err) {
      if (err.code === 'ENOENT') {
        return Response.json({ success: true, files: {} });
      }
      throw err;
    }
  } catch (error) {
    console.error('Error reading files:', error);
    return Response.json(
      { success: false, error: 'Failed to read files' },
      { status: 500 }
    );
  }
}

// POST: create file or folder
export async function POST(request) {
  try {
    const { filePath: rawFilePath, content } = await request.json();

    const isFolder = typeof content === 'object';
    const filePath = validateFilePath(rawFilePath, isFolder);
    const fullPath = path.join(process.cwd(), 'files', filePath);

    if (isFolder) {
      await fs.mkdir(fullPath, { recursive: true });
    } else {
      await fs.mkdir(path.dirname(fullPath), { recursive: true });
      await fs.writeFile(fullPath, content ?? '', 'utf-8');
    }

    return Response.json({ success: true, filePath });
  } catch (error) {
    console.error('Error creating file or folder:', error);
    return Response.json(
      { success: false, error: error.message },
      { status: 400 }
    );
  }
}

// DELETE: delete file or folder
export async function DELETE(request) {
  try {
    const { filePath: rawFilePath, isFolder = false } = await request.json();

    const filePath = validateFilePath(rawFilePath, isFolder);
    const fullPath = path.join(process.cwd(), 'files', filePath);

    try {
      if (isFolder) {
        await fs.rm(fullPath, { recursive: true, force: true });
      } else {
        await fs.unlink(fullPath);
      }

      // Clean up empty directories (for files only)
      if (!isFolder) {
        let dir = path.dirname(fullPath);
        while (dir !== path.join(process.cwd(), 'files')) {
          const files = await fs.readdir(dir);
          if (files.length === 0) {
            await fs.rmdir(dir);
            dir = path.dirname(dir);
          } else {
            break;
          }
        }
      }

      return Response.json({ success: true });
    } catch (err) {
      if (err.code === 'ENOENT') {
        return Response.json({ success: true, message: 'Already deleted' });
      }
      throw err;
    }
  } catch (error) {
    console.error('Error deleting file/folder:', error);
    return Response.json(
      { success: false, error: error.message },
      { status: 400 }
    );
  }
}
