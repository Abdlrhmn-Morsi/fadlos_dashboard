import type { ReactNode } from 'react';
import { Check, ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../../contexts/LanguageContext';
import { orderProgress } from '../order-progress';
import DispatchReservationNotice from '../dispatch/DispatchReservationNotice';
export default function OrderProgress({
    status,
    canUpdate,
    updating,
    onStatus,
    hasAssignedDriver = false,
    canAssign = false,
    onAssign,
    preparationAction,
    dispatchReserved = false,
}: {
    status: string;
    canUpdate: boolean;
    updating: boolean;
    onStatus: (status: string) => void;
    hasAssignedDriver?: boolean;
    canAssign?: boolean;
    onAssign?: () => void;
    preparationAction?: ReactNode;
    dispatchReserved?: boolean;
}) {
    const { t } = useTranslation(['orders', 'dashboard', 'common']);
    const { isRTL } = useLanguage();
    const progress = orderProgress(status, hasAssignedDriver);
    return (
        <section
            className="workspace-panel order-progress-panel"
            aria-labelledby="order-progress-heading"
        >
            <header>
                <h2 id="order-progress-heading">{t('orderProgress')}</h2>
            </header>
            {status !== 'cancelled' && (
                <ol aria-label={t('orderProgress')}>
                    {progress.stages.map((stage, index) => (
                        <li
                            key={stage}
                            data-complete={index <= progress.current}
                            aria-current={
                                index === progress.current ? 'step' : undefined
                            }
                        >
                            <span aria-hidden="true">
                                {index <= progress.current ? (
                                    <Check size={12} />
                                ) : (
                                    index + 1
                                )}
                            </span>
                            <span>{t(`dashboard:status.${stage}`)}</span>
                        </li>
                    ))}
                </ol>
            )}
            <p>
                {t(`statusDesc.${status}`, {
                    defaultValue: t(`dashboard:status.${status}`),
                })}
            </p>
            {status === 'ready' && <p>{t('dispatch.pickupHelp')}</p>}
            {dispatchReserved && <DispatchReservationNotice canOpenDispatch={canAssign} />}
            {status === 'ready' && !hasAssignedDriver && !dispatchReserved && (
                <>
                    <p>{t('screens.assignDriverBeforeDispatch')}</p>
                    {canAssign && onAssign && (
                        <button
                            className="workspace-button workspace-button-primary"
                            type="button"
                            disabled={updating}
                            onClick={onAssign}
                        >
                            {t('assignDriver')}
                        </button>
                    )}
                </>
            )}
            {canUpdate && preparationAction}
            {canUpdate && progress.next && !(preparationAction && ['pending', 'confirmed'].includes(status)) && !['ready', 'out_for_delivery'].includes(status) && (
                <button
                    className="workspace-button workspace-button-primary"
                    type="button"
                    disabled={updating}
                    onClick={() => onStatus(progress.next!)}
                >
                    {updating
                        ? t('common:loading')
                        : t('screens.advanceTo', {
                              status: t(`dashboard:status.${progress.next}`),
                          })}
                    <ArrowRight
                        size={16}
                        className={isRTL ? 'rotate-180' : ''}
                        aria-hidden="true"
                    />
                </button>
            )}
        </section>
    );
}
