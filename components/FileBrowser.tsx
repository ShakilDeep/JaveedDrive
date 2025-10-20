import React from "react";
import { FileItem as FileItemType, SortKey, SortOrder } from "../types";
import FileItem from "./FileItem";
import Breadcrumbs from "./Breadcrumbs";
import { ArrowUpIcon, ArrowDownIcon } from "./Icons";
import { useFTPDrive } from "../hooks/useFTPDrive";

interface FileBrowserProps {
  files: FileItemType[];
  path: FileItemType[];
  selectedFileId: string | null;
  sortKey: SortKey;
  sortOrder: SortOrder;
  renamingFileId: string | null;
  onFileSelect: (id: string) => void;
  onFolderNavigate: (id: string | null) => void;
  onSortChange: (key: SortKey) => void;
  onRenameComplete: (id: string, newName: string) => void;
  onContextMenu: (e: React.MouseEvent, id: string) => void;
  useFTP?: boolean;
}

const SortableHeader: React.FC<{
  label: string;
  sortKey: SortKey;
  currentSortKey: SortKey;
  sortOrder: SortOrder;
  onSort: (key: SortKey) => void;
  className?: string;
}> = ({ label, sortKey, currentSortKey, sortOrder, onSort, className }) => {
  const isCurrent = currentSortKey === sortKey;
  return (
    <button
      onClick={() => onSort(sortKey)}
      className={`flex items-center gap-1 text-sm font-semibold text-gray-500 hover:text-gray-800 ${className}`}
    >
      {label}
      {isCurrent &&
        (sortOrder === "asc" ? (
          <ArrowUpIcon className="w-4 h-4" />
        ) : (
          <ArrowDownIcon className="w-4 h-4" />
        ))}
    </button>
  );
};

const FileBrowser: React.FC<FileBrowserProps> = ({
  files,
  path,
  selectedFileId,
  sortKey,
  sortOrder,
  renamingFileId,
  onFileSelect,
  onFolderNavigate,
  onSortChange,
  onRenameComplete,
  onContextMenu,
  useFTP = false,
}) => {
  const ftpDrive = useFTPDrive();

  const handleDoubleClick = (id: string, type: FileItemType["type"]) => {
    if (type === "folder") {
      if (useFTP) {
        ftpDrive.navigateToDirectory(id);
      } else {
        onFolderNavigate(id);
      }
    } else {
      onFileSelect(id); // Double-clicking a file also selects it for the preview
    }
  };

  return (
    <div className="flex-1 p-6 overflow-y-auto">
      <div className="mb-4">
        <Breadcrumbs path={path} onNavigate={onFolderNavigate} />
      </div>

      <div className="grid grid-cols-[auto,1fr,150px,150px] items-center gap-4 px-2 pb-2 border-b border-gray-200">
        <div></div>
        <SortableHeader
          label="Name"
          sortKey="name"
          currentSortKey={sortKey}
          sortOrder={sortOrder}
          onSort={onSortChange}
        />
        <SortableHeader
          label="Last Modified"
          sortKey="lastModified"
          currentSortKey={sortKey}
          sortOrder={sortOrder}
          onSort={onSortChange}
        />
        <SortableHeader
          label="File Size"
          sortKey="size"
          currentSortKey={sortKey}
          sortOrder={sortOrder}
          onSort={onSortChange}
        />
      </div>

      <div className="mt-2 space-y-1">
        {files.length > 0 ? (
          files.map((item) => (
            <FileItem
              key={item.id}
              item={item}
              isSelected={item.id === selectedFileId}
              isRenaming={item.id === renamingFileId}
              onSelect={onFileSelect}
              onDoubleClick={handleDoubleClick}
              onRenameComplete={onRenameComplete}
              onContextMenu={onContextMenu}
            />
          ))
        ) : (
          <div className="text-center text-gray-500 py-10">
            This folder is empty.
          </div>
        )}
      </div>
    </div>
  );
};

export default FileBrowser;
