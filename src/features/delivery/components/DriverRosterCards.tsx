import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, CirclePause, Package, Truck, UserMinus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import LoadingSkeleton from '../../../components/common/LoadingSkeleton';
import DriverResignationPanel from './DriverResignationPanel';
import DriverVerificationBadge from './DriverVerificationBadge';

function DriverAvatar({ name, src }: { name: string; src?: string }) {
    const [failed, setFailed] = useState<string>();
    const initials = name.trim().split(/\s+/).slice(0, 2)
        .map((word) => Array.from(word)[0]).join('').toLocaleUpperCase();
    return (
        <span className="driver-roster-avatar" aria-hidden="true">
            {src && src !== failed ? (
                <img src={src} alt="" loading="lazy" onError={() => setFailed(src)} />
            ) : <span>{initials || '—'}</span>}
        </span>
    );
}

export default function DriverRosterCards({
    drivers,
    loading,
    canManage,
    canRemove = false,
    from,
    onRemove,
    onApprove,
    pending,
}: {
    drivers: any[];
    loading: boolean;
    canManage: boolean;
    canRemove?: boolean;
    from: string;
    pending: boolean;
    onRemove: (id: string) => void;
    onApprove: (id: string) => void;
}) {
    const { t } = useTranslation(['delivery', 'common']);
    if (loading) return <LoadingSkeleton />;
    if (!drivers.length)
        return (
            <div className="driver-roster-empty" role="status">
                <Package size={28} aria-hidden="true" />
                <p>{t('common:no_results')}</p>
            </div>
        );
    return (
        <div className="driver-roster-grid">
            {drivers.map((driver) => {
                const dedicated =
                    driver.deliveryProfile?.driverType === 'STORE_DRIVER';
                const name = driver.name || t('drivers.unknown_driver');
                const ready = driver.storeShiftEnabled !== false &&
                    driver.deliveryProfile?.isAvailableForWork &&
                    driver.isAvailableForCurrentStore !== false;
                const StatusIcon = ready ? CheckCircle2 : CirclePause;
                return (
                    <article
                        key={driver.id}
                        className="workspace-panel driver-roster-card"
                    >
                        <header className="driver-roster-heading">
                            <DriverAvatar name={name} src={driver.deliveryProfile?.avatarUrl} />
                            <div className="driver-roster-identity">
                                <h3>
                                    <Link
                                        className="driver-roster-link"
                                        to={`/delivery-drivers/${driver.id}`}
                                        state={{ from }}
                                        aria-label={`${t('handover.viewProfile')} · ${name}`}
                                    >
                                        {name}
                                    </Link>
                                </h3>
                                {driver.username && <p><bdi>@{driver.username}</bdi></p>}
                            </div>
                        </header>
                        <div className="driver-roster-badges">
                            <span className="driver-state-pill driver-roster-mode">
                                <Truck size={14} aria-hidden="true" />
                                {t(dedicated ? 'workflow.dedicated' : 'workflow.freelancer')}
                            </span>
                            <DriverVerificationBadge status={driver.deliveryProfile?.verificationStatus} />
                        </div>
                        {driver.resignation ? (
                            <DriverResignationPanel
                                resignation={driver.resignation}
                                reason={driver.resignationReason}
                                busy={pending}
                                onApprove={
                                    canManage
                                        ? () => onApprove(driver.id)
                                        : undefined
                                }
                            />
                        ) : (
                            <div className="driver-roster-work">
                                <div className="driver-roster-orders">
                                    <Package size={18} aria-hidden="true" />
                                    <span>{t('common:fields.active_orders')}</span>
                                    <strong><bdi>{driver.activeDeliveriesCount || 0}</bdi></strong>
                                </div>
                                <span className="driver-roster-availability" data-ready={Boolean(ready)}>
                                    <StatusIcon size={15} aria-hidden="true" />
                                    {t(ready ? 'handover.ready' : 'handover.paused')}
                                </span>
                            </div>
                        )}
                        <footer className="driver-roster-footer">
                            <span className="driver-roster-open" aria-hidden="true">
                                {t('handover.viewProfile')}
                                <ArrowRight size={16} />
                            </span>
                            {canRemove && !driver.resignation && (
                                <button
                                    type="button"
                                    className="workspace-icon-button driver-roster-remove"
                                    disabled={pending}
                                    onClick={() => onRemove(driver.id)}
                                    aria-label={t('drivers.remove_title')}
                                >
                                    <UserMinus size={18} aria-hidden="true" />
                                </button>
                            )}
                        </footer>
                    </article>
                );
            })}
        </div>
    );
}
