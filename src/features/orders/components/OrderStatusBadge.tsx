import {
    Clock,
    CheckCircle2,
    Package,
    Truck,
    XCircle,
    Undo2,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
export default function OrderStatusBadge({ status }: { status: string }) {
    const { t } = useTranslation('dashboard');
    const Icon =
        status === 'pending'
            ? Clock
            : status === 'cancelled'
              ? XCircle
              : status === 'returned'
                ? Undo2
                : status === 'out_for_delivery'
                  ? Truck
                  : status === 'delivered'
                    ? CheckCircle2
                    : Package;
    return (
        <span className="order-status-badge" data-status={status}>
            <Icon size={14} aria-hidden="true" />
            {t(`status.${status}`, {
                defaultValue: status.replaceAll('_', ' '),
            })}
        </span>
    );
}
