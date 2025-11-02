import { useState, useCallback, memo } from 'react';
import { ChevronRight, ChevronDown } from 'lucide-react';

const FileItem = memo(({
  name,
  path,
  level,
  activeFile,
  onSelect,
  onDelete,
  icon = '📄'
}) => {
  return (
    <div
      className={`flex items-center py-1 px-2 rounded cursor-pointer text-sm transition-colors ${
        activeFile === path
          ? 'bg-gray-700 text-white'
          : 'hover:bg-gray-700 text-gray-300'
      }`}
      style={{ paddingLeft: `${(level * 16) + 8}px` }}
      onClick={() => onSelect(path)}
    >
      <span className="mr-2">{icon}</span>
      <span className="truncate">{name}</span>
      <button
        className="ml-auto hover:text-red-400"
        onClick={(e) => {
          e.stopPropagation();
          if (confirm(`Delete file "${name}"?`)) {
            onDelete(path);
          }
        }}
        title="Delete File"
      >
        🗑️
      </button>
    </div>
  );
});

const Directory = memo(({
  name,
  path,
  level,
  children,
  expanded,
  onToggle,
  onCreate,
  onDeleteFolder,
  activeFile,
  onSelect,
  onDelete
}) => {
  return (
    <div key={path}>
      <div
        className="flex items-center py-1 px-2 hover:bg-gray-700 rounded cursor-pointer text-sm"
        style={{ paddingLeft: `${(level * 16) + 8}px` }}
        onClick={() => onToggle(path)}
      >
        <span className="mr-2 text-gray-400">
          {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        </span>
        <span className="text-gray-300 flex-1 truncate">{name}</span>
        <button
          className="ml-1 hover:text-green-400"
          onClick={(e) => {
            e.stopPropagation();
            const name = prompt('Enter file name:');
            if (!name) return;
            onCreate(`${path}/${name}`, false);
          }}
          title="Add File"
        >
          📄
        </button>
        <button
          className="ml-1 hover:text-green-400"
          onClick={(e) => {
            e.stopPropagation();
            const name = prompt('Enter folder name:');
            if (!name) return;
            onCreate(`${path}/${name}`, true);
          }}
          title="Add Folder"
        >
          📁
        </button>
        <button
          className="ml-1 hover:text-red-400"
          onClick={(e) => {
            e.stopPropagation();
            if (confirm(`Delete folder "${name}" and its contents?`)) {
              onDeleteFolder(path);
            }
          }}
          title="Delete Folder"
        >
          🗑️
        </button>
      </div>
      {expanded && (
        <div>{children}</div>
      )}
    </div>
  );
});

const getFileIcon = (filename) => {
  const ext = filename.split('.').pop().toLowerCase();
  switch (ext) {
    case 'js': return '📄';
    case 'jsx': return '⚛️';
    case 'ts': return '🔷';
    case 'tsx': return '🔷';
    case 'py': return '🐍';
    case 'css': return '🎨';
    case 'html': return '🌐';
    case 'json': return '📋';
    case 'md': return '📝';
    default: return '📄';
  }
};

const FileTree = ({
  files = {},
  activeFile,
  onSelect,
  onDelete,
  onCreate,
  onDeleteFolder,
}) => {
  const [expanded, setExpanded] = useState({});

  const toggleExpand = useCallback((path) => {
    setExpanded(prev => ({ ...prev, [path]: !prev[path] }));
  }, []);

  const renderTree = useCallback((filesObj, path = '', level = 0) => {
    if (!filesObj || typeof filesObj !== 'object') return null;

    const entries = Object.entries(filesObj);
    const directories = [];
    const fileItems = [];

    entries.forEach(([key, value]) => {
      const fullPath = path ? `${path}/${key}` : key;

      if (value && typeof value === 'object') {
        directories.push(
          <Directory
            key={fullPath}
            name={key}
            path={fullPath}
            level={level}
            expanded={expanded[fullPath]}
            onToggle={toggleExpand}
            onCreate={onCreate}
            onDeleteFolder={onDeleteFolder}
            activeFile={activeFile}
            onSelect={onSelect}
            onDelete={onDelete}
          >
            {renderTree(value, fullPath, level + 1)}
          </Directory>
        );
      } else {
        fileItems.push(
          <FileItem
            key={fullPath}
            name={key}
            path={fullPath}
            level={level}
            activeFile={activeFile}
            onSelect={onSelect}
            onDelete={onDelete}
            icon={getFileIcon(key)}
          />
        );
      }
    });

    return [...directories, ...fileItems];
  }, [expanded, activeFile, toggleExpand, onCreate, onDeleteFolder, onSelect, onDelete]);

  return (
    <div className="flex-1 overflow-auto p-2">
      <div className="mb-2">
        <div className="flex items-center py-1 px-2 text-xs font-medium text-gray-400 uppercase tracking-wider">
          <span className="mr-2">📁</span>
          <span>Project</span>
          <button
            className="ml-auto hover:text-green-400"
            onClick={() => {
              const name = prompt('Enter file name:');
              if (!name) return;
              onCreate(name, false);
            }}
            title="Add File"
          >
            📄
          </button>
          <button
            className="ml-1 hover:text-green-400"
            onClick={() => {
              const name = prompt('Enter folder name:');
              if (!name) return;
              onCreate(name, true);
            }}
            title="Add Folder"
          >
            📁
          </button>
        </div>
      </div>
      {Object.keys(files).length === 0 ? (
        <div className="p-4 text-center text-gray-500">No files yet. Create a file or folder.</div>
      ) : (
        renderTree(files)
      )}
    </div>
  );
};

export default FileTree;