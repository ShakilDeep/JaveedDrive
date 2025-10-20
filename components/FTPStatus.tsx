import React from 'react';
import { DriveIcon, XMarkIcon, RefreshIcon, CheckCircleIcon, ExclamationTriangleIcon } from './Icons';

interface FTPStatusProps {
  isConnected: boolean;
  isConnecting: boolean;
  error: string | null;
  serverInfo: { host: string; port: number; user: string };
  onConnect: () => void;
  onDisconnect: () => void;
  onRetry: () => void;
  onClearError: () => void;
}

const FTPStatus: React.FC<FTPStatusProps> = ({
  isConnected,
  isConnecting,
  error,
  serverInfo,
  onConnect,
  onDisconnect,
  onRetry,
  onClearError,
}) => {
  if (isConnecting) {
    return (
      <div className="flex items-center gap-3 px-4 py-2 bg-yellow-50 border border-yellow-200 rounded-lg">
        <div className="animate-spin">
          <RefreshIcon className="w-5 h-5 text-yellow-600" />
        </div>
        <span className="text-sm text-yellow-800">Connecting to FTP server...</span>
        <span className="text-xs text-yellow-600">{serverInfo.host}:{serverInfo.port}</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center gap-3 px-4 py-2 bg-red-50 border border-red-200 rounded-lg">
        <ExclamationTriangleIcon className="w-5 h-5 text-red-600" />
        <div className="flex-1">
          <span className="text-sm text-red-800 font-medium">Connection Failed</span>
          <span className="block text-xs text-red-600">{error}</span>
        </div>
        <button
          onClick={onRetry}
          className="p-1 rounded hover:bg-red-100 transition-colors"
          title="Retry connection"
        >
          <RefreshIcon className="w-4 h-4 text-red-600" />
        </button>
        <button
          onClick={onClearError}
          className="p-1 rounded hover:bg-red-100 transition-colors"
          title="Dismiss error"
        >
          <XMarkIcon className="w-4 h-4 text-red-600" />
        </button>
      </div>
    );
  }

  if (isConnected) {
    return (
      <div className="flex items-center gap-3 px-4 py-2 bg-green-50 border border-green-200 rounded-lg">
        <CheckCircleIcon className="w-5 h-5 text-green-600" />
        <div className="flex-1">
          <span className="text-sm text-green-800 font-medium">Connected to FTP Server</span>
          <span className="block text-xs text-green-600">
            {serverInfo.user}@{serverInfo.host}:{serverInfo.port}
          </span>
        </div>
        <button
          onClick={onDisconnect}
          className="p-1 rounded hover:bg-green-100 transition-colors"
          title="Disconnect"
        >
          <XMarkIcon className="w-4 h-4 text-green-600" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg">
      <DriveIcon className="w-5 h-5 text-gray-600" />
      <div className="flex-1">
        <span className="text-sm text-gray-800 font-medium">FTP Server</span>
        <span className="block text-xs text-gray-600">
          {serverInfo.host}:{serverInfo.port}
        </span>
      </div>
      <button
        onClick={onConnect}
        className="px-3 py-1 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition-colors"
      >
        Connect
      </button>
    </div>
  );
};

export default FTPStatus;
