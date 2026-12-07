import React, { useState } from 'react';
import Editor from '@monaco-editor/react';
import { Play, CheckCircle } from 'lucide-react';

export default function CodeEditor({ initialCode, language, onRun, onSubmit }) {
  const [code, setCode] = useState(initialCode || '// Write your code here');
  const [output, setOutput] = useState('');
  const [isRunning, setIsRunning] = useState(false);

  const handleEditorChange = (value) => {
    setCode(value);
  };

  const handleRun = async () => {
    setIsRunning(true);
    try {
      // Simulate code execution delay
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // In a real sandbox, this would call a backend execution API.
      // For this demo, we mock output based on standard console outputs.
      let mockedOutput = "Executing...\n";
      if (code.includes('console.log') || code.includes('print')) {
        mockedOutput += "Hello World!\n";
      } else {
        mockedOutput += "Code executed successfully. No output.\n";
      }
      
      setOutput(mockedOutput);
      if (onRun) onRun(code, mockedOutput);
    } catch (e) {
      setOutput("Error: " + e.message);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-gray-900 rounded-lg overflow-hidden border border-gray-700">
      <div className="flex justify-between items-center px-4 py-2 bg-gray-800 border-b border-gray-700">
        <div className="text-gray-300 font-mono text-sm">{language.toUpperCase()}</div>
        <div className="flex gap-2">
          <button 
            onClick={handleRun}
            disabled={isRunning}
            className="flex items-center gap-1 px-3 py-1 bg-gray-700 hover:bg-gray-600 text-white rounded text-sm transition-colors"
          >
            <Play size={14} />
            {isRunning ? 'Running...' : 'Run'}
          </button>
          <button 
            onClick={() => onSubmit(code)}
            className="flex items-center gap-1 px-3 py-1 bg-green-600 hover:bg-green-500 text-white rounded text-sm transition-colors"
          >
            <CheckCircle size={14} />
            Submit
          </button>
        </div>
      </div>
      
      <div className="flex-1 flex flex-col lg:flex-row">
        <div className="flex-1 lg:w-2/3 border-b lg:border-b-0 lg:border-r border-gray-700">
          <Editor
            height="100%"
            defaultLanguage={language}
            language={language}
            value={code}
            onChange={handleEditorChange}
            theme="vs-dark"
            options={{
              minimap: { enabled: false },
              fontSize: 14,
              padding: { top: 16 },
            }}
          />
        </div>
        
        <div className="lg:w-1/3 bg-gray-900 p-4 flex flex-col h-48 lg:h-auto">
          <h3 className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-2">Output Console</h3>
          <div className="flex-1 bg-black rounded p-3 font-mono text-sm text-green-400 overflow-y-auto">
            {output ? (
              <pre className="whitespace-pre-wrap">{output}</pre>
            ) : (
              <span className="text-gray-600 italic">Run your code to see output...</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
