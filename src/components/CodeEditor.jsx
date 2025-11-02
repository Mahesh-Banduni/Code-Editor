import { useRef, useState, useCallback, useEffect } from 'react';
import MonacoEditor from '@monaco-editor/react';

export default function CodeEditor({
  value,
  onChange,
  language,
  readOnly = false,
  height = '100%',
  options = {},
  className = '',
}) {
  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const [status, setStatus] = useState('idle'); // 'idle', 'editing', 'saving', 'saved'
  const timeoutRef = useRef(null);

  const handleEditorDidMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

    monaco.editor.defineTheme('ai-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [/* same as yours */],
      colors: { /* same as yours */ },
    });

    monaco.editor.setTheme('ai-dark');
  };

  const handleChange = useCallback((newValue) => {
    setStatus('editing');
    
    // Clear any existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    
    // Set a timeout to indicate saving after 1 second of no changes
    timeoutRef.current = setTimeout(() => {
      setStatus('saving');
      // Simulate saving (replace with actual save logic)
      setTimeout(() => {
        setStatus('saved');
        // Reset to idle after 2 seconds
        setTimeout(() => setStatus('idle'), 2000);
      }, 500);
    }, 1000);
    
    // Call the parent onChange if provided
    if (onChange) {
      onChange(newValue);
    }
  }, [onChange]);

  // Clean up timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const editorOptions = {
    automaticLayout: true,
    minimap: { enabled: false },
    fontSize: 14,
    lineNumbers: 'on',
    roundedSelection: true,
    scrollBeyondLastLine: false,
    readOnly,
    ...options,
  };

  const getStatusColor = () => {
    switch (status) {
      case 'editing': return 'bg-yellow-500';
      case 'saving': return 'bg-blue-500';
      case 'saved': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'editing': return 'Editing...';
      case 'saving': return 'Saving...';
      case 'saved': return 'Saved';
      default: return '';
    }
  };

  return (
    <div className={`${className} relative`} style={{ height }}>
      {/* Status indicator bar */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gray-700 z-10">
        <div 
          className={`h-full ${getStatusColor()} transition-all duration-300 ease-in-out`}
          style={{ width: status !== 'idle' ? '100%' : '0%' }}
        />
      </div>
      
      {/* Status text indicator */}
      {status !== 'idle' && (
        <div className="absolute top-2 right-2 z-10">
          <div className="flex items-center space-x-2 px-3 py-1 bg-gray-800 bg-opacity-90 rounded-md text-xs text-white">
            <div className={`w-2 h-2 rounded-full ${getStatusColor()}`} />
            <span>{getStatusText()}</span>
          </div>
        </div>
      )}
      
      <MonacoEditor
        height="100%"
        defaultValue={value}
        language={language}
        theme="ai-dark"
        options={editorOptions}
        onChange={handleChange}
        onMount={handleEditorDidMount}
        loading={
          <div className="flex items-center justify-center h-full bg-gray-800 text-gray-400">
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 border-2 border-gray-600 border-t-blue-500 rounded-full animate-spin"></div>
              <span>Loading editor...</span>
            </div>
          </div>
        }
      />
    </div>
  );
}