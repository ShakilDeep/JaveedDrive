import React, { useRef, useState, useEffect } from "react";
import { FileItem, FileType } from "../types";
import { DriveIcon, FolderIcon, PlusIcon } from "./Icons";
import { useFTPDrive } from "../hooks/useFTPDrive";

interface SidebarProps {
  currentFolderId: string | null;
  createFile: (file: Partial<FileItem>) => FileItem;
  updateFile: (fileId: string, updates: Partial<FileItem>) => void;
  setCurrentFolderId: (id: string | null) => void;
  onStartRename: (fileId: string) => void;
  useFTP?: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({
  currentFolderId,
  createFile,
  updateFile,
  setCurrentFolderId,
  onStartRename,
  useFTP = false,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const newButtonContainerRef = useRef<HTMLDivElement>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const ftpDrive = useFTPDrive();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        newButtonContainerRef.current &&
        !newButtonContainerRef.current.contains(event.target as Node)
      ) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleFileUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const files = event.target.files;
    if (!files) return;

    if (useFTP) {
      // Handle FTP upload
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        try {
          await ftpDrive.uploadFile(file, (progress) => {
            console.log(`Upload progress: ${progress}%`);
          });
        } catch (error) {
          console.error(`Failed to upload file ${file.name}:`, error);
        }
      }
    } else {
      // Handle local upload
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const fileType = file.type.startsWith("image/")
          ? FileType.IMAGE
          : file.type === "application/pdf"
            ? FileType.PDF
            : file.type.startsWith("text/")
              ? FileType.TEXT
              : FileType.UNKNOWN;

        const needsProgressTracking =
          fileType === FileType.IMAGE || FileType.TEXT;

        const newFile = createFile({
          name: file.name,
          size: file.size,
          mimeType: file.type,
          type: fileType,
          parentId: currentFolderId,
          progress: needsProgressTracking ? 0 : undefined,
        });

        if (needsProgressTracking) {
          const reader = new FileReader();

          reader.onprogress = (e) => {
            if (e.lengthComputable) {
              const percentLoaded = Math.round((e.loaded / e.total) * 100);
              updateFile(newFile.id, { progress: percentLoaded });
            }
          };

          reader.onload = (e) => {
            const updates: Partial<FileItem> = { progress: undefined };
            if (fileType === FileType.IMAGE) {
              updates.base64 = (e.target?.result as string).split(",")[1];
            } else if (fileType === FileType.TEXT) {
              updates.content = e.target?.result as string;
            }
            updateFile(newFile.id, updates);
          };

          reader.onerror = () => {
            console.error(`Error reading file: ${file.name}`);
            updateFile(newFile.id, {
              progress: undefined,
              name: `[Upload Failed] ${file.name}`,
            });
          };

          if (fileType === FileType.IMAGE) {
            reader.readAsDataURL(file);
          } else if (fileType === FileType.TEXT) {
            reader.readAsText(file);
          }
        }
      }
    }
    // Reset file input to allow uploading the same file again
    if (event.target) {
      event.target.value = "";
    }
  };

  const handleNewFolder = async () => {
    if (useFTP) {
      try {
        await ftpDrive.createFolder("Untitled Folder");
      } catch (error) {
        console.error("Failed to create folder:", error);
      }
    } else {
      const newFolder = createFile({
        name: "Untitled Folder",
        type: FileType.FOLDER,
        parentId: currentFolderId,
      });
      onStartRename(newFolder.id);
    }
    setIsMenuOpen(false);
  };

  const handleFileUploadClick = () => {
    fileInputRef.current?.click();
    setIsMenuOpen(false);
  };

  return (
    <aside className="w-64 bg-gray-50 p-4 border-r border-gray-200 flex flex-col">
      <div ref={newButtonContainerRef} className="relative mb-6">
        <button
          onClick={() => setIsMenuOpen((prev) => !prev)}
          className="w-full flex items-center justify-center gap-2 bg-white text-gray-600 font-semibold py-3 px-4 rounded-2xl shadow-md hover:shadow-lg transition-shadow duration-300 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50"
        >
          <PlusIcon className="w-5 h-5" />
          New
        </button>
        {isMenuOpen && (
          <div className="absolute top-full left-0 mt-2 w-full bg-white rounded-lg shadow-xl border border-gray-100 p-2 z-10">
            <button
              onClick={handleNewFolder}
              className="w-full text-left flex items-center gap-3 px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-md"
            >
              <FolderIcon className="w-5 h-5 text-gray-500" />
              New Folder
            </button>
            <button
              onClick={handleFileUploadClick}
              className="w-full text-left flex items-center gap-3 px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-md"
            >
              <DriveIcon className="w-5 h-5 text-gray-500" />
              File Upload
            </button>
          </div>
        )}
      </div>
      <input
        type="file"
        multiple
        ref={fileInputRef}
        onChange={handleFileUpload}
        className="hidden"
      />
      <nav>
        <ul>
          <li>
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                if (useFTP) {
                  ftpDrive.navigateToDirectory("/");
                } else {
                  setCurrentFolderId(null);
                }
              }}
              className="flex items-center gap-3 px-4 py-2 text-gray-700 bg-blue-100 font-semibold rounded-full"
            >
              <DriveIcon className="w-5 h-5 text-blue-600" />
              My Drive
            </a>
          </li>
        </ul>
      </nav>
    </aside>
  );
};

export default Sidebar;
