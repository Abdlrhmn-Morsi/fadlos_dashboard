import WorkspaceIconButton from '../../../components/ui/WorkspaceIconButton';
import React, { useEffect, useState, useRef } from 'react';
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
import {
    Shield,
    Check,
    X,
    CreditCard,
    Clock,
    Zap,
    RefreshCw,
    AlertTriangle,
    Ticket,
} from 'lucide-react';
import clsx from 'clsx';
import { toast } from '../../../utils/toast';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import Modal from '../../../components/common/Modal';
import StatusModal from '../../../components/common/StatusModal';
import CountdownTimer from '../../../components/common/CountdownTimer';
import { usePaddle } from '../../../hooks/usePaddle';
import { useLanguage } from '../../../contexts/LanguageContext';
import { useAuth } from '../../../contexts/AuthContext';
import { PlanFeature } from '../../../types/plan-feature';
import { subscriptionAction } from '../api/subscription-policy';
import {
    redeemSubscriptionCode,
    confirmRedeemSubscriptionCode,
} from '../../subscriptions-admin/api/subscription-codes.api';

const SubscriptionSettings = () => {
    const { t } = useTranslation(['common', 'stores', 'subscriptions']);
    const { isRTL } = useLanguage();
    const { refreshProfile } = useAuth();
    const [loading, setLoading] = useState(true);
    const [plans, setPlans] = useState<Plan[]>([]);
    const [usage, setUsage] = useState<SubscriptionUsage | null>(null);
    const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>(
        'monthly',
    );
    const [processingId, setProcessingId] = useState<string | null>(null);
    const [syncLoading, setSyncLoading] = useState(false);
    const [cancelModalOpen, setCancelModalOpen] = useState(false);
    const [checkoutTransactionId, setCheckoutTransactionId] = useState<string | null>(null);
    const [confirmingCheckout, setConfirmingCheckout] = useState(false);
    const confirmationRef = useRef<Promise<void> | null>(null);
    const { openCheckout } = usePaddle((transactionId) => refreshCheckout(transactionId));

    const refreshCheckout = (transactionId: string): Promise<void> => {
        if (confirmationRef.current) return confirmationRef.current;
        setCheckoutTransactionId(transactionId);
        setConfirmingCheckout(true);
        const confirmation = (async () => {
            try {
                const result = await confirmCheckout(transactionId);
                setUsage(result.usage);
                await refreshProfile();
                if (result.confirmed) {
                    setCheckoutTransactionId(null);
                    toast.success(t('subscriptions:syncSuccess'));
                } else {
                    toast.error(t('subscriptions:reconcileError'));
                }
            } catch (error) {
                console.error('Checkout confirmation failed:', error);
                toast.error(t('subscriptions:reconcileError'));
            } finally {
                setConfirmingCheckout(false);
                confirmationRef.current = null;
            }
        })();
        confirmationRef.current = confirmation;
        return confirmation;
    };

    // Redeem Code State
    const [redeemModalOpen, setRedeemModalOpen] = useState(false);
    const [redeemCodeValue, setRedeemCodeValue] = useState('');
    const [redeemingState, setRedeemingState] = useState(false);
    const [paddleWarningOpen, setPaddleWarningOpen] = useState(false);

    useEffect(() => {
        fetchSubscriptionData();
    }, []);

    const fetchSubscriptionData = async () => {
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
    };

    const handleSubscribe = async (planId: string) => {
        const action = subscriptionAction(usage, planId);
        if (action === 'cancel') {
            setCancelModalOpen(true);
            return;
        }
        if (action !== 'checkout') return;

        await executeCheckout(planId);
    };

    const executeCheckout = async (planId: string) => {
        setProcessingId(planId);
        try {
            const session = await createCheckoutSession(planId, billingCycle);

            if (session.checkoutId) {
                setCheckoutTransactionId(session.checkoutId);
                await openCheckout(session.checkoutId);
            } else {
                toast.error(
                    t('subscriptions:checkoutError', {
                        defaultValue: 'Failed to initialize checkout session',
                    }),
                );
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
        if (checkoutTransactionId) return refreshCheckout(checkoutTransactionId);
        try {
            setSyncLoading(true);
            const updatedUsage = usage?.paddleSubscriptionId || usage?.pendingPaddleCancellation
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

    const submitRedeemCode = async (confirm: boolean = false) => {
        if (!redeemCodeValue.trim()) return;
        setRedeemingState(true);
        try {
            let result;
            if (confirm) {
                result = await confirmRedeemSubscriptionCode(
                    redeemCodeValue.trim(),
                );
                setPaddleWarningOpen(false);
            } else {
                result = await redeemSubscriptionCode(redeemCodeValue.trim());
            }

            if (result.requiresConfirmation) {
                setPaddleWarningOpen(true);
                return;
            }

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

            if (rawErrorCode === 'requiresConfirmation') {
                setPaddleWarningOpen(true);
                return;
            }

            if (rawErrorCode === 'paddleCancellationFailed') {
                translatedError = t(
                    'subscriptions:codes.redeem.errors.paddleCancellationFailed',
                );
                setPaddleWarningOpen(false); // Make sure warning clears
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
        return <LoadingSpinner />;
    }

    return (
        <div className="workspace-page p-6 space-y-8">
            {/* Header Section */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-2">
                <div className={isRTL ? 'text-right' : 'text-left'}>
                    <h1 className="workspace-page-title text-3xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-3">
                        {t('subscriptions:title')}
                        {usage?.plan !== 'free' && usage?.currentPeriodEnd && (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-100 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 rounded-lg text-xs font-semibold   mt-1">
                                <Clock size={14} />
                                {t('subscriptions:renewsOn', {
                                    date: new Date(
                                        usage.currentPeriodEnd,
                                    ).toLocaleDateString(
                                        isRTL ? 'ar-EG' : 'en-US',
                                        {
                                            day: 'numeric',
                                            month: 'short',
                                            year: 'numeric',
                                        },
                                    ),
                                })}
                            </span>
                        )}
                        {(
                            <button
                                onClick={handleSync}
                                disabled={syncLoading || confirmingCheckout}
                                className="workspace-icon-button p-3 text-slate-500 dark:text-slate-500 hover:text-primary dark:hover:text-primary hover:bg-primary-light dark:hover:bg-primary-light/10 rounded-lg transition-all active:scale-90"
                                title={t('subscriptions:syncStatus')}
                            >
                                <RefreshCw
                                    size={18}
                                    className={clsx(
                                        syncLoading && 'animate-spin',
                                    )}
                                />
                            </button>
                        )}
                    </h1>
                    <p className="text-slate-500 dark:text-slate-500 mt-1">
                        {t('subscriptions:description')}
                    </p>
                </div>

                <button
                    onClick={() => setRedeemModalOpen(true)}
                    className="workspace-button btn btn-primary min-w-[200px]"
                    aria-label={String(
                        t('subscriptions:codes.redeem.subscriptionCodeButton', {
                            defaultValue: 'Subscription Code',
                        }),
                    )}
                >
                    <Ticket size={20} />
                    {t('subscriptions:codes.redeem.subscriptionCodeButton', {
                        defaultValue: 'Subscription Code',
                    })}
                </button>
            </div>
            {checkoutTransactionId && (
                <div role="status" className="p-4 rounded-lg bg-primary/10 text-slate-900 dark:text-slate-100 flex items-center justify-between gap-4">
                    <span>{confirmingCheckout ? t('subscriptions:confirmingPayment') : t('subscriptions:checkoutPending')}</span>
                    <button className="workspace-button px-4 py-2 rounded-lg border" disabled={confirmingCheckout} onClick={() => refreshCheckout(checkoutTransactionId)}>
                        {t('subscriptions:syncStatus')}
                    </button>
                </div>
            )}
            {(usage?.pendingPaddleCancellation || usage?.cancelAtPeriodEnd ||
                (usage?.source === 'code' && usage?.plan !== 'free') ||
                (usage?.paddleSubscriptionId && usage?.status !== 'cancelled')) && (
                <div role="status" className="p-4 rounded-lg bg-amber-50 text-amber-900 dark:bg-amber-900/20 dark:text-amber-200">
                    {usage?.pendingPaddleCancellation
                        ? t('subscriptions:pendingCancellationNotice', { defaultValue: 'Provider cancellation is pending. Sync the subscription to retry before starting another checkout.' })
                        : usage?.cancelAtPeriodEnd
                          ? t('subscriptions:cancellationScheduledNotice', { defaultValue: 'Cancellation is scheduled. A new checkout will be available after the current subscription ends.' })
                          : t('subscriptions:activeSubscriptionNotice', { defaultValue: 'Your current subscription must end before purchasing another plan.' })}
                </div>
            )}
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
            ) : usage?.cancelAtPeriodEnd && usage?.currentPeriodEnd ? (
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
                                date: new Date(
                                    usage.currentPeriodEnd,
                                ).toLocaleDateString(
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

            <div className="space-y-12">
                {/* Billing Cycle Toggle */}
                <div className="flex items-center justify-center gap-4">
                    <span
                        className={clsx(
                            'text-sm font-semibold',
                            billingCycle === 'monthly'
                                ? 'text-slate-900 dark:text-white'
                                : 'text-slate-500',
                        )}
                    >
                        {t('subscriptions:monthly')}
                    </span>
                    <button
                        aria-label={t('common:workspace.yearlyBilling')}
                        role="switch"
                        aria-checked={billingCycle === 'yearly'}
                        onClick={() =>
                            setBillingCycle((prev) =>
                                prev === 'monthly' ? 'yearly' : 'monthly',
                            )
                        }
                        className="relative w-14 h-7 bg-slate-200 dark:bg-slate-700 rounded-full p-1 transition-colors hover:bg-slate-300 dark:hover:bg-slate-600 outline-none"
                    >
                        <div
                            className={clsx(
                                'w-5 h-5 bg-white dark:bg-slate-200 rounded-full shadow-none transition-transform duration-300',
                                billingCycle === 'yearly'
                                    ? isRTL
                                        ? '-translate-x-7'
                                        : 'translate-x-7'
                                    : 'translate-x-0',
                            )}
                        />
                    </button>
                    <div className="flex items-center gap-2">
                        <span
                            className={clsx(
                                'text-sm font-semibold',
                                billingCycle === 'yearly'
                                    ? 'text-slate-900 dark:text-white'
                                    : 'text-slate-500',
                            )}
                        >
                            {t('subscriptions:yearly')}
                        </span>

                    </div>
                </div>
            </div>

            {/* Pricing Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
                {Array.isArray(plans) && plans.length > 0 ? (
                    plans.map((plan) => {
                        const action = subscriptionAction(usage, plan.id);
                        const isCurrentPlan = usage?.plan === plan.id;
                        const isMax = plan.id === 'premium';
                        const isPro = plan.id === 'pro';

                        const planName = t(
                            `subscriptions:plans.${plan.id}.name`,
                            { defaultValue: plan.name },
                        );
                        const planDesc = t(
                            `subscriptions:plans.${plan.id}.description`,
                            { defaultValue: plan.description },
                        );

                        return (
                            <div
                                key={plan.id}
                                className={clsx(
                                    'flex flex-col p-8 rounded-lg border-2 transition-all duration-500',
                                    isMax
                                        ? 'workspace-plan-premium bg-slate-900 dark:bg-slate-800 border-slate-900 dark:border-slate-700 text-white shadow-none shadow-none'
                                        : isPro
                                          ? 'workspace-plan-secondary text-slate-900 dark:text-white'
                                          : 'bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-800 text-slate-900 dark:text-white',
                                )}
                            >
                                <div className="mb-10 space-y-4">
                                    <div
                                        className={clsx(
                                            'w-12 h-12 rounded-lg flex items-center justify-center mb-6',
                                            isMax
                                                ? 'bg-white/10'
                                                : 'bg-slate-100 dark:bg-slate-800',
                                        )}
                                    >
                                        <Shield
                                            size={24}
                                            className={
                                                isMax
                                                    ? 'text-white'
                                                    : isPro
                                                      ? 'text-primary'
                                                      : 'text-primary'
                                            }
                                        />
                                    </div>
                                    <h3 className="workspace-card-title text-3xl font-semibold tracking-tight">
                                        {planName}
                                    </h3>
                                    <p
                                        className={clsx(
                                            'text-sm font-medium leading-relaxed ',
                                            isMax
                                                ? 'text-slate-500'
                                                : 'text-slate-500',
                                        )}
                                    >
                                        {planDesc}
                                    </p>
                                </div>

                                <div className="mb-10">
                                    <div className="flex items-baseline gap-2">
                                        <span className="text-5xl font-semibold tracking-tight">
                                            {billingCycle === 'yearly'
                                                ? (plan.pricing.yearly / 12)
                                                      .toFixed(2)
                                                      .replace(/\.00$/, '')
                                                : plan.pricing.monthly}
                                        </span>
                                        <span
                                            className={clsx(
                                                'text-sm font-semibold ',
                                                isMax
                                                    ? 'text-slate-500'
                                                    : 'text-slate-500 ',
                                            )}
                                        >
                                            {plan.currency}/
                                            {t('subscriptions:monthly')}
                                        </span>
                                    </div>
                                    {billingCycle === 'yearly' &&
                                        plan.pricing.monthly > 0 && (
                                            <p className="text-xs font-semibold   mt-2 ">
                                                {t('subscriptions:billedAnnually')} ({plan.pricing.yearly} {plan.currency})
                                            </p>
                                        )}
                                </div>

                                {plan.id === 'free' && !isCurrentPlan ? (
                                    <div className="w-full h-[60px] rounded-lg font-semibold   text-xs flex items-center justify-center border-2 border-dashed border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-500 mb-12">
                                        {t('subscriptions:defaultPlan')}
                                    </div>
                                ) : (
                                    <button
                                        onClick={() => handleSubscribe(plan.id)}
                                        disabled={
                                            processingId !== null || confirmingCheckout ||
                                            !['checkout', 'cancel'].includes(action)
                                        }
                                        className={
                                            'workspace-button ' +
                                            (clsx(
                                                'w-full h-[60px] rounded-lg font-semibold   text-xs transition-all duration-300 flex items-center justify-center gap-2 mb-12',
                                                isCurrentPlan &&
                                                    plan.id !== 'free' &&
                                                    (usage?.isGracePeriod ||
                                                        usage?.cancelAtPeriodEnd)
                                                    ? isMax
                                                        ? 'bg-white text-slate-900 hover:bg-slate-100 shadow-none shadow-none'
                                                        : isPro
                                                          ? 'bg-primary text-white hover:bg-primary/90 shadow-none shadow-none'
                                                          : 'bg-primary text-white hover:bg-primary/90'
                                                    : isCurrentPlan &&
                                                        plan.id !== 'free'
                                                      ? 'bg-red-500/10 text-red-500 hover:bg-red-500/20 shadow-none shadow-none'
                                                      : isCurrentPlan &&
                                                          plan.id === 'free'
                                                        ? 'bg-emerald-500/10 text-emerald-500 border-2 border-emerald-500/20 cursor-default'
                                                        : isMax
                                                          ? 'bg-white text-slate-900 hover:bg-slate-100 shadow-none shadow-none'
                                                          : isPro
                                                            ? 'bg-primary text-white hover:bg-primary/90 shadow-none shadow-none'
                                                            : 'bg-primary text-white hover:bg-primary/90',
                                            ) || '')
                                        }
                                    >
                                        {processingId === plan.id ||
                                        (isCurrentPlan &&
                                            plan.id !== 'free' &&
                                            processingId === 'cancel') ? (
                                            <LoadingSpinner
                                                size="sm"
                                                fullHeight={false}
                                            />
                                        ) : action === 'scheduled' ? (
                                            <>
                                                <RefreshCw size={16} />{' '}
                                                {t(
                                                    'subscriptions:cancellationScheduled',
                                                    {
                                                        defaultValue:
                                                            'Cancellation scheduled',
                                                    },
                                                )}
                                            </>
                                        ) : action === 'cancel' ? (
                                            <>
                                                <X size={16} />{' '}
                                                {t(
                                                    'subscriptions:cancelSubscription',
                                                    {
                                                        defaultValue:
                                                            'Cancel Subscription',
                                                    },
                                                )}
                                            </>
                                        ) : isCurrentPlan &&
                                          plan.id === 'free' ? (
                                            <>
                                                <Check size={16} />{' '}
                                                {t('subscriptions:currentPlan')}
                                            </>
                                        ) : (
                                            <>
                                                {t('subscriptions:getPlan', {
                                                    name: planName,
                                                })}
                                            </>
                                        )}
                                    </button>
                                )}

                                <div className="space-y-6 flex-1">
                                    <div
                                        className={clsx(
                                            'text-[11px] font-semibold   mb-4 ',
                                            isMax
                                                ? 'text-slate-500'
                                                : 'text-slate-500',
                                        )}
                                    >
                                        {isPro
                                            ? t('subscriptions:everythingIn', {
                                                  name: t(
                                                      'subscriptions:plans.free.name',
                                                  ),
                                              })
                                            : isMax
                                              ? t(
                                                    'subscriptions:everythingIn',
                                                    {
                                                        name: t(
                                                            'subscriptions:plans.pro.name',
                                                        ),
                                                    },
                                                )
                                              : t('subscriptions:includes')}
                                    </div>

                                    <ul className="space-y-4">
                                        {plan.features
                                            .filter((feature) => {
                                                if (
                                                    feature.startsWith(
                                                        'limit:promotion_ads_per_month:',
                                                    )
                                                ) {
                                                    return (
                                                        plan.features.includes(
                                                            PlanFeature.STORE_CLIENTS_MANAGEMENT,
                                                        ) ||
                                                        plan.features.includes(
                                                            PlanFeature.STORE_FOLLOWERS_MANAGEMENT,
                                                        )
                                                    );
                                                }
                                                return true;
                                            })
                                            .map((feature, i) => (
                                                <li
                                                    key={i}
                                                    className="flex items-start gap-3"
                                                >
                                                    <div
                                                        className={
                                                            'workspace-panel ' +
                                                            (clsx(
                                                                'mt-1 p-0.5 rounded-full shrink-0',
                                                                isMax
                                                                    ? 'bg-white/20 text-white'
                                                                    : 'bg-emerald-100 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
                                                            ) || '')
                                                        }
                                                    >
                                                        <Check
                                                            size={10}
                                                            strokeWidth={4}
                                                        />
                                                    </div>
                                                    <span className="text-[13px] font-semibold leading-tight line-clamp-2">
                                                        {(() => {
                                                            if (
                                                                feature.startsWith(
                                                                    'limit:',
                                                                )
                                                            ) {
                                                                const [
                                                                    ,
                                                                    resource,
                                                                    value,
                                                                ] =
                                                                    feature.split(
                                                                        ':',
                                                                    );
                                                                const resourceLabel =
                                                                    t(
                                                                        `subscriptions:resource_names.${resource}`,
                                                                    );

                                                                if (
                                                                    value ===
                                                                    'unlimited'
                                                                ) {
                                                                    return t(
                                                                        'subscriptions:limit_unlimited',
                                                                        {
                                                                            resource:
                                                                                resourceLabel,
                                                                        },
                                                                    );
                                                                } else if (
                                                                    parseInt(
                                                                        value,
                                                                    ) === 1
                                                                ) {
                                                                    return t(
                                                                        'subscriptions:limit_1',
                                                                        {
                                                                            resource:
                                                                                resourceLabel,
                                                                        },
                                                                    );
                                                                } else {
                                                                    return t(
                                                                        'subscriptions:limit_up_to',
                                                                        {
                                                                            count: Number(
                                                                                value,
                                                                            ),
                                                                            resource:
                                                                                resourceLabel,
                                                                        },
                                                                    );
                                                                }
                                                            }
                                                            return t(
                                                                `subscriptions:features.${feature}`,
                                                                {
                                                                    defaultValue:
                                                                        feature,
                                                                },
                                                            );
                                                        })()}
                                                    </span>
                                                </li>
                                            ))}
                                    </ul>

                                    <div
                                        className={clsx(
                                            'pt-6 mt-8 border-t',
                                            isMax
                                                ? 'border-white/10'
                                                : 'border-slate-100 dark:border-slate-800',
                                        )}
                                    >
                                        <div className="grid grid-cols-2 gap-y-4">
                                            <div className="space-y-1">
                                                <div className="text-[9px] font-semibold   ">
                                                    {t(
                                                        'subscriptions:branches',
                                                    )}
                                                </div>
                                                <div className="text-sm font-semibold">
                                                    {plan.limits.branches === -1
                                                        ? t(
                                                              'subscriptions:unlimited',
                                                          )
                                                        : plan.limits.branches}
                                                </div>
                                            </div>
                                            <div className="space-y-1 text-right">
                                                <div className="text-[9px] font-semibold   ">
                                                    {t(
                                                        'subscriptions:products',
                                                    )}
                                                </div>
                                                <div className="text-sm font-semibold">
                                                    {plan.limits.products === -1
                                                        ? t(
                                                              'subscriptions:unlimited',
                                                          )
                                                        : plan.limits.products}
                                                </div>
                                            </div>
                                            <div className="space-y-1">
                                                <div className="text-[9px] font-semibold   ">
                                                    {t('subscriptions:orders')}
                                                </div>
                                                <div className="text-sm font-semibold">
                                                    {plan.limits
                                                        .orders_per_month === -1
                                                        ? t(
                                                              'subscriptions:unlimited',
                                                          )
                                                        : plan.limits
                                                              .orders_per_month}
                                                </div>
                                            </div>
                                            <div className="space-y-1 text-right">
                                                <div className="text-[9px] font-semibold   ">
                                                    {t('subscriptions:drivers')}
                                                </div>
                                                <div className="text-sm font-semibold">
                                                    {plan.limits.drivers === -1
                                                        ? t(
                                                              'subscriptions:unlimited',
                                                          )
                                                        : plan.limits.drivers}
                                                </div>
                                            </div>
                                            <div className="space-y-1">
                                                <div className="text-[9px] font-semibold   ">
                                                    {t(
                                                        'subscriptions:categories',
                                                    )}
                                                </div>
                                                <div className="text-sm font-semibold">
                                                    {plan.limits.categories ===
                                                    -1
                                                        ? t(
                                                              'subscriptions:unlimited',
                                                          )
                                                        : plan.limits
                                                              .categories}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })
                ) : (
                    <div className="workspace-panel col-span-full text-center py-20 px-8 bg-white dark:bg-slate-900 rounded-lg border-2 border-dashed border-slate-200 dark:border-slate-800">
                        <div className="p-4 bg-slate-100 dark:bg-slate-800 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6 text-slate-500">
                            <Zap size={32} />
                        </div>
                        <h3 className="workspace-card-title text-xl font-semibold text-slate-900 dark:text-white mb-2">
                            {t('subscriptions:noPlans')}
                        </h3>
                        <p className="text-slate-500 font-medium">
                            {t('subscriptions:noPlansDesc')}
                        </p>
                    </div>
                )}
            </div>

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
                            onClick={() => submitRedeemCode(false)}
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

            {/* Paddle Conflict Warning */}
            <StatusModal
                isOpen={paddleWarningOpen}
                onClose={() => setPaddleWarningOpen(false)}
                type="confirm"
                title={t('subscriptions:codes.redeem.paddleWarningTitle')}
                message={t('subscriptions:codes.redeem.paddleWarningMessage')}
                onConfirm={() => submitRedeemCode(true)}
                confirmText={t(
                    'subscriptions:codes.redeem.paddleWarningConfirm',
                )}
                isLoading={redeemingState}
            />

        </div>
    );
};

export default SubscriptionSettings;
