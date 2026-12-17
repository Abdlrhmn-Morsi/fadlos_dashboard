import { Shield, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function DriverVerificationBadge({ status }: { status?: unknown }) {
    const { t } = useTranslation('delivery');
    const verified = status === 'VERIFIED';
    const known = verified || status === 'UNDER_REVIEW' || status === 'REJECTED';
    const label = verified ? 'verified' : known ? 'not_verified' : 'unavailable';
    const Icon = verified ? ShieldCheck : Shield;
    const detail = status === 'UNDER_REVIEW' ? 'under_review' : status === 'REJECTED' ? 'rejected' : label;
    return (
        <span className="driver-verification-badge" data-state={label} title={t(`drivers.verification.${detail}`)}>
            <Icon size={15} aria-hidden="true" />
            {t(`drivers.verification.${label}`)}
        </span>
    );
}
