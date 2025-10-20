import { useState, useCallback, useEffect } from "react";
import { FileItem, FileType } from "../types";
import { FTPService, FTPFile, getFTPService } from "../services/ftpService";

interface FTPDriveState {
  files: FileItem[];
  isConnected: boolean;
  isConnecting: boolean;
  isLoading: boolean;
  error: string | null;
  currentPath: string;
}

export const useFTPDrive = () => {
  const [state, setState] = useState<FTPDriveState>({
    files: [],
    isConnected: false,
    isConnecting: false,
    isLoading: false,
    error: null,
    currentPath: "/",
  });

  const [ftpService] = useState(() => getFTPService());

  // Convert FTP file to our FileItem format
  const convertFTPFileToFileItem = useCallback(
    (ftpFile: FTPFile, parentId: string | null = null): FileItem => {
      const fileType =
        ftpFile.type === "d"
          ? FileType.FOLDER
          : ftpFile.name.toLowerCase().endsWith(".txt")
            ? FileType.TEXT
            : ftpFile.name
                  .toLowerCase()
                  .match(/\.(jpg|jpeg|png|gif|bmp|webp)$/i)
              ? FileType.IMAGE
              : ftpFile.name.toLowerCase().endsWith(".pdf")
                ? FileType.PDF
                : FileType.UNKNOWN;

      return {
        id: ftpFile.path,
        name: ftpFile.name,
        type: fileType,
        size: ftpFile.type === "d" ? undefined : ftpFile.size,
        lastModified: ftpFile.date,
        parentId: parentId,
        mimeType: fileType === FileType.IMAGE ? "image/jpeg" : undefined,
      };
    },
    [],
  );

  // Connect to FTP server
  const connect = useCallback(async () => {
    setState((prev) => ({ ...prev, isConnecting: true, error: null }));

    try {
      await ftpService.connect();
      setState((prev) => ({
        ...prev,
        isConnected: true,
        isConnecting: false,
        error: null,
      }));

      // Load root directory after successful connection
      await loadFiles("/");
    } catch (error) {
      setState((prev) => ({
        ...prev,
        isConnected: false,
        isConnecting: false,
        error: error instanceof Error ? error.message : "Connection failed",
      }));
    }
  }, [ftpService]);

  // Disconnect from FTP server
  const disconnect = useCallback(async () => {
    try {
      await ftpService.disconnect();
      setState((prev) => ({
        ...prev,
        isConnected: false,
        files: [],
        currentPath: "/",
        error: null,
      }));
    } catch (error) {
      console.error("Error disconnecting:", error);
    }
  }, [ftpService]);

  // Load files from current directory
  const loadFiles = useCallback(
    async (path: string) => {
      if (!ftpService.getConnectionStatus()) {
        return;
      }

      setState((prev) => ({ ...prev, isLoading: true, error: null }));

      try {
        const ftpFiles = await ftpService.listFiles(path);
        const fileItems = ftpFiles.map((file) =>
          convertFTPFileToFileItem(file, path === "/" ? null : path),
        );

        setState((prev) => ({
          ...prev,
          files: fileItems,
          currentPath: path,
          isLoading: false,
          error: null,
        }));
      } catch (error) {
        setState((prev) => ({
          ...prev,
          isLoading: false,
          error:
            error instanceof Error ? error.message : "Failed to load files",
        }));
      }
    },
    [ftpService, convertFTPFileToFileItem],
  );

  // Navigate to directory
  const navigateToDirectory = useCallback(
    async (path: string) => {
      if (path === "..") {
        // Go up one directory
        const parentPath =
          state.currentPath.split("/").slice(0, -2).join("/") || "/";
        await loadFiles(parentPath === "" ? "/" : parentPath);
      } else {
        await loadFiles(path);
      }
    },
    [state.currentPath, loadFiles],
  );

  // Create folder
  const createFolder = useCallback(
    async (name: string) => {
      if (!ftpService.getConnectionStatus()) {
        throw new Error("Not connected to FTP server");
      }

      const folderPath =
        state.currentPath === "/" ? `/${name}` : `${state.currentPath}/${name}`;

      try {
        await ftpService.createDirectory(folderPath);
        await loadFiles(state.currentPath); // Refresh current directory
      } catch (error) {
        throw new Error(
          `Failed to create folder: ${error instanceof Error ? error.message : "Unknown error"}`,
        );
      }
    },
    [ftpService, state.currentPath, loadFiles],
  );

  // Upload file
  const uploadFile = useCallback(
    async (file: File, onProgress?: (progress: number) => void) => {
      if (!ftpService.getConnectionStatus()) {
        throw new Error("Not connected to FTP server");
      }

      const remotePath =
        state.currentPath === "/"
          ? `/${file.name}`
          : `${state.currentPath}/${file.name}`;

      try {
        // Convert file to buffer
        const buffer = await file.arrayBuffer();
        const uint8Array = new Uint8Array(buffer);

        // For progress tracking, we'll simulate it since basic-ftp doesn't provide progress callbacks
        if (onProgress) {
          onProgress(0);
          setTimeout(() => onProgress(50), 100);
          setTimeout(() => onProgress(100), 200);
        }

        await ftpService.uploadFileFromBuffer(
          Buffer.from(uint8Array),
          remotePath,
        );
        await loadFiles(state.currentPath); // Refresh current directory
      } catch (error) {
        throw new Error(
          `Upload failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        );
      }
    },
    [ftpService, state.currentPath, loadFiles],
  );

  // Delete file or folder
  const deleteItem = useCallback(
    async (path: string, isDirectory: boolean) => {
      if (!ftpService.getConnectionStatus()) {
        throw new Error("Not connected to FTP server");
      }

      try {
        if (isDirectory) {
          await ftpService.deleteDirectory(path);
        } else {
          await ftpService.deleteFile(path);
        }
        await loadFiles(state.currentPath); // Refresh current directory
      } catch (error) {
        throw new Error(
          `Delete failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        );
      }
    },
    [ftpService, state.currentPath, loadFiles],
  );

  // Rename file or folder
  const renameItem = useCallback(
    async (oldPath: string, newPath: string) => {
      if (!ftpService.getConnectionStatus()) {
        throw new Error("Not connected to FTP server");
      }

      try {
        await ftpService.renameFile(oldPath, newPath);
        await loadFiles(state.currentPath); // Refresh current directory
      } catch (error) {
        throw new Error(
          `Rename failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        );
      }
    },
    [ftpService, state.currentPath, loadFiles],
  );

  // Get file content for preview
  const getFileContent = useCallback(
    async (path: string): Promise<string | Buffer | null> => {
      if (!ftpService.getConnectionStatus()) {
        throw new Error("Not connected to FTP server");
      }

      try {
        return await ftpService.downloadFile(path);
      } catch (error) {
        throw new Error(
          `Failed to download file: ${error instanceof Error ? error.message : "Unknown error"}`,
        );
      }
    },
    [ftpService],
  );

  // Get folder path for breadcrumbs
  const getFolderPath = useCallback((currentPath: string): FileItem[] => {
    const parts = currentPath.split("/").filter(Boolean);
    const path: FileItem[] = [];

    let accumulatedPath = "";
    for (const part of parts) {
      accumulatedPath += "/" + part;
      path.push({
        id: accumulatedPath,
        name: part,
        type: FileType.FOLDER,
        lastModified: new Date(),
        parentId:
          accumulatedPath === "/" + part
            ? null
            : accumulatedPath.slice(0, accumulatedPath.lastIndexOf("/")),
      });
    }

    return path;
  }, []);

  // Auto-connect on mount if not connected
  useEffect(() => {
    if (!state.isConnected && !state.isConnecting) {
      connect();
    }

    // Cleanup on unmount
    return () => {
      if (state.isConnected) {
        disconnect();
      }
    };
  }, []);

  return {
    // State
    files: state.files,
    isConnected: state.isConnected,
    isConnecting: state.isConnecting,
    isLoading: state.isLoading,
    error: state.error,
    currentPath: state.currentPath,

    // Actions
    connect,
    disconnect,
    loadFiles,
    navigateToDirectory,
    createFolder,
    uploadFile,
    deleteItem,
    renameItem,
    getFileContent,
    getFolderPath,

    // Utility
    clearError: () => setState((prev) => ({ ...prev, error: null })),
    getServerInfo: () => ftpService.getServerInfo(),
  };
};
