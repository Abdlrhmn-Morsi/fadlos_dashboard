import React from 'react';
import { useTranslation } from 'react-i18next';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';

const ThemeToggle: React.FC<{ className?: string }> = ({ className = '' }) => {
    const { theme, toggleTheme } = useTheme();
    const { t } = useTranslation('dashboard');

    return (
        <button
            onClick={toggleTheme}
            className={`flex items-center justify-center w-10 h-10 rounded-none text-slate-600 hover:bg-slate-50 hover:text-primary transition-all dark:text-slate-300 dark:hover:bg-slate-800 ${className}`}
            aria-label={t(
                theme === 'light'
                    ? 'workspace.switchDark'
                    : 'workspace.switchLight',
            )}
            title={t(
                theme === 'light'
                    ? 'workspace.switchDark'
                    : 'workspace.switchLight',
            )}
        >
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
        </button>
    );
};

export default ThemeToggle;
