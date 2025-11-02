import { useState, useEffect } from 'react';

export default function Chat({ onGenerate, isGenerating }) {
  const [message, setMessage] = useState('');
  const [history, setHistory] = useState([
    { role: 'ai', content: 'Hello! I can help you generate code. What would you like to build?' }
  ]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    
    const newHistory = [...history, { role: 'user', content: message }];
    setHistory(newHistory);
    
    try {
      await onGenerate(message);
      setHistory([...newHistory, { role: 'ai', content: 'Generation complete! Check your files.' }]);
    } catch (error) {
      setHistory([...newHistory, { role: 'ai', content: 'Error: ' + error.message }]);
    }
    
    setMessage('');
  };

  return (
    <div className="flex flex-col h-full bg-gray-850">
      {/* Chat History */}
      <div className="flex-1 overflow-auto p-3 space-y-3">
        {history.map((msg, i) => (
          <div 
            key={i} 
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`max-w-[85%] p-3 rounded-lg text-sm ${
              msg.role === 'user' 
                ? 'bg-blue-600 text-white' 
                : 'bg-gray-700 text-gray-200'
            }`}>
              <div className="flex items-center space-x-2 mb-1">
                <span className="text-xs font-medium opacity-70">
                  {msg.role === 'user' ? 'You' : 'AI Assistant'}
                </span>
              </div>
              <div>{msg.content}</div>
            </div>
          </div>
        ))}
        {isGenerating && (
          <div className="flex justify-start">
            <div className="bg-gray-700 text-gray-200 p-3 rounded-lg text-sm">
              <div className="flex items-center space-x-2">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" style={{animationDelay: '0.1s'}}></div>
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" style={{animationDelay: '0.2s'}}></div>
                </div>
                <span>Generating...</span>
              </div>
            </div>
          </div>
        )}
      </div>
      
      {/* Input Area */}
      <div className="border-t border-gray-700 p-3">
        <form onSubmit={handleSubmit} className="space-y-2">
          <div className="flex space-x-2">
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Ask me to generate code..."
              disabled={isGenerating}
              className="flex-1 px-3 py-2 bg-gray-700 text-white text-sm border border-gray-600 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
            />
            
            <button 
              type="submit" 
              disabled={isGenerating || !message.trim()}
              className="px-4 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isGenerating ? '⏳' : '🚀'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}