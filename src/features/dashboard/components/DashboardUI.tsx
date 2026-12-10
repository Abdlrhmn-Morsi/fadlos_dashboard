import { useEffect, useState, type ReactNode } from 'react';
import { CalendarDays, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../../contexts/AuthContext';

export function DashboardHeading({
    admin = false,
    action,
}: {
    admin?: boolean;
    action?: ReactNode;
}) {
    const { t, i18n } = useTranslation('dashboard');
    const { user } = useAuth();
    const [now, setNow] = useState(() => new Date());
    useEffect(() => {
        const refresh = () => setNow(new Date());
        const onVisibility = () => {
            if (!document.hidden) refresh();
        };
        const interval = window.setInterval(refresh, 60_000);
        window.addEventListener('focus', refresh);
        document.addEventListener('visibilitychange', onVisibility);
        return () => {
            window.clearInterval(interval);
            window.removeEventListener('focus', refresh);
            document.removeEventListener('visibilitychange', onVisibility);
        };
    }, []);
    const hour = now.getHours();
    const greeting =
        hour >= 5 && hour < 12
            ? 'goodMorning'
            : hour >= 12 && hour < 18
              ? 'goodAfternoon'
              : 'goodEvening';
    return (
        <div className="dashboard-heading">
            <div>
                <p className="dashboard-eyebrow">
                    {t(admin ? 'workspace.platform' : 'workspace.store')}
                </p>
                <h1>
                    {t(`workspace.${greeting}`, {
                        name:
                            user?.name?.split(' ')[0] ||
                            user?.username ||
                            t('workspace.there'),
                    })}
                </h1>
                <p className="dashboard-description">
                    {t(admin ? 'workspace.adminIntro' : 'workspace.storeIntro')}
                </p>
            </div>
            <div className="dashboard-heading-actions">
                <span className="dashboard-date">
                    <CalendarDays size={15} />
                    {now.toLocaleDateString(i18n.language, {
                        numberingSystem: 'latn',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                    })}
                </span>
                {action}
            </div>
        </div>
    );
}

export function Metric({
    title,
    value,
    icon: Icon,
    detail,
}: {
    title: string;
    value: ReactNode;
    icon: LucideIcon;
    detail?: ReactNode;
}) {
    return (
        <div className="dashboard-panel dashboard-metric">
            <div className="dashboard-metric-label">
                <span>{title}</span>
                <Icon size={18} strokeWidth={1.7} />
            </div>
            <p className="dashboard-metric-value">{value}</p>
            {detail && <p className="dashboard-metric-detail">{detail}</p>}
        </div>
    );
}

export function PanelHeading({
    title,
    description,
    action,
}: {
    title: string;
    description?: string;
    action?: ReactNode;
}) {
    return (
        <div className="dashboard-panel-heading">
            <div>
                <h2>{title}</h2>
                {description && <p>{description}</p>}
            </div>
            {action}
        </div>
    );
}
