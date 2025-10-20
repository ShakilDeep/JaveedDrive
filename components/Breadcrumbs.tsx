import React from "react";
import { FileItem } from "../types";
import { useFTPDrive } from "../hooks/useFTPDrive";

interface BreadcrumbsProps {
  path: FileItem[];
  onNavigate: (folderId: string | null) => void;
  useFTP?: boolean;
}

const Breadcrumbs: React.FC<BreadcrumbsProps> = ({
  path,
  onNavigate,
  useFTP = false,
}) => {
  const ftpDrive = useFTPDrive();

  const handleNavigate = (folderId: string | null) => {
    if (useFTP) {
      if (folderId === null) {
        ftpDrive.navigateToDirectory("/");
      } else {
        ftpDrive.navigateToDirectory(folderId);
      }
    } else {
      onNavigate(folderId);
    }
  };

  return (
    <nav
      className="flex items-center text-xl font-semibold text-gray-800"
      aria-label="Breadcrumb"
    >
      <ol className="inline-flex items-center space-x-1 md:space-x-2">
        <li className="inline-flex items-center">
          <button
            onClick={() => handleNavigate(null)}
            className="inline-flex items-center text-gray-600 hover:text-blue-600 transition-colors"
          >
            My Drive
          </button>
        </li>
        {path.map((folder, index) => (
          <li key={folder.id}>
            <div className="flex items-center">
              <svg
                className="w-3 h-3 text-gray-400 mx-1"
                aria-hidden="true"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 6 10"
              >
                <path
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="m1 9 4-4-4-4"
                />
              </svg>
              <button
                onClick={() => handleNavigate(folder.id)}
                className={`ml-1 ${index === path.length - 1 ? "text-gray-800" : "text-gray-600 hover:text-blue-600"} transition-colors`}
                aria-current={index === path.length - 1 ? "page" : undefined}
              >
                {folder.name}
              </button>
            </div>
          </li>
        ))}
      </ol>
    </nav>
  );
};

export default Breadcrumbs;
