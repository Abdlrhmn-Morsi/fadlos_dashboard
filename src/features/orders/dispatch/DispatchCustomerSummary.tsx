import { useState } from 'react';
import { Link } from 'react-router-dom';
import { UserRound, LockKeyhole } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { DispatchOrderTimeline } from './dispatch.api';

export default function DispatchCustomerSummary({ customer, canView, canOpenDetails = false, isRTL }: { customer: DispatchOrderTimeline['customer']; canView: boolean; canOpenDetails?: boolean; isRTL: boolean }) {
    const { t } = useTranslation('orders');
    const [failedAvatar, setFailedAvatar] = useState<string | null>(null);
    if (!canView) return <div className="dispatch-order-customer dispatch-customer-restricted" dir={isRTL ? 'rtl' : 'ltr'}><LockKeyhole size={15} aria-hidden="true" /><span>{t('timeline.customerRestricted')}</span></div>;
    const initials = customer?.name?.trim().split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]).join('').toUpperCase();
    const name = customer?.name || t('timeline.customerUnavailable');
    const identity = <><span className="dispatch-customer-avatar" aria-hidden="true">{customer?.avatarUrl && customer.avatarUrl !== failedAvatar ? <img src={customer.avatarUrl} alt="" onError={() => setFailedAvatar(customer.avatarUrl!)} /> : initials || <UserRound size={16} />}</span><strong>{name}</strong></>;
    return <div className="dispatch-order-customer" dir={isRTL ? 'rtl' : 'ltr'}>
        {canOpenDetails && customer?.id ? <Link className="dispatch-customer-profile dispatch-identity-link" to={`/clients/${encodeURIComponent(customer.id)}`} aria-label={t('timeline.viewCustomerDetails', { name })}>{identity}</Link> : <div className="dispatch-customer-profile">{identity}</div>}
    </div>;
}
