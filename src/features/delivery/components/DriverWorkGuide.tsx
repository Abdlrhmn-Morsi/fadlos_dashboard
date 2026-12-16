import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getDriverWorkPolicy, DriverWorkPolicy } from '../api/work-policy.api';

export default function DriverWorkGuide() {
    const { t } = useTranslation('delivery');
    const [policy, setPolicy] = useState<DriverWorkPolicy | null>(null);
    useEffect(() => {
        let active = true;
        let version = 0;
        const refresh = () => {
            const current = ++version;
            getDriverWorkPolicy()
                .then((value) => {
                    if (active && current === version) setPolicy(value);
                })
                .catch(() => {
                    if (active && current === version) setPolicy(null);
                });
        };
        refresh();
        window.addEventListener('focus', refresh);
        return () => {
            active = false;
            window.removeEventListener('focus', refresh);
        };
    }, []);
    return (
        <details className="workspace-panel p-4 driver-work-guide">
            <summary className="cursor-pointer min-h-11 content-center font-semibold">
                {t('workflow.guideTitle')}
            </summary>
            <dl className="grid gap-4 sm:grid-cols-2 mt-4">
                <div>
                    <dt className="font-semibold">
                        {t('workflow.freelancer')}
                    </dt>
                    <dd className="mt-1 text-sm text-[var(--work-muted)]">
                        {policy
                            ? t('workflow.freelancerGuide', {
                                  limit: policy.maxStoresPerFreelancer,
                              })
                            : t('workflow.freelancerGuideUnknown')}
                    </dd>
                </div>
                <div>
                    <dt className="font-semibold">{t('workflow.dedicated')}</dt>
                    <dd className="mt-1 text-sm text-[var(--work-muted)]">
                        {t('workflow.dedicatedGuide')}
                    </dd>
                </div>
            </dl>
            <ol className="mt-4 space-y-2 list-decimal ps-5 text-sm text-[var(--work-muted)]">
                <li>{t('workflow.hireGuide')}</li>
                <li>{t('workflow.convertGuide')}</li>
                <li>{t('workflow.exitGuide')}</li>
            </ol>
        </details>
    );
}
