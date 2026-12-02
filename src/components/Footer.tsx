import React from "react";
import { version as appVersion } from "../../package.json";

// Footer discreto in basso a ogni pagina (layout flex in App: main flex-1, footer in coda).
// Stesso surface traslucido della nav (design system PR8/PR9), testo xs muted, centrato.
// Contenuto: © anno | v{versione da package.json} | Faber04 (link a faber04.com)
export const Footer: React.FC = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-white/60 dark:border-white/10 bg-white/40 dark:bg-gray-900/30 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-center flex-wrap gap-x-2 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
        <span>Finance Analyzer</span>
        <span className="font-medium">[ v{appVersion} ]</span>
        <span aria-hidden="true" className="text-gray-300 dark:text-gray-600">|</span>
        powered by<a
          href="https://www.faber04.com"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-primary-700 hover:text-primary-800 dark:text-primary-400 dark:hover:text-primary-300 transition-colors"
        >
          Faber04
        </a>
         <span aria-hidden="true" className="text-gray-300 dark:text-gray-600">|</span>
         <span>© {year}</span>
      </div>
    </footer>
  );
};
