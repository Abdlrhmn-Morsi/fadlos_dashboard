import { Link } from 'react-router-dom';
import { Package, ShieldCheck, UserMinus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import LoadingSkeleton from '../../../components/common/LoadingSkeleton';
import DriverResignationPanel from './DriverResignationPanel';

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
                return (
                    <article
                        key={driver.id}
                        className="workspace-panel driver-roster-card"
                    >
                        <header>
                            <div className="driver-roster-avatar">
                                {driver.deliveryProfile?.avatarUrl ? (
                                    <img
                                        src={driver.deliveryProfile.avatarUrl}
                                        alt=""
                                    />
                                ) : (
                                    <span>{driver.name?.charAt(0) || '—'}</span>
                                )}
                            </div>
                            <div className="driver-roster-identity">
                                <h3>
                                    <Link
                                        to={`/delivery-drivers/${driver.id}`}
                                        state={{ from }}
                                    >
                                        {driver.name ||
                                            t('drivers.unknown_driver')}
                                    </Link>
                                </h3>
                                {driver.username && (
                                    <p>
                                        <bdi>@{driver.username}</bdi>
                                    </p>
                                )}
                            </div>
                            {driver.deliveryProfile?.verificationStatus ===
                                'VERIFIED' && (
                                <ShieldCheck
                                    size={20}
                                    aria-label={t(
                                        'drivers.verification.verified',
                                    )}
                                />
                            )}
                        </header>
                        <div className="driver-roster-mode">
                            <span className="driver-state-pill">
                                {t(
                                    dedicated
                                        ? 'workflow.dedicated'
                                        : 'workflow.freelancer',
                                )}
                            </span>
                            <p>
                                {t(
                                    dedicated
                                        ? 'handover.salary'
                                        : 'handover.freelancerPay',
                                )}
                            </p>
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
                                <Package size={18} aria-hidden="true" />
                                <span>{t('common:fields.active_orders')}</span>
                                <strong>
                                    <bdi>
                                        {driver.activeDeliveriesCount || 0}
                                    </bdi>
                                </strong>
                                <span className="driver-state-pill">
                                    {t(
                                        driver.storeShiftEnabled !== false &&
                                            driver.deliveryProfile
                                                ?.isAvailableForWork &&
                                            driver.isAvailableForCurrentStore !==
                                                false
                                            ? 'handover.ready'
                                            : 'handover.paused',
                                    )}
                                </span>
                            </div>
                        )}
                        <footer>
                            <Link
                                className="workspace-button"
                                to={`/delivery-drivers/${driver.id}`}
                                state={{ from }}
                            >
                                {t('handover.viewProfile')}
                            </Link>
                            {canRemove && !driver.resignation && (
                                <button
                                    type="button"
                                    className="workspace-icon-button"
                                    disabled={pending}
                                    onClick={() => onRemove(driver.id)}
                                    aria-label={t('workflow.removeMembership')}
                                >
                                    <UserMinus size={18} />
                                </button>
                            )}
                        </footer>
                    </article>
                );
            })}
        </div>
    );
}
