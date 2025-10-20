import JSFTP from "jsftp";

export interface FTPConfig {
  host: string;
  port: number;
  user: string;
  password: string;
}

export interface FTPFile {
  name: string;
  type: "d" | "-"; // d for directory, - for file
  size: number;
  date: Date;
  path: string;
}

export class FTPService {
  private client: JSFTP | null = null;
  private config: FTPConfig;
  private isConnected: boolean = false;

  constructor(config: FTPConfig) {
    this.config = config;
  }

  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.client = new JSFTP({
        host: this.config.host,
        port: this.config.port,
        user: this.config.user,
        pass: this.config.password,
      });

      this.client.on("error", (err: any) => {
        console.error("FTP error:", err);
        this.isConnected = false;
        reject(new Error(`FTP connection failed: ${err.message}`));
      });

      // Test connection by getting current directory
      this.client.raw("PWD", (err: any, data: any) => {
        if (err) {
          this.isConnected = false;
          reject(new Error(`FTP connection failed: ${err.message}`));
        } else {
          this.isConnected = true;
          console.log("Connected to FTP server successfully");
          resolve();
        }
      });
    });
  }

  async disconnect(): Promise<void> {
    return new Promise((resolve) => {
      if (this.client && this.isConnected) {
        this.client.raw("QUIT", () => {
          this.isConnected = false;
          this.client = null;
          console.log("Disconnected from FTP server");
          resolve();
        });
      } else {
        resolve();
      }
    });
  }

  async listFiles(path: string = "/"): Promise<FTPFile[]> {
    if (!this.client || !this.isConnected) {
      throw new Error("Not connected to FTP server");
    }

    return new Promise((resolve, reject) => {
      this.client!.ls(path, (err: any, files: any[]) => {
        if (err) {
          reject(new Error(`Failed to list files: ${err.message}`));
          return;
        }

        const ftpFiles: FTPFile[] = files.map((file) => ({
          name: file.name,
          type: file.type === "d" ? "d" : "-",
          size: file.size || 0,
          date: file.date ? new Date(file.date) : new Date(),
          path: path === "/" ? `/${file.name}` : `${path}/${file.name}`,
        }));

        resolve(ftpFiles);
      });
    });
  }

  async uploadFile(buffer: ArrayBuffer, remotePath: string): Promise<void> {
    if (!this.client || !this.isConnected) {
      throw new Error("Not connected to FTP server");
    }

    return new Promise((resolve, reject) => {
      // Convert ArrayBuffer to Buffer for JSFTP
      const nodeBuffer = Buffer.from(buffer);

      this.client!.put(nodeBuffer, remotePath, (err: any) => {
        if (err) {
          reject(new Error(`Upload failed: ${err.message}`));
          return;
        }
        console.log(`File uploaded successfully to ${remotePath}`);
        resolve();
      });
    });
  }

  async downloadFile(remotePath: string): Promise<ArrayBuffer> {
    if (!this.client || !this.isConnected) {
      throw new Error("Not connected to FTP server");
    }

    return new Promise((resolve, reject) => {
      this.client!.get(remotePath, (err: any, data: Buffer) => {
        if (err) {
          reject(new Error(`Download failed: ${err.message}`));
          return;
        }
        console.log(`File downloaded successfully: ${remotePath}`);
        resolve(
          data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
        );
      });
    });
  }

  async createDirectory(path: string): Promise<void> {
    if (!this.client || !this.isConnected) {
      throw new Error("Not connected to FTP server");
    }

    return new Promise((resolve, reject) => {
      this.client!.raw("MKD", path, (err: any, data: any) => {
        if (err) {
          reject(new Error(`Directory creation failed: ${err.message}`));
          return;
        }
        console.log(`Directory created successfully: ${path}`);
        resolve();
      });
    });
  }

  async deleteFile(path: string): Promise<void> {
    if (!this.client || !this.isConnected) {
      throw new Error("Not connected to FTP server");
    }

    return new Promise((resolve, reject) => {
      this.client!.raw("DELE", path, (err: any, data: any) => {
        if (err) {
          reject(new Error(`Delete failed: ${err.message}`));
          return;
        }
        console.log(`File deleted successfully: ${path}`);
        resolve();
      });
    });
  }

  async deleteDirectory(path: string): Promise<void> {
    if (!this.client || !this.isConnected) {
      throw new Error("Not connected to FTP server");
    }

    return new Promise((resolve, reject) => {
      this.client!.raw("RMD", path, (err: any, data: any) => {
        if (err) {
          reject(new Error(`Directory deletion failed: ${err.message}`));
          return;
        }
        console.log(`Directory deleted successfully: ${path}`);
        resolve();
      });
    });
  }

  async renameFile(oldPath: string, newPath: string): Promise<void> {
    if (!this.client || !this.isConnected) {
      throw new Error("Not connected to FTP server");
    }

    return new Promise((resolve, reject) => {
      this.client!.raw("RNFR", oldPath, (err: any, data: any) => {
        if (err) {
          reject(new Error(`Rename failed: ${err.message}`));
          return;
        }

        this.client!.raw("RNTO", newPath, (err2: any, data2: any) => {
          if (err2) {
            reject(new Error(`Rename failed: ${err2.message}`));
            return;
          }
          console.log(`File renamed successfully: ${oldPath} -> ${newPath}`);
          resolve();
        });
      });
    });
  }

  getConnectionStatus(): boolean {
    return this.isConnected;
  }

  getServerInfo(): { host: string; port: number; user: string } {
    return {
      host: this.config.host,
      port: this.config.port,
      user: this.config.user,
    };
  }
}

// Default FTP configuration using the provided credentials
export const defaultFTPConfig: FTPConfig = {
  host: "ftp.sahmedenterprise.net",
  port: 21,
  user: "drive@sahmedenterprise.net",
  password: "YylW8WBX14ud",
};

// Singleton instance for the application
let ftpServiceInstance: FTPService | null = null;

export function getFTPService(): FTPService {
  if (!ftpServiceInstance) {
    ftpServiceInstance = new FTPService(defaultFTPConfig);
  }
  return ftpServiceInstance;
}
