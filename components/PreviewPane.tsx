

import React, { useState, useCallback } from 'react';
import { FileItem, FileType } from '../types';
import { FileTextIcon, ImageIcon, PdfIcon, UnknownFileIcon, XMarkIcon, SparklesIcon, SpinnerIcon } from './Icons';
import * as geminiService from '../services/geminiService';

interface PreviewPaneProps {
  file: FileItem | null;
  onClose: () => void;
}

const formatBytes = (bytes?: number, decimals = 2) => {
  if (!bytes || bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

const PreviewPane: React.FC<PreviewPaneProps> = ({ file, onClose }) => {
  const [geminiResult, setGeminiResult] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const handleGeminiAction = useCallback(async () => {
    if (!file) return;

    setIsLoading(true);
    setError('');
    setGeminiResult('');

    try {
      let result = '';
      if (file.type === FileType.TEXT && file.content) {
        result = await geminiService.summarizeText(file.content);
      } else if (file.type === FileType.IMAGE && file.base64 && file.mimeType) {
        result = await geminiService.describeImage(file.base64, file.mimeType);
      }
      setGeminiResult(result);
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  }, [file]);

  if (!file) return null;

  const renderPreview = () => {
    switch (file.type) {
      case FileType.IMAGE:
        return file.base64 && file.mimeType ? 
          <img src={`data:${file.mimeType};base64,${file.base64}`} alt={file.name} className="max-w-full max-h-full object-contain rounded-lg" /> : 
          <ImageIcon className="w-32 h-32 text-gray-300" />;
      case FileType.TEXT:
        return <div className="bg-gray-800 text-white p-4 rounded-lg text-sm max-h-full w-full overflow-y-auto"><pre className="whitespace-pre-wrap">{file.content || 'No content'}</pre></div>;
      case FileType.PDF:
        return <PdfIcon className="w-32 h-32 text-red-400" />;
      default:
        return <UnknownFileIcon className="w-32 h-32 text-gray-300" />;
    }
  };

  const geminiActionText = file.type === FileType.TEXT ? 'Summarize with Gemini' : 'Describe with Gemini';
  const canUseGemini = (file.type === FileType.TEXT && !!file.content) || (file.type === FileType.IMAGE && !!file.base64);

  return (
    <aside className="w-96 bg-white border-l border-gray-200 p-6 flex flex-col shadow-lg">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold text-gray-800">Details</h2>
        <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-200">
          <XMarkIcon className="w-6 h-6 text-gray-600" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="flex items-center justify-center bg-gray-100 rounded-lg p-4 h-48 mb-4">
          {renderPreview()}
        </div>

        <h3 className="font-semibold text-gray-800 truncate mb-4">{file.name}</h3>

        <div className="text-sm text-gray-600 space-y-2 mb-6">
          <div className="flex justify-between"><span>Type:</span> <span className="font-medium text-gray-800">{file.type}</span></div>
          <div className="flex justify-between"><span>Size:</span> <span className="font-medium text-gray-800">{formatBytes(file.size)}</span></div>
          <div className="flex justify-between"><span>Modified:</span> <span className="font-medium text-gray-800">{file.lastModified.toLocaleDateString()}</span></div>
        </div>
        
        {canUseGemini && (
          <div className="border-t pt-4">
            <button
              onClick={handleGeminiAction}
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-purple-500 to-blue-500 text-white font-semibold py-2 px-4 rounded-lg shadow-md hover:shadow-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? <SpinnerIcon className="w-5 h-5"/> : <SparklesIcon className="w-5 h-5" />}
              {isLoading ? 'Generating...' : geminiActionText}
            </button>
            {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
            {geminiResult && (
              <div className="mt-4 p-4 bg-gray-50 rounded-lg border">
                <h4 className="font-semibold text-gray-800 mb-2">Gemini Result:</h4>
                <div className="text-sm text-gray-700 prose max-w-none" dangerouslySetInnerHTML={{ __html: geminiResult.replace(/\n/g, '<br />') }} />
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};

export default PreviewPane;