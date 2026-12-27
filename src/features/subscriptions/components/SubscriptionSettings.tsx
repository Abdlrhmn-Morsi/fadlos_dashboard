import { formatTimestamp } from '../../../utils/time-format';
import LoadingSkeleton from '../../../components/common/LoadingSkeleton';
import SubscriptionPlanCard from './SubscriptionPlanCard';
import PlanComparison from './PlanComparison';
import PlanTierLabel from './PlanTierLabel';
import '../../../styles/plans.css';
import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
    getPlans,
    getMySubscriptionUsage,
    Plan,
    SubscriptionUsage,
    createCheckoutSession,
    cancelSubscription,
    syncSubscription,
    confirmCheckout,
} from '../api/subscriptions.api';
import { Shield, Clock, RefreshCw, AlertTriangle, Ticket } from 'lucide-react';
import { toast } from '../../../utils/toast';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import Modal from '../../../components/common/Modal';
import CountdownTimer from '../../../components/common/CountdownTimer';
import { useLocation, useNavigate } from 'react-router-dom';
import {
    checkoutIdFromSearch,
    paytabsCheckoutUrl,
    readPendingCheckout,
    rememberCheckout,
    clearPendingCheckout,
} from '../checkout-link';
import { useLanguage } from '../../../contexts/LanguageContext';
import { useAuth } from '../../../contexts/AuthContext';
import { subscriptionAction } from '../api/subscription-policy';
import { redeemSubscriptionCode } from '../../subscriptions-admin/api/subscription-codes.api';

const SubscriptionSettings = () => {
    const { t } = useTranslation(['common', 'stores', 'subscriptions']);
    const { isRTL } = useLanguage();
    const { user, refreshProfile } = useAuth();
    const storeId = user?.storeId || user?.store?.id;
    const { search } = useLocation();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [plans, setPlans] = useState<Plan[]>([]);
    const [usage, setUsage] = useState<SubscriptionUsage | null>(null);
    const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>(
        'monthly',
    );
    const [processingId, setProcessingId] = useState<string | null>(null);
    const [syncLoading, setSyncLoading] = useState(false);
    const [cancelModalOpen, setCancelModalOpen] = useState(false);
    const [checkoutId, setCheckoutId] = useState<string | null>(null);
    const [confirmingCheckout, setConfirmingCheckout] = useState(false);
    const confirmationRef = useRef<Promise<void> | null>(null);
    const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null);
    const [autoRenew, setAutoRenew] = useState(false);

    const refreshCheckout = useCallback(
        (id: string): Promise<void> => {
            if (confirmationRef.current) return confirmationRef.current;
            setCheckoutId(id);
            setConfirmingCheckout(true);
            const confirmation = (async () => {
                try {
                    const result = await confirmCheckout(id);
                    setUsage(result.usage);
                    await refreshProfile();
                    if (result.confirmed) {
                        if (storeId) clearPendingCheckout(storeId, id);
                        setCheckoutId(null);
                        setCheckoutUrl(null);
                        if (checkoutIdFromSearch(search))
                            navigate('/subscription', { replace: true });
                        toast.success(t('subscriptions:syncSuccess'));
                    } else {
                        if (
                            result.checkout?.status === 'ready' &&
                            result.checkout.checkoutUrl
                        ) {
                            setCheckoutUrl(
                                paytabsCheckoutUrl(result.checkout.checkoutUrl),
                            );
                        }
                        toast.error(t('subscriptions:reconcileError'));
                    }
                } catch (error) {
                    const status = (error as { response?: { status?: number } })
                        ?.response?.status;
                    if (status === 403 || status === 404 || status === 409) {
                        if (storeId) clearPendingCheckout(storeId, id);
                        setCheckoutId(null);
                        setCheckoutUrl(null);
                        if (checkoutIdFromSearch(search))
                            navigate('/subscription', { replace: true });
                    }
                    console.error('Checkout confirmation failed:', error);
                    toast.error(t('subscriptions:reconcileError'));
                } finally {
                    setConfirmingCheckout(false);
                    confirmationRef.current = null;
                }
            })();
            confirmationRef.current = confirmation;
            return confirmation;
        },
        [navigate, refreshProfile, search, storeId, t],
    );

    // Redeem Code State
    const [redeemModalOpen, setRedeemModalOpen] = useState(false);
    const [redeemCodeValue, setRedeemCodeValue] = useState('');
    const [redeemingState, setRedeemingState] = useState(false);

    const fetchSubscriptionData = useCallback(async () => {
        try {
            setLoading(true);
            const [plansData, usageData] = await Promise.all([
                getPlans(),
                getMySubscriptionUsage(),
            ]);
            setPlans(Array.isArray(plansData) ? plansData : []);
            setUsage(usageData);
            await refreshProfile();
        } catch (error) {
            console.error('Failed to fetch subscription data:', error);
            toast.error(
                t('subscriptions:errorLoadingPlans', {
                    defaultValue: 'Failed to load subscription information',
                }),
            );
        } finally {
            setLoading(false);
        }
    }, [refreshProfile, t]);

    useEffect(() => {
        fetchSubscriptionData();
        if (!storeId) return;
        const pending =
            checkoutIdFromSearch(search) || readPendingCheckout(storeId);
        if (pending) {
            setCheckoutId(pending);
            void refreshCheckout(pending);
        }
    }, [storeId, search, fetchSubscriptionData, refreshCheckout]);

    const handleSubscribe = async (planId: string) => {
        const action = subscriptionAction(usage, planId);
        if (action === 'cancel') {
            setCancelModalOpen(true);
            return;
        }
        if (action !== 'checkout' || checkoutId) return;

        await executeCheckout(planId);
    };

    const executeCheckout = async (planId: string) => {
        setProcessingId(planId);
        try {
            const session = await createCheckoutSession(planId, billingCycle);

            if (
                session.provider !== 'paytabs' ||
                !['test', 'live'].includes(session.environment) ||
                !storeId
            ) {
                throw new Error('invalidPaytabsCheckout');
            }
            rememberCheckout(storeId, session.checkoutId);
            setCheckoutId(session.checkoutId);
            setAutoRenew(session.autoRenew);
            if (session.status === 'completed') {
                await refreshCheckout(session.checkoutId);
            } else if (session.status === 'ready' && session.checkoutUrl) {
                const url = paytabsCheckoutUrl(session.checkoutUrl);
                setCheckoutUrl(url);
                window.location.assign(url);
            } else {
                toast.error(t('subscriptions:checkoutPending'));
            }
        } catch (error) {
            console.error('Checkout error:', error);
            toast.error(
                t('subscriptions:checkoutError', {
                    defaultValue: 'Could not initialize checkout',
                }),
            );
        } finally {
            setProcessingId(null);
        }
    };

    const confirmCancel = async () => {
        setProcessingId('cancel');
        setCancelModalOpen(false);
        try {
            await cancelSubscription();
            toast.success(
                t('subscriptions:cancelSuccess', {
                    defaultValue: 'Successfully cancelled subscription',
                }),
            );
            await fetchSubscriptionData();
        } catch (error) {
            console.error('Cancel error:', error);
            toast.error(
                t('subscriptions:cancelError', {
                    defaultValue: 'Could not cancel subscription',
                }),
            );
        } finally {
            setProcessingId(null);
        }
    };

    const handleSync = async () => {
        if (checkoutId) return refreshCheckout(checkoutId);
        try {
            setSyncLoading(true);
            const updatedUsage =
                usage?.provider === 'paytabs'
                    ? await syncSubscription()
                    : await getMySubscriptionUsage();
            setUsage(updatedUsage);
            await refreshProfile();
            toast.success(t('subscriptions:syncSuccess'));
            // Also refresh plans just in case
            const plansData = await getPlans();
            setPlans(Array.isArray(plansData) ? plansData : []);
        } catch (error) {
            console.error('Sync error:', error);
            toast.error(t('subscriptions:syncError'));
        } finally {
            setSyncLoading(false);
        }
    };

    const submitRedeemCode = async () => {
        if (!redeemCodeValue.trim()) return;
        setRedeemingState(true);
        try {
            const result = await redeemSubscriptionCode(redeemCodeValue.trim());
            setRedeemModalOpen(false);
            setRedeemCodeValue('');

            // Extract duration from billing cycle (e.g., "1_months" -> 1)
            const duration =
                result.subscription?.durationMonths ||
                (result.subscription?.billingCycle?.includes('_')
                    ? result.subscription.billingCycle.split('_')[0]
                    : 1);

            const message = t('subscriptions:codes.redeem.success', {
                plan: result.subscription?.plan === 'pro' ? 'Pro' : 'Premium',
                duration,
                defaultValue: 'Code redeemed successfully!',
            });
            toast.success(message);
            await fetchSubscriptionData();
        } catch (error: any) {
            console.error('Redeem error:', error);
            const rawErrorCode =
                error?.response?.data?.message || 'invalidSubscriptionCode';
            let translatedError = '';

            if (rawErrorCode === 'cancelPaidSubscriptionBeforeRedeemingCode') {
                translatedError = t(
                    'subscriptions:codes.redeem.errors.cancelPaidSubscriptionBeforeRedeemingCode',
                );
            } else if (
                rawErrorCode ===
                'legacySubscriptionRequiresManualReconciliation'
            ) {
                translatedError = t('subscriptions:legacySubscriptionNotice');
            } else if (rawErrorCode === 'invalidSubscriptionCode') {
                translatedError = t(
                    'subscriptions:codes.redeem.errors.invalidSubscriptionCode',
                );
            } else if (rawErrorCode === 'subscriptionCodeExpired') {
                translatedError = t(
                    'subscriptions:codes.redeem.errors.subscriptionCodeExpired',
                );
            } else if (rawErrorCode === 'subscriptionCodeRevoked') {
                translatedError = t(
                    'subscriptions:codes.redeem.errors.subscriptionCodeRevoked',
                );
            } else if (rawErrorCode === 'subscriptionCodeFullyUsed') {
                translatedError = t(
                    'subscriptions:codes.redeem.errors.subscriptionCodeFullyUsed',
                );
            } else if (rawErrorCode === 'storeAlreadyUsedThisCode') {
                translatedError = t(
                    'subscriptions:codes.redeem.errors.storeAlreadyUsedThisCode',
                );
            } else if (rawErrorCode === 'activeCodeSubscriptionExists') {
                translatedError = t(
                    'subscriptions:codes.redeem.errors.activeCodeSubscriptionExists',
                );
            } else {
                translatedError = t(
                    'subscriptions:codes.redeem.errors.invalidSubscriptionCode',
                ); // Default
            }

            toast.error(translatedError);
        } finally {
            setRedeemingState(false);
        }
    };

    if (loading) {
        return <LoadingSkeleton />;
    }

    return (
        <div className="workspace-page plans-page subscription-page">
            <div className="workspace-page-header plan-page-heading">
                <div>
                    <h1 className="workspace-page-title">
                        {t('subscriptions:title')}
                    </h1>
                    <p>{t('subscriptions:description')}</p>
                </div>
                <button
                    type="button"
                    onClick={() => setRedeemModalOpen(true)}
                    className="workspace-button workspace-button-secondary"
                >
                    <Ticket size={17} aria-hidden="true" />
                    {t('subscriptions:codes.redeem.subscriptionCodeButton')}
                </button>
            </div>
            <section
                className="plan-status"
                data-plan={usage?.plan || 'free'}
                aria-label={t('subscriptions:currentPlan')}
            >
                <PlanTierLabel tier={usage?.plan || 'free'} />
                <div className="plan-status-name">
                    <p>{t('subscriptions:currentPlan')}</p>
                    <h2>
                        {t(`subscriptions:plans.${usage?.plan || 'free'}.name`)}
                    </h2>
                </div>
                {usage?.plan !== 'free' && usage?.currentPeriodEnd && (
                    <p className="plan-period">
                        <Clock size={15} aria-hidden="true" />
                        {t('subscriptions:periodEndsOn', {
                            date: new Date(
                                usage.currentPeriodEnd,
                            ).toLocaleDateString(isRTL ? 'ar-EG' : 'en-US', {
                                numberingSystem: 'latn',
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                            }),
                        })}
                    </p>
                )}
                <button
                    type="button"
                    onClick={handleSync}
                    disabled={syncLoading || confirmingCheckout}
                    className="workspace-button workspace-button-secondary plan-sync"
                >
                    <RefreshCw
                        size={16}
                        className={syncLoading ? 'animate-spin' : ''}
                        aria-hidden="true"
                    />
                    {t('subscriptions:syncStatus')}
                </button>
            </section>
            {checkoutId && (
                <div
                    role="status"
                    className="p-4 rounded-lg bg-primary/10 text-slate-900 dark:text-slate-100 flex flex-wrap items-center justify-between gap-4"
                >
                    <span>
                        {confirmingCheckout
                            ? t('subscriptions:confirmingPayment')
                            : t('subscriptions:checkoutPending')}
                    </span>
                    {checkoutUrl && !confirmingCheckout && (
                        <a
                            href={checkoutUrl}
                            className="workspace-button workspace-button-secondary"
                        >
                            {t('subscriptions:continuePayment')}
                        </a>
                    )}
                    <button
                        type="button"
                        className="workspace-button px-4 py-2 rounded-lg border"
                        disabled={confirmingCheckout}
                        onClick={() => refreshCheckout(checkoutId)}
                    >
                        {t('subscriptions:syncStatus')}
                    </button>
                </div>
            )}
            {usage?.billingEnvironment === 'test' && (
                <p role="status" className="plan-field-help">
                    {t('subscriptions:testModeNotice')}
                </p>
            )}
            {usage?.paymentEnvironment === 'test' && (
                <p role="status" className="plan-field-help">
                    {t('subscriptions:testPayment')}
                </p>
            )}
            {usage?.pendingPaddleCancellation ||
            usage?.source === 'paddle' ||
            usage?.paddleSubscriptionId ? (
                <p role="status" className="plan-field-help">
                    {t('subscriptions:legacySubscriptionNotice')}
                </p>
            ) : usage?.provider === 'paytabs' && usage?.plan !== 'free' ? (
                <p className="plan-field-help">
                    {t(
                        usage.cancelAtPeriodEnd
                            ? 'subscriptions:prepaidPeriodNotice'
                            : 'subscriptions:activeSubscriptionNotice',
                    )}
                </p>
            ) : null}
            {usage?.isGracePeriod ? (
                <div className="mt-4 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg flex items-start gap-3">
                    <div className="mt-0.5 text-amber-600 dark:text-amber-400">
                        <AlertTriangle size={20} />
                    </div>
                    <div>
                        <h4 className="text-sm font-semibold text-amber-800 dark:text-amber-300  tracking-tight">
                            {t('subscriptions:planEndingAlert')}
                        </h4>
                        <div className="mt-2 inline-flex items-center gap-2 px-3 py-1 bg-amber-200 dark:bg-amber-800 text-amber-900 dark:text-amber-100 font-mono font-semibold rounded text-lg shadow-none">
                            {usage.gracePeriodEnd && (
                                <CountdownTimer
                                    expiryDate={usage.gracePeriodEnd}
                                />
                            )}
                        </div>
                        <p className="mt-2">
                            <button
                                onClick={handleSync}
                                disabled={syncLoading || confirmingCheckout}
                                className="workspace-button text-amber-700 dark:text-amber-400 text-xs font-semibold underline   hover:text-amber-600 transition-colors"
                                aria-label={String(
                                    t('subscriptions:syncStatus'),
                                )}
                            >
                                {t('subscriptions:syncStatus')}
                            </button>
                        </p>
                    </div>
                </div>
            ) : usage?.cancelAtPeriodEnd &&
              usage?.currentPeriodEnd &&
              usage?.source !== 'paytabs' ? (
                <div className="mt-4 p-4 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-lg flex items-start gap-3">
                    <div className="mt-0.5 text-red-600 dark:text-red-400">
                        <Shield size={20} />
                    </div>
                    <div>
                        <h4 className="text-sm font-semibold text-red-800 dark:text-red-300">
                            {t('subscriptions:subscriptionCancelledTitle')}
                        </h4>
                        <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                            {t('subscriptions:subscriptionCancelledDesc', {
                                date: formatTimestamp(
                                    usage.currentPeriodEnd,
                                    isRTL ? 'ar-EG' : 'en-US',
                                    {
                                        day: 'numeric',
                                        month: 'short',
                                        year: 'numeric',
                                        hour: 'numeric',
                                        minute: 'numeric',
                                    },
                                ),
                            })}
                        </p>
                    </div>
                </div>
            ) : null}

            <p className="plan-field-help">
                {t(
                    autoRenew
                        ? 'subscriptions:paytabsAutoRenewNotice'
                        : 'subscriptions:paytabsPrepaidNotice',
                )}
            </p>
            <fieldset className="plan-cycle-switch">
                <legend className="sr-only">
                    {t('subscriptions:comparison.billingCycle')}
                </legend>
                {(['monthly', 'yearly'] as const).map((cycle) => (
                    <label key={cycle} data-selected={billingCycle === cycle}>
                        <input
                            type="radio"
                            name="billing-cycle"
                            value={cycle}
                            checked={billingCycle === cycle}
                            onChange={() => setBillingCycle(cycle)}
                        />
                        <span>{t(`subscriptions:${cycle}`)}</span>
                    </label>
                ))}
            </fieldset>
            {Array.isArray(plans) && plans.length > 0 ? (
                <>
                    <div className="plan-offer-grid">
                        {plans.map((plan) => (
                            <SubscriptionPlanCard
                                key={plan.id}
                                plan={plan}
                                usage={usage}
                                billingCycle={billingCycle}
                                processingId={processingId}
                                confirmingCheckout={
                                    confirmingCheckout || Boolean(checkoutId)
                                }
                                onSubscribe={handleSubscribe}
                            />
                        ))}
                    </div>
                    <PlanComparison plans={plans} />
                </>
            ) : (
                <div className="plan-empty">
                    <h2>{t('subscriptions:noPlans')}</h2>
                    <p>{t('subscriptions:noPlansDesc')}</p>
                </div>
            )}

            {/* Cancel Confirmation Modal */}
            <Modal
                isOpen={cancelModalOpen}
                onClose={() => setCancelModalOpen(false)}
                title={t('subscriptions:cancelConfirmationTitle')}
            >
                <div className="space-y-6">
                    <div className="p-4 bg-red-50 dark:bg-red-500/10 text-red-800 dark:text-red-300 rounded-lg leading-relaxed font-medium">
                        {t('subscriptions:cancelConfirmationDescription')}
                    </div>
                    <div className="flex gap-3 justify-end mt-6">
                        <button
                            onClick={() => setCancelModalOpen(false)}
                            className="workspace-button px-5 py-2.5 rounded-lg font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            aria-label={String(
                                t('subscriptions:keepSubscription'),
                            )}
                        >
                            {t('subscriptions:keepSubscription')}
                        </button>
                        <button
                            onClick={confirmCancel}
                            className="workspace-button px-5 py-2.5 rounded-lg font-semibold bg-red-500 text-white hover:bg-red-600 shadow-none shadow-none transition-all"
                            aria-label={String(
                                t('subscriptions:confirmCancel'),
                            )}
                        >
                            {t('subscriptions:confirmCancel')}
                        </button>
                    </div>
                </div>
            </Modal>

            {/* Redeem Code Modal */}
            <Modal
                isOpen={redeemModalOpen}
                onClose={() => setRedeemModalOpen(false)}
                title={t('subscriptions:codes.redeem.title')}
            >
                <div className="space-y-4">
                    <p className="text-sm text-slate-500 dark:text-slate-500">
                        {t('subscriptions:codes.redeem.description')}
                    </p>
                    <div>
                        <input
                            type="text"
                            value={redeemCodeValue}
                            onChange={(e) =>
                                setRedeemCodeValue(e.target.value.toUpperCase())
                            }
                            placeholder={t(
                                'subscriptions:codes.redeem.inputPlaceholder',
                            )}
                            className="workspace-input w-full py-3 px-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono   focus:outline-none focus:ring-2 focus:ring-teal-500/30 transition-all font-semibold placeholder:font-sans placeholder:tracking-normal placeholder:font-normal"
                            aria-label={t(
                                'subscriptions:codes.redeem.inputPlaceholder',
                            )}
                        />
                    </div>
                    <div className="flex gap-3 justify-end mt-4">
                        <button
                            onClick={() => setRedeemModalOpen(false)}
                            className="workspace-button px-5 py-2.5 rounded-lg font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            aria-label={String(
                                t('common:cancel', { defaultValue: 'Cancel' }),
                            )}
                        >
                            {t('common:cancel', { defaultValue: 'Cancel' })}
                        </button>
                        <button
                            onClick={() => submitRedeemCode()}
                            disabled={!redeemCodeValue.trim() || redeemingState}
                            className="workspace-button btn btn-primary"
                        >
                            {redeemingState ? (
                                <>
                                    <LoadingSpinner
                                        size="sm"
                                        fullHeight={false}
                                    />
                                    {t('subscriptions:codes.redeem.redeeming', {
                                        defaultValue: 'Redeeming...',
                                    })}
                                </>
                            ) : (
                                <>
                                    <Ticket size={18} />
                                    {t(
                                        'subscriptions:codes.redeem.redeemButton',
                                    )}
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default SubscriptionSettings;
