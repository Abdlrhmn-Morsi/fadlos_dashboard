import { useTranslation } from 'react-i18next';
import WorkspaceDialog from '../components/ui/WorkspaceDialog';
import { installInstructions } from './install';

export default function InstallHelp({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
    const { t } = useTranslation('dashboard');
    const kind = installInstructions(navigator.userAgent, navigator.maxTouchPoints);
    return <WorkspaceDialog focusClose isOpen={isOpen} onClose={onClose} title={t('pwa.install')} width="440px">
        <div className="pwa-install-copy">
            <p>{t('pwa.intro')}</p>
            <ol className="pwa-install-steps">
                {[1, 2, 3].map(step => <li key={step}>{t(`pwa.${kind}${step}`)}</li>)}
            </ol>
            <p>{t('pwa.online')}</p>
            <p>{t('pwa.notifications')}</p>
        </div>
    </WorkspaceDialog>;
}
