
import React from 'react';
import { SearchIcon, DriveIcon } from './Icons';

interface HeaderProps {
  searchTerm: string;
  onSearchChange: (term: string) => void;
}

const Header: React.FC<HeaderProps> = ({ searchTerm, onSearchChange }) => {
  return (
    <header className="bg-white/80 backdrop-blur-md border-b border-gray-200 p-2 pl-4 pr-6 flex items-center justify-between sticky top-0 z-20">
      <div className="flex items-center gap-2">
        <DriveIcon className="w-8 h-8 text-blue-600"/>
        <h1 className="text-2xl font-semibold text-gray-700">Javeed Drive</h1>
      </div>
      <div className="relative w-full max-w-lg">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <SearchIcon className="h-5 w-5 text-gray-400" />
        </div>
        <input
          type="text"
          placeholder="Search in Drive"
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full pl-10 pr-4 py-2 bg-gray-100 rounded-full border border-transparent focus:bg-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all duration-300"
        />
      </div>
    </header>
  );
};

export default Header;