import React, { useState, useEffect, useRef } from 'react';
import { FileItem as FileItemType, FileType, FuseMatch } from '../types';
import { FolderIcon, FileTextIcon, ImageIcon, PdfIcon, UnknownFileIcon, SpinnerIcon } from './Icons';

interface FileItemProps {
  item: FileItemType;
  isSelected: boolean;
  isRenaming: boolean;
  onSelect: (id: string) => void;
  onDoubleClick: (id: string, type: FileType) => void;
  onRenameComplete: (id: string, newName: string) => void;
  onContextMenu: (e: React.MouseEvent, id: string) => void;
}

const FileIcon: React.FC<{ type: FileType; className: string }> = ({ type, className }) => {
  switch (type) {
    case FileType.FOLDER:
      return <FolderIcon className={`${className} text-blue-500`} />;
    case FileType.TEXT:
      return <FileTextIcon className={`${className} text-gray-500`} />;
    case FileType.IMAGE:
      return <ImageIcon className={`${className} text-purple-500`} />;
    case FileType.PDF:
      return <PdfIcon className={`${className} text-red-500`} />;
    default:
      return <UnknownFileIcon className={`${className} text-gray-400`} />;
  }
};


const formatBytes = (bytes?: number, decimals = 2) => {
  if (!bytes || bytes === 0) return '-';
  if (bytes < 0) return '-';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

const HighlightedName: React.FC<{ name: string; matches?: FuseMatch[] }> = ({ name, matches }) => {
  if (!matches || matches.length === 0 || !matches[0].indices || matches[0].indices.length === 0) {
    return <>{name}</>;
  }

  // FIX: Replaced `(string | JSX.Element)[]` with `React.ReactNode[]` to resolve "Cannot find namespace 'JSX'" error.
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  const indices = matches[0].indices;

  indices.slice().sort((a, b) => a[0] - b[0]).forEach(([start, end], i) => {
    if (start > lastIndex) {
      parts.push(name.substring(lastIndex, start));
    }
    parts.push(
      <strong key={`${start}-${i}`} className="font-bold bg-yellow-200/70 rounded-[3px]">
        {name.substring(start, end + 1)}
      </strong>
    );
    lastIndex = end + 1;
  });

  if (lastIndex < name.length) {
    parts.push(name.substring(lastIndex));
  }

  return <>{parts.map((part, i) => <React.Fragment key={i}>{part}</React.Fragment>)}</>;
};

const FileItem: React.FC<FileItemProps> = ({ item, isSelected, isRenaming, onSelect, onDoubleClick, onRenameComplete, onContextMenu }) => {
  const { id, type, lastModified, size, progress } = item;
  const [name, setName] = useState(item.name);
  const inputRef = useRef<HTMLInputElement>(null);
  
  const isUploading = typeof progress === 'number';

  useEffect(() => {
    if (isRenaming) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [isRenaming]);
  
  useEffect(() => {
    if (!isRenaming) {
      setName(item.name);
    }
  }, [item.name, isRenaming]);

  const handleRename = () => {
    if (isRenaming) {
        onRenameComplete(id, name);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleRename();
    } else if (e.key === 'Escape') {
      setName(item.name); // Revert local state
      onRenameComplete(id, item.name); // Cancel rename
    }
  };


  const handleSingleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelect(id);
  };
  
  const handleDoubleClick = (e: React.MouseEvent) => {
    if (isUploading || isRenaming) return;
    e.stopPropagation();
    onDoubleClick(id, type);
  }

  const baseClasses = "grid grid-cols-[auto,1fr,150px,150px] items-center gap-4 p-2 rounded-lg cursor-pointer transition-colors duration-150";
  const selectedClasses = "bg-blue-100";
  const hoverClasses = "hover:bg-gray-200";

  return (
    <div
      className={`${baseClasses} ${isSelected && !isRenaming ? selectedClasses : hoverClasses} ${isUploading ? 'opacity-75' : ''}`}
      onClick={handleSingleClick}
      onDoubleClick={handleDoubleClick}
      onContextMenu={(e) => onContextMenu(e, id)}
      aria-live="polite"
    >
      <div className="flex items-center gap-3">
        <FileIcon type={type} className="w-6 h-6" />
      </div>

      {isRenaming ? (
        <input
          ref={inputRef}
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={handleRename}
          onKeyDown={handleKeyDown}
          onClick={(e) => e.stopPropagation()}
          className="w-full text-gray-800 bg-white border-2 border-blue-500 rounded px-1 -my-0.5 outline-none"
        />
      ) : (
        <span className="truncate text-gray-800">
          <HighlightedName name={item.name} matches={item.matches} />
        </span>
      )}
      
      {isUploading ? (
        <div className="col-span-2 pr-2">
          <div className="flex items-center gap-2" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
            <SpinnerIcon className="w-4 h-4 text-blue-600" />
            <div className="w-full bg-gray-300 rounded-full h-2">
              <div className="bg-blue-500 h-2 rounded-full transition-all duration-300 ease-in-out" style={{ width: `${progress}%` }}></div>
            </div>
            <span className="text-xs font-mono text-gray-500 w-9 text-right">{progress}%</span>
          </div>
        </div>
      ) : (
        <>
          <span className="text-sm text-gray-500 truncate">{lastModified.toLocaleDateString()}</span>
          <span className="text-sm text-gray-500 truncate">{formatBytes(size)}</span>
        </>
      )}
    </div>
  );
};

export default FileItem;