import { Link, Navigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import AuthLayout from '../../auth/AuthLayout';
import { AuthMessage } from '../../auth/AuthUI';
import { getPortal } from '../../../portal';
import { checkoutIdFromSearch } from '../checkout-link';

function BusinessCheckoutReturn() {
    const { t } = useTranslation('subscriptions');
    const { search } = useLocation();
    const checkoutId = checkoutIdFromSearch(search);
    // Browser return parameters are informational. Only the authenticated backend confirms payment.
    return (
        <AuthLayout
            title={t('checkoutLink.title')}
            description={t('checkoutLink.description')}
        >
            {checkoutId ? (
                <p
                    role="status"
                    className="text-sm leading-relaxed text-[var(--dash-muted)]"
                >
                    {t('checkoutLink.instruction')}
                </p>
            ) : (
                <AuthMessage>{t('checkoutLink.invalid')}</AuthMessage>
            )}
            <Link
                to={
                    checkoutId
                        ? `/subscription?checkoutId=${encodeURIComponent(checkoutId)}`
                        : '/subscription'
                }
                className="auth-submit mt-6"
            >
                {t('checkoutLink.return')}
            </Link>
        </AuthLayout>
    );
}

export default function CheckoutLinkPage() {
    return getPortal() === 'business' ? (
        <BusinessCheckoutReturn />
    ) : (
        <Navigate to="/login" replace />
    );
}
