# FTP Integration Documentation

## Overview

Javeed Drive now supports FTP server integration, allowing you to connect to and manage files on remote FTP servers alongside the local file system. The application seamlessly switches between local and FTP modes.

## FTP Server Configuration

The application is pre-configured with the following FTP server details:

- **Host**: `ftp.sahmedenterprise.net`
- **Port**: `21`
- **Username**: `drive@sahmedenterprise.net`
- **Password**: `YylW8WBX14ud`

## Features

### Connection Management
- **Auto-connect**: The FTP connection is automatically established when switching to FTP mode
- **Connection Status**: Real-time connection status indicator with error handling
- **Manual Control**: Connect/disconnect buttons for manual connection management

### File Operations
- **Browse**: Navigate through remote directories
- **Upload**: Upload files from local system to FTP server
- **Download**: Download files from FTP server for preview
- **Create Folders**: Create new directories on the FTP server
- **Rename**: Rename files and folders
- **Delete**: Delete files and folders (with confirmation)

### User Interface
- **Mode Toggle**: Switch between Local Drive and FTP Drive modes
- **Status Bar**: Shows connection status, server info, and current path
- **Breadcrumbs**: Navigate through directory structure
- **Progress Indicators**: Visual feedback for upload/download operations

## How to Use

### 1. Switch to FTP Mode
1. Look for the drive mode toggle in the top status bar
2. Click the "FTP Drive" button to switch from local to FTP mode
3. The application will automatically attempt to connect to the FTP server

### 2. Connection Status
- **Green**: Connected successfully
- **Yellow**: Connecting to server
- **Red**: Connection failed (with retry option)

### 3. File Management
- Navigate folders by double-clicking on them
- Upload files using the "New" → "File Upload" menu
- Create folders using the "New" → "New Folder" menu
- Right-click on files for rename/delete options
- Preview files by clicking on them

### 4. Switch Back to Local Mode
- Click the "Local Drive" button in the status bar
- Your local files will be restored

## Technical Implementation

### Architecture
- **FTP Service** (`services/ftpService.ts`): Core FTP operations using `basic-ftp` library
- **FTP Hook** (`hooks/useFTPDrive.ts`): React hook for state management and operations
- **FTP Status Component** (`components/FTPStatus.tsx`): Connection status UI
- **Mode Integration**: Seamless switching between local and FTP modes

### Dependencies
- `basic-ftp`: Modern FTP client library for Node.js
- Custom TypeScript interfaces for type safety
- Buffer polyfill for browser compatibility

### Error Handling
- Connection timeouts and network errors
- Authentication failures
- File operation failures
- User-friendly error messages

## Security Considerations

### Credentials
- FTP credentials are stored in the service configuration
- Consider using environment variables for production deployments
- The current implementation uses hardcoded credentials for development

### Data Transfer
- Files are transferred using standard FTP protocol
- No encryption (consider FTPS for secure transfers)
- Buffer-based file handling for efficient transfers

## Troubleshooting

### Common Issues

1. **Connection Failed**
   - Check FTP server status
   - Verify credentials
   - Check network connectivity
   - Ensure port 21 is not blocked

2. **Upload Failures**
   - Check file permissions on FTP server
   - Verify available disk space
   - Check file size limits

3. **Navigation Issues**
   - Ensure server supports directory listing
   - Check path permissions
   - Verify directory structure

### Debug Mode
Enable browser console to see detailed FTP operation logs and error messages.

## Future Enhancements

### Planned Features
- **FTPS Support**: Secure FTP connections
- **Multiple Server Support**: Connect to different FTP servers
- **Sync Features**: Bidirectional sync between local and FTP
- **Transfer Queue**: Queue multiple file operations
- **Resume Support**: Resume interrupted transfers

### Performance Optimizations
- **Caching**: Local caching of directory listings
- **Lazy Loading**: Load file content on demand
- **Compression**: Compress transfers when possible

## API Reference

### FTPService Class
```typescript
class FTPService {
  connect(): Promise<void>
  disconnect(): Promise<void>
  listFiles(path: string): Promise<FTPFile[]>
  uploadFile(buffer: Buffer, remotePath: string): Promise<void>
  downloadFile(remotePath: string): Promise<Buffer>
  createDirectory(path: string): Promise<void>
  deleteFile(path: string): Promise<void>
  deleteDirectory(path: string): Promise<void>
  renameFile(oldPath: string, newPath: string): Promise<void>
  getConnectionStatus(): boolean
  getServerInfo(): ServerInfo
}
```

### useFTPDrive Hook
```typescript
const {
  files,
  isConnected,
  isConnecting,
  isLoading,
  error,
  currentPath,
  connect,
  disconnect,
  navigateToDirectory,
  createFolder,
  uploadFile,
  deleteItem,
  renameItem,
  getFileContent,
  getFolderPath,
  clearError,
  getServerInfo
} = useFTPDrive();
```

## Support

For issues related to FTP integration:
1. Check the browser console for error messages
2. Verify FTP server connectivity using external FTP clients
3. Review network configuration and firewall settings
4. Ensure credentials are correct and account is active