import { UserRound, Phone, LockKeyhole } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { DispatchOrderTimeline } from './dispatch.api';

export default function DispatchCustomerSummary({ customer, canView, isRTL }: { customer: DispatchOrderTimeline['customer']; canView: boolean; isRTL: boolean }) {
    const { t } = useTranslation('orders');
    if (!canView) return <div className="dispatch-order-customer dispatch-customer-restricted" dir={isRTL ? 'rtl' : 'ltr'}><LockKeyhole size={15} aria-hidden="true" /><span>{t('timeline.customerRestricted')}</span></div>;
    const initials = customer?.name?.trim().split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]).join('').toUpperCase();
    const phone = customer?.phone?.replace(/[^\d+]/g, '');
    return <div className="dispatch-order-customer" dir={isRTL ? 'rtl' : 'ltr'}>
        <span className="dispatch-customer-avatar" aria-hidden="true">{initials || <UserRound size={16} />}</span>
        <div><strong>{customer?.name || t('timeline.customerUnavailable')}</strong>{customer?.phone && (phone ? <a href={`tel:${phone}`}><Phone size={12} aria-hidden="true" /><bdi>{customer.phone}</bdi></a> : <span>{customer.phone}</span>)}</div>
    </div>;
}
