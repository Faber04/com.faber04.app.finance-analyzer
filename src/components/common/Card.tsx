import type { ICardProps } from '@/types';
import React from 'react';


export const Card: React.FC<ICardProps> = ({ children, className = '', title, subtitle }) => {
  return (
    <div className={`glass p-6 transition-colors duration-200 ${className}`}>
      {(title || subtitle) && (
        <div className="mb-4">
          {title && <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100">{title}</h3>}
          {subtitle && <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{subtitle}</p>}
        </div>
      )}
      {children}
    </div>
  );
};
