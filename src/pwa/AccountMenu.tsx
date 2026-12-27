import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react';
import { Link } from 'react-router-dom';
import { Download, UserRound, Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import WorkspaceDialog from '../components/ui/WorkspaceDialog';
import { installInstructions, installSnapshot, promptInstall, subscribeInstall } from './install';

export default function AccountMenu({ children }: { children: ReactNode }) {
    const { t } = useTranslation('dashboard');
    const state = useSyncExternalStore(subscribeInstall, installSnapshot, installSnapshot);
    const [help, setHelp] = useState(false);
    const kind = installInstructions(navigator.userAgent, navigator.maxTouchPoints);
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
                <MenuItem disabled={state.installed || state.busy}>
                    <button type="button" onClick={() => { void install(); }}>
                        {state.installed ? <Check size={18} aria-hidden="true" /> : <Download size={18} aria-hidden="true" />}
                        {t(state.installed ? 'pwa.installed' : state.busy ? 'pwa.installing' : 'pwa.install')}
                    </button>
                </MenuItem>
            </MenuItems>
        </Menu>
        <WorkspaceDialog focusClose isOpen={help} onClose={() => setHelp(false)} title={t('pwa.install')} width="440px">
            <div className="pwa-install-copy">
                <p>{t('pwa.intro')}</p>
                <ol className="pwa-install-steps">
                    {[1, 2, 3].map((step) => <li key={step}>{t(`pwa.${kind}${step}`)}</li>)}
                </ol>
                <p>{t('pwa.online')}</p>
                <p>{t('pwa.notifications')}</p>
            </div>
        </WorkspaceDialog>
    </>;
}
