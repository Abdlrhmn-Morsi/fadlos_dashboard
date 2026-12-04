import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../../contexts/AuthContext';
import { AdminPermissions } from '../../../types/admin-permissions';
import { Permissions } from '../../../types/permissions';
import hostImage from '../../../assets/dashboard/hospitality-host.webp';

export default function HospitalityBanner({
    admin = false,
}: {
    admin?: boolean;
}) {
    const { t } = useTranslation('dashboard');
    const { hasPermission, hasAdminPermission } = useAuth();
    const getAction = () => {
        if (admin) {
            return hasAdminPermission(AdminPermissions.STORES_VIEW)
                ? { to: '/stores', label: 'viewBusinesses' }
                : null;
        }
        if (
            hasPermission(Permissions.STORE_VIEW) ||
            hasPermission(Permissions.STORE_UPDATE)
        ) {
            return { to: '/store-settings', label: 'manageBusiness' };
        }
        if (
            hasPermission(Permissions.ORDERS_VIEW) ||
            hasPermission(Permissions.ORDERS_UPDATE)
        ) {
            return { to: '/orders', label: 'openOrders' };
        }
        if (
            hasPermission(Permissions.PRODUCTS_VIEW) ||
            hasPermission(Permissions.PRODUCTS_CREATE) ||
            hasPermission(Permissions.PRODUCTS_UPDATE)
        ) {
            return { to: '/products', label: 'viewCatalogue' };
        }
        return null;
    };
    const action = getAction();

    return (
        <section
            className="dashboard-hospitality-banner"
            aria-labelledby="hospitality-banner-title"
        >
            <div className="dashboard-hospitality-copy">
                <p className="dashboard-hospitality-eyebrow">
                    {t('hospitalityBanner.eyebrow')}
                </p>
                <h2 id="hospitality-banner-title">
                    {t('hospitalityBanner.title')}{' '}
                    <span>{t('hospitalityBanner.highlight')}</span>
                </h2>
                <p className="dashboard-hospitality-description">
                    {t(
                        admin
                            ? 'hospitalityBanner.adminDescription'
                            : 'hospitalityBanner.description',
                    )}
                </p>
                {action && (
                    <Link
                        to={action.to}
                        className="dashboard-hospitality-action"
                    >
                        <span>{t(`hospitalityBanner.${action.label}`)}</span>
                        <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                )}
            </div>
            <div className="dashboard-hospitality-art">
                <img
                    src={hostImage}
                    alt={t('hospitalityBanner.imageAlt')}
                    width={960}
                    height={720}
                    decoding="async"
                />
            </div>
        </section>
    );
}
