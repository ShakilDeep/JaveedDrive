import { useState, useCallback } from 'react';
import { FileItem, FileType } from '../types';

const initialFiles: FileItem[] = [
  { id: '1', name: 'Documents', type: FileType.FOLDER, lastModified: new Date('2023-10-26'), parentId: null },
  { id: '2', name: 'Photos', type: FileType.FOLDER, lastModified: new Date('2023-10-25'), parentId: null },
  { id: '3', name: 'Project Proposal.pdf', type: FileType.PDF, size: 1204000, lastModified: new Date('2023-10-20'), parentId: null },
  { id: '4', name: 'Meeting Notes.txt', type: FileType.TEXT, size: 15000, lastModified: new Date('2023-09-15'), parentId: '1', content: 'Project Kick-off Meeting Notes:\n\nAttendees: Alice, Bob, Charlie\n\nAgenda:\n1. Project Goals\n2. Timelines\n3. Roles and Responsibilities\n\nKey Decisions:\n- We will use React for the frontend.\n- The deadline for Phase 1 is November 30th.' },
  { id: '5', name: 'Team Photo.jpg', type: FileType.IMAGE, size: 2500000, lastModified: new Date('2023-10-24'), parentId: '2', mimeType: 'image/jpeg', base64: '' },
  { id: '6', name: 'Vacation', type: FileType.FOLDER, lastModified: new Date('2023-08-01'), parentId: '2' },
  { id: '7', name: 'beach.jpg', type: FileType.IMAGE, size: 3100000, lastModified: new Date('2023-08-05'), parentId: '6', mimeType: 'image/jpeg', base64: '' },
  { id: '8', name: 'logo.png', type: FileType.IMAGE, size: 56000, lastModified: new Date('2023-10-27'), parentId: '1', mimeType: 'image/png', base64: '' },
];


export const useMockDrive = () => {
  const [files, setFiles] = useState<FileItem[]>(initialFiles);

  const getFile = useCallback((fileId: string | null): FileItem | null => {
    if (!fileId) return null;
    return files.find(f => f.id === fileId) || null;
  }, [files]);

  const getFolderPath = useCallback((folderId: string | null): FileItem[] => {
    const path: FileItem[] = [];
    let current = getFile(folderId);
    while (current) {
      path.unshift(current);
      current = getFile(current.parentId);
    }
    return path;
  }, [getFile]);

  const createFile = useCallback((file: Partial<FileItem>) => {
    const newFile: FileItem = {
      id: new Date().getTime().toString() + Math.random(),
      lastModified: new Date(),
      type: FileType.UNKNOWN,
      ...file,
      name: file.name || 'Untitled',
      parentId: file.parentId || null,
    };
    setFiles(prev => [...prev, newFile]);
    return newFile;
  }, []);

  const updateFile = useCallback((fileId: string, updates: Partial<FileItem>) => {
    setFiles(prev =>
      prev.map(f => (f.id === fileId ? { ...f, ...updates } : f))
    );
  }, []);

  const deleteFile = useCallback((fileId: string) => {
    setFiles(prev => {
        const filesToDelete = new Set<string>([fileId]);
        const queue = [fileId];

        // Find all descendants of a folder to delete them recursively
        while (queue.length > 0) {
            const currentId = queue.shift()!;
            const children = prev.filter(f => f.parentId === currentId);
            for (const child of children) {
                filesToDelete.add(child.id);
                if (child.type === FileType.FOLDER) {
                    queue.push(child.id);
                }
            }
        }

        return prev.filter(f => !filesToDelete.has(f.id));
    });
  }, []);

  return { files, getFile, getFolderPath, createFile, updateFile, deleteFile };
};