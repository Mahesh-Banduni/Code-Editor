'use client';
import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import dynamic from 'next/dynamic';

const FileTree = dynamic(() => import('@/components/FileTree'), {
  loading: () => <div className="flex items-center justify-center h-full">Loading file tree...</div>
});
const Chat = dynamic(() => import('@/components/Chat'));
const CodeEditor = dynamic(() => import('@/components/CodeEditor'), { ssr: false });
const Preview = dynamic(() => import('@/components/Preview'), { ssr: false });

const FILE_TYPES = {
  js: { language: 'javascript', icon: '📄' },
  jsx: { language: 'javascript', icon: '⚛️' },
  ts: { language: 'typescript', icon: '🔷' },
  tsx: { language: 'typescript', icon: '🔷' },
  py: { language: 'python', icon: '🐍' },
  css: { language: 'css', icon: '🎨' },
  html: { language: 'html', icon: '🌐' },
  json: { language: 'json', icon: '📋' },
};

// Move flattenFiles outside the component so it can be reused
function flattenFiles(nestedFiles, path = '') {
  if (!nestedFiles || typeof nestedFiles !== 'object') return {};
  let result = {};
  for (const [key, value] of Object.entries(nestedFiles)) {
    const currentPath = path ? `${path}/${key}` : key;
    if (typeof value === 'object' && value !== null) {
      result = { ...result, ...flattenFiles(value, currentPath) };
    } else {
      result[currentPath] = value;
    }
  }
  return result;
}

export default function Dashboard() {
  // State management
  const [files, setFiles] = useState({});
  const [activeFile, setActiveFile] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [chatCollapsed, setChatCollapsed] = useState(false);
  const [previewCollapsed, setPreviewCollapsed] = useState(true);
  const [error, setError] = useState(null);
  const saveTimers = useRef({});

  // Memoized flattened files
  const flatFiles = useMemo(() => {
    return flattenFiles(files);
  }, [files]);

  // Load files from API
  const loadFiles = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await fetch('/api/files');
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
      setFiles(data.files || {});
      
      // Set active file if current one doesn't exist in new files
      const flattened = flattenFiles(data.files);
      setActiveFile(prev => prev && flattened[prev] ? prev : Object.keys(flattened)[0] || '');
    } catch (err) {
      console.error('Load error:', err);
      setError(err.message || 'Failed to load files');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  // File operations
  const saveFile = useCallback(async (filePath, content) => {
    try {
      setError(null);
      const isFolder = typeof content === 'object';
      const response = await fetch('/api/files', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filePath, content }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || 'Save failed');
      await loadFiles();
      return true;
    } catch (err) {
      console.error('Save error:', err);
      setError(err.message || 'Failed to save file');
      return false;
    }
  }, [loadFiles]);

  const deleteEntry = useCallback(async (filePath, isFolder) => {
    try {
      setError(null);
      const response = await fetch('/api/files', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filePath, isFolder }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || 'Delete failed');
      
      // Update active file if needed
      if (!isFolder && activeFile === filePath) {
        const remaining = Object.keys(flatFiles).filter(f => f !== filePath);
        setActiveFile(remaining[0] || '');
      }
      
      await loadFiles();
      return true;
    } catch (err) {
      console.error('Delete error:', err);
      setError(err.message || 'Failed to delete file/folder');
      return false;
    }
  }, [activeFile, flatFiles, loadFiles]);

  const updateFile = useCallback((filePath, content) => {
    setFiles(prev => {
      const newFiles = { ...prev };
      const parts = filePath.split('/');
      let current = newFiles;
      
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        if (i === parts.length - 1) {
          current[part] = content;
        } else {
          current[part] = current[part] || {};
          current = current[part];
        }
      }
      return newFiles;
    });

    // Debounce save
    clearTimeout(saveTimers.current[filePath]);
    saveTimers.current[filePath] = setTimeout(() => {
      saveFile(filePath, content);
    }, 1000);
  }, [saveFile]);

  // File info helpers
  const getFileInfo = useCallback((filename) => {
    const ext = filename?.split('.').pop()?.toLowerCase();
    return FILE_TYPES[ext] || { language: ext?.toUpperCase() || 'text', icon: '📄' };
  }, []);

  const fileInfo = useMemo(() => getFileInfo(activeFile), [activeFile, getFileInfo]);

  // Preview data calculation
  const previewData = useMemo(() => {
    if (!activeFile || !flatFiles[activeFile]) {
      return { htmlContent: '', styles: [], scripts: [] };
    }

    const fileExt = activeFile.split('.').pop()?.toLowerCase();
    if (fileExt !== 'html') return { htmlContent: '', styles: [], scripts: [] };

    const htmlContent = flatFiles[activeFile];
    const activeDir = activeFile.includes('/') 
      ? activeFile.substring(0, activeFile.lastIndexOf('/'))
      : '';

    // Find related assets
    const styles = Object.entries(flatFiles)
      .filter(([path]) => path.endsWith('.css') && path.startsWith(activeDir))
      .map(([_, content]) => content)
      .filter(Boolean);

    const scripts = Object.entries(flatFiles)
      .filter(([path]) => ['js', 'jsx', 'ts', 'tsx'].some(ext => path.endsWith(`.${ext}`)))
      .map(([_, content]) => content)
      .filter(Boolean);

    return { htmlContent, styles, scripts };
  }, [activeFile, flatFiles]);

  // UI rendering
  const showEditor = activeFile && (previewCollapsed || previewData.htmlContent === '');
  const showPreview = !previewCollapsed && previewData.htmlContent !== '';

  return (
    <div className="flex flex-col h-screen bg-gray-950 text-white">
      {/* Title Bar */}
      <div className="h-8 bg-gray-950 flex items-center justify-between px-4 text-sm border-b border-gray-700">
        <span className="text-gray-400">AI Code Generator</span>
        <span className="text-gray-400 text-xs truncate max-w-xs">{activeFile || 'No file selected'}</span>
      </div>

      {/* Main Layout */}
      <div className="flex flex-1 min-h-0">
        {/* Activity Bar */}
        <div className="w-12 bg-gray-950 flex flex-col items-center py-2 space-y-3 border-r border-gray-800">
          <button 
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)} 
            className={`w-8 h-8 flex items-center justify-center rounded hover:bg-gray-700 ${!sidebarCollapsed ? 'bg-gray-700' : ''}`}
          >
            📁
          </button>
          <button 
            onClick={() => setChatCollapsed(!chatCollapsed)} 
            className={`w-8 h-8 flex items-center justify-center rounded hover:bg-gray-700 ${!chatCollapsed ? 'bg-gray-700' : ''}`}
          >
            🤖
          </button>
          <button 
            onClick={() => setPreviewCollapsed(!previewCollapsed)} 
            className={`w-8 h-8 flex items-center justify-center rounded hover:bg-gray-700 ${!previewCollapsed ? 'bg-gray-700' : ''}`}
            disabled={!activeFile || fileInfo.language !== 'html'}
          >
            👁️
          </button>
        </div>

        {/* Sidebar */}
        {!sidebarCollapsed && (
          <div className="w-64 bg-gray-950 border-r border-gray-800 flex flex-col">
            <div className="h-8 bg-gray-950 flex items-center justify-between px-3 text-xs font-medium border-b border-gray-700">
              <span>EXPLORER</span>
              <button onClick={() => createNewFile(false)} className="hover:bg-gray-700 px-1 rounded">➕</button>
            </div>
            <FileTree
              files={files}
              activeFile={activeFile}
              onSelect={setActiveFile}
              onDelete={(path) => deleteEntry(path, false)}
              onDeleteFolder={(path) => deleteEntry(path, true)}
              onCreate={(path, isFolder) => saveFile(path, isFolder ? {} : '')}
            />
          </div>
        )}

        {/* Editor & Preview Area */}
        <div className="flex-1 flex flex-col min-w-0 relative">
          {showEditor ? (
            <>
              <div className="h-8 bg-gray-950 flex items-center border-b border-gray-700 px-2 text-sm space-x-2">
                <div className="flex items-center bg-gray-700 rounded px-2 py-0.5 space-x-1">
                  <span>{fileInfo.icon}</span>
                  <span className="max-w-xs truncate">{activeFile.split('/').pop()}</span>
                  <button
                    onClick={() => setActiveFile('')}
                    className="ml-1 hover:text-red-400"
                    title="Close"
                  >
                    ×
                  </button>
                </div>
                {fileInfo.language === 'html' && (
                  <button
                    onClick={() => setPreviewCollapsed(false)}
                    className="text-xs px-2 py-0.5 bg-blue-600 hover:bg-blue-700 rounded"
                  >
                    Preview
                  </button>
                )}
              </div>
              <CodeEditor
                key={activeFile} // Important for remounting when file changes
                value={flatFiles[activeFile] || ''}
                onChange={(content) => updateFile(activeFile, content)}
                language={fileInfo.language}
              />
            </>
          ) : showPreview ? (
            <Preview
              code={previewData.htmlContent}
              assets={{
                styles: previewData.styles,
                scripts: previewData.scripts,
              }}
            />
          ) : (
            <div className="flex items-center justify-center h-full bg-gray-950 text-gray-400">
              <div className="text-center">
                <div className="text-4xl mb-4">📁</div>
                <div className="text-lg mb-2">
                  {isLoading ? 'Loading...' : 'Welcome to AI Code Generator'}
                </div>
                <div className="text-sm">
                  {isLoading ? 'Please wait...' : 'Select a file to edit or create a new one'}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Chat Panel */}
        {!chatCollapsed && (
          <div className="w-80 bg-gray-850 border-l border-gray-700 flex flex-col">
            <div className="h-8 bg-gray-950 flex justify-between px-3 text-xs font-medium border-b border-gray-700">
              <span>AI ASSISTANT</span>
              <button onClick={() => setChatCollapsed(true)} className="hover:bg-gray-700 px-1 rounded">×</button>
            </div>
            <Chat 
              onGenerate={async (prompt) => {
                setIsGenerating(true);
                try {
                  const response = await fetch('/api/generate', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ prompt }),
                  });
                  const data = await response.json();
                  if (!response.ok) throw new Error(data.error || 'Generation failed');
                  setFiles(prev => ({ ...prev, ...data.data }));
                  return data.data;
                } catch (err) {
                  setError(err.message || 'Generation failed');
                  throw err;
                } finally {
                  setIsGenerating(false);
                }
              }} 
              isGenerating={isGenerating} 
            />
          </div>
        )}
      </div>

      {/* Status Bar */}
      <div className="h-6 bg-blue-600 flex justify-between px-4 text-xs">
        <span>{error ? `⚠️ ${error}` : activeFile ? `🔴 ${fileInfo.language.toUpperCase()}` : 'No file selected'}</span>
        <span>Ln 1, Col 1</span>
      </div>
    </div>
  );
}