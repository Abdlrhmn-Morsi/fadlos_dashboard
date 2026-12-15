import { BadgeCheck, Clock, Phone, UserMinus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { ImageWithFallback } from '../../../components/common/ImageWithFallback';
import { OrderStatus } from '../../../types/order-status';

type Snapshot = { name?: string; phone?: string; avatarUrl?: string };
type Driver = Snapshot & {
    isDeleted?: boolean; verificationStatus?: string;
    deliveryProfile?: { avatarUrl?: string; profile?: { user?: { phone?: string; deletedAt?: string | null } } };
};

/** Order snapshots remain authoritative after profile edits or account closure. */
export default function OrderDriverIdentity({ driver, snapshot, orderStatus }: {
    driver: Driver; snapshot?: Snapshot | null; orderStatus: OrderStatus;
}) {
    const { t } = useTranslation('orders');
    const deleted = driver.isDeleted === true || Boolean(driver.deliveryProfile?.profile?.user?.deletedAt);
    const name = snapshot?.name ?? driver.name ?? '?';
    const avatar = snapshot?.avatarUrl ?? driver.avatarUrl ?? driver.deliveryProfile?.avatarUrl;
    const phone = snapshot?.phone ?? driver.phone ?? driver.deliveryProfile?.profile?.user?.phone;
    const busy = orderStatus === OrderStatus.DRIVER_ASSIGNED || orderStatus === OrderStatus.OUT_FOR_DELIVERY;
    const verified = driver.verificationStatus === 'VERIFIED';
    return <div className="flex items-center gap-4 mb-4">
        <div className={clsx('w-16 h-16 rounded-2xl overflow-hidden flex-shrink-0 flex items-center justify-center font-semibold text-2xl shadow-inner border-2',
            !deleted && verified ? 'bg-primary/5 border-primary/20 dark:bg-primary dark:border-primary/20 text-primary' : 'bg-slate-100 border-slate-200 dark:bg-slate-800 dark:border-slate-700 text-slate-500')}>
            {avatar ? <ImageWithFallback src={avatar} alt={name} className="w-full h-full object-cover" /> : name.charAt(0)}
        </div>
        <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
                <p className="font-semibold text-lg text-slate-900 dark:text-white break-words">{name}</p>
                {deleted ? <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    <UserMinus size={13} aria-hidden="true" />{t('deletedDriverAccount')}
                </span> : driver.verificationStatus && <span className={clsx('flex items-center gap-0.5 text-[11px] font-semibold px-2 py-0.5 rounded-lg whitespace-nowrap', verified ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400')}>
                    {verified ? <BadgeCheck size={11} aria-hidden="true" /> : <Clock size={11} aria-hidden="true" />}
                    {t(`common:verificationStatuses.${driver.verificationStatus}`, driver.verificationStatus)}
                </span>}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                {!deleted && <span className="flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-400 font-semibold">
                    <span aria-hidden="true" className={clsx('w-2.5 h-2.5 rounded-full ring-4', busy ? 'bg-amber-500 ring-amber-500/20' : 'bg-emerald-500 ring-emerald-500/20')} />
                    {t(busy ? 'common:driver_status.busy' : 'common:driver_status.available')}
                </span>}
                {phone && <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-slate-400">
                    <Phone size={14} aria-hidden="true" /><bdi dir="ltr">{phone}</bdi>
                </span>}
            </div>
        </div>
    </div>;
}
