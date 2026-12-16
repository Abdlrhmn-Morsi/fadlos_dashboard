import { CheckCircle, Clock, Package, Wallet } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../../contexts/LanguageContext';

export interface ResignationOverview {
    phase: 'NOTICE' | 'HANDOVER' | 'COMPLETED';
    requestedAt: string;
    deadline: string;
    approvedAt: string | null;
    activeOrders: number;
    unsettledCashCount: number;
}
export default function DriverResignationPanel({
    resignation,
    reason,
    onApprove,
    busy = false,
    headingLevel = 3,
}: {
    headingLevel?: 2 | 3;
    resignation: ResignationOverview;
    reason?: string;
    onApprove?: () => void;
    busy?: boolean;
}) {
    const { t } = useTranslation('delivery');
    const { isRTL } = useLanguage();
    const date = (value: string) =>
        new Date(value).toLocaleString(isRTL ? 'ar-EG' : 'en-GB', {
            numberingSystem: 'latn',
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
        });
    const Heading = headingLevel === 2 ? 'h2' : 'h3';
    return (
        <section className="driver-handover" aria-label={t('handover.title')}>
            <div className="driver-handover-heading">
                <div>
                    <span className="driver-eyebrow">
                        {t('handover.title')}
                    </span>
                    <Heading>
                        {t(`handover.${resignation.phase.toLowerCase()}`)}
                    </Heading>
                </div>
                <Clock size={20} aria-hidden="true" />
            </div>
            <ol className="driver-steps" aria-label={t('handover.progress')}>
                {['requested', 'approved', 'finished'].map((key, index) => (
                    <li
                        key={key}
                        data-complete={
                            index === 0 ||
                            (index === 1 && resignation.phase !== 'NOTICE') ||
                            resignation.phase === 'COMPLETED'
                        }
                    >
                        <span aria-hidden="true">{index + 1}</span>
                        {t(`handover.${key}`)}
                    </li>
                ))}
            </ol>
            <p>
                {t(
                    resignation.phase === 'NOTICE'
                        ? 'handover.noticeHelp'
                        : 'handover.handoverHelp',
                )}
            </p>
            <dl className="driver-handover-dates">
                <div>
                    <dt>{t('handover.requested')}</dt>
                    <dd>
                        <bdi>{date(resignation.requestedAt)}</bdi>
                    </dd>
                </div>
                <div>
                    <dt>
                        {t(
                            resignation.approvedAt
                                ? 'handover.approvedAt'
                                : 'handover.deadline',
                        )}
                    </dt>
                    <dd>
                        <bdi>
                            {date(
                                resignation.approvedAt || resignation.deadline,
                            )}
                        </bdi>
                    </dd>
                </div>
            </dl>
            <ul className="driver-checklist">
                <li>
                    <Package size={17} aria-hidden="true" />
                    <span>{t('handover.orders')}</span>
                    <strong>
                        <bdi>{resignation.activeOrders}</bdi>
                    </strong>
                    {resignation.activeOrders === 0 && (
                        <CheckCircle
                            size={17}
                            aria-label={t('handover.cleared')}
                        />
                    )}
                </li>
                <li>
                    <Wallet size={17} aria-hidden="true" />
                    <span>{t('handover.cash')}</span>
                    <strong>
                        <bdi>{resignation.unsettledCashCount}</bdi>
                    </strong>
                    {resignation.unsettledCashCount === 0 && (
                        <CheckCircle
                            size={17}
                            aria-label={t('handover.cleared')}
                        />
                    )}
                </li>
            </ul>
            {reason && <p className="driver-request-reason">{reason}</p>}
            {resignation.phase === 'NOTICE' && onApprove && (
                <button
                    type="button"
                    className="workspace-button driver-primary-action"
                    disabled={busy}
                    onClick={onApprove}
                >
                    {t('handover.approveEarly')}
                </button>
            )}
            <p className="driver-footnote">{t('handover.historySafe')}</p>
        </section>
    );
}
