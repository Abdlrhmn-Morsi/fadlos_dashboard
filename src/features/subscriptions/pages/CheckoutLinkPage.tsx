import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import AuthLayout from '../../auth/AuthLayout';
import { AuthMessage } from '../../auth/AuthUI';
import { initializePaddle } from '../../../hooks/usePaddle';
import { getPortal } from '../../../portal';
import { checkoutTransactionFromSearch } from '../checkout-link';

function BusinessCheckoutLink() {
    const { t } = useTranslation('subscriptions');
    const { search } = useLocation();
    const transactionId = checkoutTransactionFromSearch(search);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        if (!transactionId) return;
        let mounted = true;
        // Paddle.js opens the original _ptxn link on initialization. This page
        // deliberately requires no application session or business API reads.
        initializePaddle().catch(() => {
            if (mounted) setFailed(true);
        });
        return () => { mounted = false; };
    }, [transactionId]);

    return (
        <AuthLayout title={t('checkoutLink.title')} description={t('checkoutLink.description')}>
            {failed || !transactionId ? (
                <AuthMessage>{t(failed ? 'checkoutLink.unavailable' : 'checkoutLink.invalid')}</AuthMessage>
            ) : (
                <p role="status" className="text-sm leading-relaxed text-[var(--dash-muted)]">
                    {t('checkoutLink.instruction')}
                </p>
            )}
            <Link to="/subscription" className="auth-submit mt-6">
                {t('checkoutLink.return')}
            </Link>
        </AuthLayout>
    );
}

export default function CheckoutLinkPage() {
    return getPortal() === 'business'
        ? <BusinessCheckoutLink />
        : <Navigate to="/login" replace />;
}
