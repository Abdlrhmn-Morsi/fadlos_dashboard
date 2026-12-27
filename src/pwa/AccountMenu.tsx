import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react';
import { Link } from 'react-router-dom';
import { Download, UserRound, Check, Languages, Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import InstallHelp from './InstallHelp';
import { installSnapshot, promptInstall, subscribeInstall } from './install';
import { useLanguage } from '../contexts/LanguageContext';
import { useTheme } from '../contexts/ThemeContext';

export default function AccountMenu({ children }: { children: ReactNode }) {
    const { t } = useTranslation('dashboard');
    const state = useSyncExternalStore(subscribeInstall, installSnapshot, installSnapshot);
    const [help, setHelp] = useState(false);
    const { language, toggleLanguage } = useLanguage();
    const { theme, toggleTheme } = useTheme();
    const install = async () => {
        if (!state.available || await promptInstall() === 'unavailable') {
            // Let the menu restore focus before the dialog captures it.
            requestAnimationFrame(() => setHelp(true));
        }
    };
    return <>
        <Menu as="div" className="dashboard-account-root">
            <MenuButton className="dashboard-account-trigger" aria-label={t('workspace.account')}>
                {children}
            </MenuButton>
            <MenuItems className="dashboard-account-menu">
                <MenuItem><Link to="/profile-settings"><UserRound size={18} aria-hidden="true" />{t('pwa.profile')}</Link></MenuItem>
                <MenuItem><button type="button" className="dashboard-account-mobile-item" onClick={toggleLanguage}><Languages size={18} aria-hidden="true" />{language === 'ar' ? 'English' : 'العربية'}</button></MenuItem>
                <MenuItem><button type="button" className="dashboard-account-mobile-item" onClick={toggleTheme}>{theme === 'light' ? <Moon size={18} aria-hidden="true" /> : <Sun size={18} aria-hidden="true" />}{t(theme === 'light' ? 'workspace.switchDark' : 'workspace.switchLight')}</button></MenuItem>
                <MenuItem disabled={state.installed || state.busy}>
                    <button type="button" onClick={() => { void install(); }}>
                        {state.installed ? <Check size={18} aria-hidden="true" /> : <Download size={18} aria-hidden="true" />}
                        {t(state.installed ? 'pwa.installed' : state.busy ? 'pwa.installing' : 'pwa.install')}
                    </button>
                </MenuItem>
            </MenuItems>
        </Menu>
        <InstallHelp isOpen={help} onClose={() => setHelp(false)} />
    </>;
}
