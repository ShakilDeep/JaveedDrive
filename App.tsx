import React, { useState, useMemo, useRef, useEffect } from "react";
import Header from "./components/Header";
import Sidebar from "./components/Sidebar";
import FileBrowser from "./components/FileBrowser";
import PreviewPane from "./components/PreviewPane";
import FTPStatus from "./components/FTPStatus";
import { useMockDrive } from "./hooks/useMockDrive";
import { useFTPDrive } from "./hooks/useFTPDrive";
import {
  FileType,
  SortKey,
  SortOrder,
  FileItem as FileItemType,
  FuseMatch,
} from "./types";
import { PencilIcon, TrashIcon, SpinnerIcon } from "./components/Icons";
import Fuse from "fuse.js";

interface ContextMenuProps {
  x: number;
  y: number;
  onRename: () => void;
  onDelete: () => void;
  onClose: () => void;
}

const ContextMenu: React.FC<ContextMenuProps> = ({
  x,
  y,
  onRename,
  onDelete,
  onClose,
}) => {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [onClose]);

  return (
    <div
      ref={menuRef}
      className="absolute bg-white rounded-lg shadow-xl border border-gray-100 p-2 z-50"
      style={{ top: y, left: x }}
    >
      <button
        onClick={onRename}
        className="w-full text-left flex items-center gap-3 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
      >
        <PencilIcon className="w-4 h-4" />
        Rename
      </button>
      <button
        onClick={onDelete}
        className="w-full text-left flex items-center gap-3 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-md transition-colors"
      >
        <TrashIcon className="w-4 h-4" />
        Delete
      </button>
    </div>
  );
};

interface DeleteConfirmationModalProps {
  file: FileItemType;
  onConfirm: () => void;
  onCancel: () => void;
}

const DeleteConfirmationModal: React.FC<DeleteConfirmationModalProps> = ({
  file,
  onConfirm,
  onCancel,
}) => {
  const isFolder = file.type === FileType.FOLDER;
  const message = isFolder
    ? `Are you sure you want to delete the folder "${file.name}"? All its contents will be permanently deleted.`
    : `Are you sure you want to delete "${file.name}"?`;

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
    >
      <div className="bg-white rounded-lg shadow-xl p-6 m-4 w-full max-w-md">
        <h3 id="delete-modal-title" className="text-lg font-bold text-gray-900">
          Confirm Deletion
        </h3>
        <p className="mt-2 text-gray-600">{message}</p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            onClick={onCancel}
            className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 font-semibold transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [useFTP, setUseFTP] = useState<boolean>(true); // Start with FTP enabled

  // Local drive hook
  const localDrive = useMockDrive();

  // FTP drive hook
  const ftpDrive = useFTPDrive();

  // Choose which drive to use based on state
  const { files, getFile, getFolderPath, createFile, updateFile, deleteFile } =
    useFTP
      ? {
          files: ftpDrive.files,
          getFile: (id: string | null) => {
            if (!id) return null;
            return ftpDrive.files.find((f) => f.id === id) || null;
          },
          getFolderPath: (id: string | null) => {
            if (id === null) return [];
            return ftpDrive.getFolderPath(ftpDrive.currentPath);
          },
          createFile: (file: Partial<FileItemType>) => {
            // For FTP, we'll handle this differently
            return localDrive.createFile(file);
          },
          updateFile: (fileId: string, updates: Partial<FileItemType>) => {
            return localDrive.updateFile(fileId, updates);
          },
          deleteFile: (fileId: string) => {
            return localDrive.deleteFile(fileId);
          },
        }
      : localDrive;

  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
  const [renamingFileId, setRenamingFileId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    fileId: string;
  } | null>(null);
  const [deleteConfirmation, setDeleteConfirmation] =
    useState<FileItemType | null>(null);

  const handleSortChange = (key: SortKey) => {
    if (key === sortKey) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortOrder("asc");
    }
  };

  const displayedFiles = useMemo(() => {
    // For FTP, we don't filter by parentId since we're already in the correct directory
    const filesInFolder = useFTP
      ? files
      : files.filter((file) => file.parentId === currentFolderId);

    const searchedFiles: FileItemType[] = searchTerm.trim()
      ? new Fuse(filesInFolder, {
          keys: ["name"],
          includeMatches: true,
          threshold: 0.4,
        })
          .search(searchTerm)
          .map((result) => {
            const file = result.item as FileItemType;
            return {
              ...file,
              matches: result.matches as FuseMatch[],
            };
          })
      : filesInFolder;

    return [...searchedFiles].sort((a, b) => {
      const aVal = a[sortKey];
      const bVal = b[sortKey];

      let compare = 0;
      if (a.type === FileType.FOLDER && b.type !== FileType.FOLDER) {
        return -1; // Folders first
      }
      if (a.type !== FileType.FOLDER && b.type === FileType.FOLDER) {
        return 1;
      }

      if (aVal === undefined || aVal === null) compare = 1;
      else if (bVal === undefined || bVal === null) compare = -1;
      else if (aVal < bVal) compare = -1;
      else if (aVal > bVal) compare = 1;

      return sortOrder === "asc" ? compare : -compare;
    });
  }, [files, currentFolderId, searchTerm, sortKey, sortOrder, useFTP]);

  const folderPath = useMemo(() => {
    if (useFTP) {
      return ftpDrive.getFolderPath(ftpDrive.currentPath);
    }
    return getFolderPath(currentFolderId);
  }, [
    currentFolderId,
    getFolderPath,
    useFTP,
    ftpDrive.currentPath,
    ftpDrive.getFolderPath,
  ]);
  const selectedFile = useMemo(
    () => getFile(selectedFileId),
    [selectedFileId, getFile],
  );

  const closeContextMenu = () => setContextMenu(null);

  const handleFileSelect = (id: string) => {
    setSelectedFileId(id);
    setRenamingFileId(null); // Stop renaming when selecting another file
    closeContextMenu();
  };

  const handleStartRename = (fileId: string) => {
    setRenamingFileId(fileId);
    setSelectedFileId(fileId); // Also select the file to highlight it
  };

  const handleFolderNavigate = (id: string | null) => {
    if (useFTP) {
      // For FTP, navigate using the path
      if (id === null) {
        ftpDrive.navigateToDirectory("/");
      } else {
        ftpDrive.navigateToDirectory(id);
      }
    } else {
      setCurrentFolderId(id);
    }
    setSelectedFileId(null); // Deselect file when navigating
    setRenamingFileId(null); // Stop renaming
    closeContextMenu();
  };

  const handleRenameComplete = async (fileId: string, newName: string) => {
    const trimmedName = newName.trim();
    if (trimmedName) {
      if (useFTP) {
        try {
          const file = files.find((f) => f.id === fileId);
          if (file) {
            const oldPath = file.id;
            const newPath = file.id.replace(/\/[^\/]+$/, `/${trimmedName}`);
            await ftpDrive.renameItem(oldPath, newPath);
          }
        } catch (error) {
          console.error("Failed to rename file:", error);
        }
      } else {
        updateFile(fileId, { name: trimmedName });
      }
    }
    setRenamingFileId(null);
  };

  const handleContextMenu = (e: React.MouseEvent, fileId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({ x: e.clientX, y: e.clientY, fileId });
    setSelectedFileId(fileId);
    setRenamingFileId(null);
  };

  const handleRenameRequest = () => {
    if (contextMenu) {
      handleStartRename(contextMenu.fileId);
      closeContextMenu();
    }
  };

  const handleDeleteRequest = () => {
    if (contextMenu) {
      const fileToDelete = getFile(contextMenu.fileId);
      if (fileToDelete) {
        setDeleteConfirmation(fileToDelete);
      }
      closeContextMenu();
    }
  };

  const handleConfirmDelete = async () => {
    if (deleteConfirmation) {
      if (useFTP) {
        try {
          await ftpDrive.deleteItem(
            deleteConfirmation.id,
            deleteConfirmation.type === FileType.FOLDER,
          );
        } catch (error) {
          console.error("Failed to delete file:", error);
        }
      } else {
        deleteFile(deleteConfirmation.id);
      }
      if (selectedFileId === deleteConfirmation.id) {
        setSelectedFileId(null);
      }
      setDeleteConfirmation(null);
    }
  };

  const handleCancelDelete = () => {
    setDeleteConfirmation(null);
  };

  const toggleDriveMode = () => {
    setUseFTP(!useFTP);
    setSelectedFileId(null);
    setRenamingFileId(null);
    closeContextMenu();
  };

  return (
    <div className="h-screen w-screen flex flex-col font-sans antialiased text-gray-900">
      <Header searchTerm={searchTerm} onSearchChange={setSearchTerm} />

      {/* FTP Status Bar */}
      <div className="px-4 py-2 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {/* Drive Mode Toggle */}
            <div className="flex items-center gap-2">
              <button
                onClick={toggleDriveMode}
                className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                  useFTP
                    ? "bg-blue-600 text-white hover:bg-blue-700"
                    : "bg-gray-200 text-gray-800 hover:bg-gray-300"
                }`}
              >
                {useFTP ? "FTP Drive" : "Local Drive"}
              </button>
              <span className="text-sm text-gray-600">
                {useFTP ? ftpDrive.currentPath : "Local Storage"}
              </span>
            </div>

            {/* FTP Status */}
            {useFTP && (
              <FTPStatus
                isConnected={ftpDrive.isConnected}
                isConnecting={ftpDrive.isConnecting}
                error={ftpDrive.error}
                serverInfo={
                  ftpDrive.getServerInfo
                    ? {
                        host: "ftp.sahmedenterprise.net",
                        port: 21,
                        user: "drive@sahmedenterprise.net",
                      }
                    : { host: "", port: 21, user: "" }
                }
                onConnect={() => ftpDrive.connect()}
                onDisconnect={() => ftpDrive.disconnect()}
                onRetry={() => {
                  ftpDrive.clearError();
                  ftpDrive.connect();
                }}
                onClearError={() => ftpDrive.clearError()}
              />
            )}
          </div>

          {/* Loading Indicator */}
          {ftpDrive.isLoading && (
            <div className="flex items-center gap-2">
              <SpinnerIcon className="w-4 h-4 text-blue-600" />
              <span className="text-sm text-gray-600">Loading...</span>
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <Sidebar
          currentFolderId={currentFolderId}
          createFile={createFile}
          updateFile={updateFile}
          setCurrentFolderId={handleFolderNavigate}
          onStartRename={handleStartRename}
          useFTP={useFTP}
        />
        <main className="flex-1 flex overflow-hidden">
          <FileBrowser
            files={displayedFiles}
            path={folderPath}
            selectedFileId={selectedFileId}
            sortKey={sortKey}
            sortOrder={sortOrder}
            renamingFileId={renamingFileId}
            onFileSelect={handleFileSelect}
            onFolderNavigate={handleFolderNavigate}
            onSortChange={handleSortChange}
            onRenameComplete={handleRenameComplete}
            onContextMenu={handleContextMenu}
            useFTP={useFTP}
          />
          {selectedFile && (
            <PreviewPane
              file={selectedFile}
              onClose={() => setSelectedFileId(null)}
            />
          )}
        </main>
      </div>
      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          onRename={handleRenameRequest}
          onDelete={handleDeleteRequest}
          onClose={closeContextMenu}
        />
      )}
      {deleteConfirmation && (
        <DeleteConfirmationModal
          file={deleteConfirmation}
          onConfirm={handleConfirmDelete}
          onCancel={handleCancelDelete}
        />
      )}
    </div>
  );
};

export default App;
