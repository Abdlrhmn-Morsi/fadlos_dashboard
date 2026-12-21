import { CheckCircle, PauseCircle, Package } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ResignationOverview } from './DriverResignationPanel';

export default function DriverAssignmentStatus({
    dedicated,
    shiftEnabled,
    ready,
    busy,
    activeOrders,
    resignation,
    canManage,
    pending,
    onToggleShift,
}: {
    dedicated: boolean;
    shiftEnabled: boolean;
    ready: boolean;
    busy: boolean;
    activeOrders: number;
    resignation?: ResignationOverview | null;
    canManage: boolean;
    pending: boolean;
    onToggleShift: () => void;
}) {
    const { t } = useTranslation('delivery');
    const handover = resignation && resignation.phase !== 'NOTICE';
    return (
        <div className="driver-assignment-status">
            {dedicated && (
                <div className="driver-status-line">
                    <div>
                        <strong>{t('handover.storeShift')}</strong>
                        <p>{t('handover.storeShiftHelp')}</p>
                    </div>
                    <button
                        type="button"
                        role="switch"
                        aria-checked={shiftEnabled}
                        aria-label={t('handover.storeShift')}
                        disabled={!canManage || pending || !!handover}
                        onClick={onToggleShift}
                        className="driver-switch"
                    >
                        <span />
                    </button>
                </div>
            )}
            <div className="driver-status-line">
                <div>
                    <strong>{t('handover.driverReadiness')}</strong>
                    <p>{t('handover.driverReadinessHelp')}</p>
                </div>
                <span className="driver-state-pill" data-ready={ready}>
                    {ready ? (
                        <CheckCircle size={15} aria-hidden="true" />
                    ) : (
                        <PauseCircle size={15} aria-hidden="true" />
                    )}
                    <span>
                        {t(ready ? 'handover.ready' : 'handover.paused')}
                    </span>
                </span>
            </div>
            <div className="driver-status-line">
                <div>
                    <strong>{t('handover.deliveries')}</strong>
                    <p>{t('handover.capacityHelp')}</p>
                </div>
                <span className="driver-state-pill">
                    <Package size={15} aria-hidden="true" />
                    <bdi>{activeOrders}</bdi>
                    {t(
                        busy || activeOrders > 0
                            ? 'handover.activeWork'
                            : 'handover.noDeliveries',
                    )}
                </span>
            </div>
            {handover && (
                <p role="status" className="driver-inline-notice">
                    {t('handover.assignmentsStopped')}
                </p>
            )}
        </div>
    );
}
