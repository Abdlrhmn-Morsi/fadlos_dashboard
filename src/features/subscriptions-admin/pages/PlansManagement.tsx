import LoadingSkeleton from '../../../components/common/LoadingSkeleton';
import React, { useEffect, useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, RefreshCw } from 'lucide-react';
import {
    getAdminPlans,
    getPlanUpdate,
    updateAdminPlan,
    getPlanMetadata,
    Plan,
    PlanMetadata,
    PlanUpdate,
} from '../api/plans.api';
import { toast } from '../../../utils/toast';
import PlanEditor from './PlanEditor';
import PlanTierLabel from '../../subscriptions/components/PlanTierLabel';
import '../../../styles/plans.css';
import ConfirmationModal from '../../../components/ui/ConfirmationModal';

const PlansManagement: React.FC = () => {
    const { t, i18n } = useTranslation(['subscriptions', 'common']);
    const isRtl = i18n.dir() === 'rtl';
    const [selectedPlanId, setSelectedPlanId] = useState('');
    const [plans, setPlans] = useState<Plan[]>([]);
    const originalPlansRef = useRef<Plan[]>([]);
    const [metadata, setMetadata] = useState<PlanMetadata | null>(null);
    const [loading, setLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [savingPlanId, setSavingPlanId] = useState<string | null>(null);
    const [confirmModal, setConfirmModal] = useState<{
        isOpen: boolean;
        plan: Plan | null;
    }>({
        isOpen: false,
        plan: null,
    });

    useEffect(() => {
        const loadInitialData = async () => {
            setLoading(true);
            try {
                const [plansData, metadataData] = await Promise.all([
                    getAdminPlans(),
                    getPlanMetadata(),
                ]);
                if (Array.isArray(plansData)) {
                    setPlans(plansData);
                    originalPlansRef.current = plansData;
                }
                setMetadata(metadataData);
            } catch (error) {
                console.error('Error loading initial data:', error);
                setError(t('admin.loadError'));
            } finally {
                setLoading(false);
            }
        };

        loadInitialData();
    }, []);

    const fetchPlans = async (isManual = false) => {
        if (isManual) setIsRefreshing(true);
        try {
            setError(null);
            const data = await getAdminPlans();
            if (Array.isArray(data)) {
                setPlans(data);
                originalPlansRef.current = data;
                if (isManual) {
                    toast.success(t('admin.refreshSuccess'));
                }
            } else {
                console.error('Data is not an array:', data);
                setPlans([]);
                setError(t('admin.connectError'));
            }
        } catch (error) {
            console.error('Error fetching plans:', error);
            setError(t('admin.loadError'));
            toast.error(t('admin.loadError'));
        } finally {
            setIsRefreshing(false);
        }
    };

    const handleUpdatePlan = async (id: string, updateData: PlanUpdate) => {
        if (
            ![updateData.priceMonthly, updateData.priceYearly].every(
                (price) =>
                    price === undefined ||
                    (Number.isFinite(Number(price)) && Number(price) >= 0),
            ) ||
            (updateData.currency && !/^[A-Z]{3}$/.test(updateData.currency))
        ) {
            toast.error(
                t('admin.invalidPrice', {
                    defaultValue:
                        'Enter valid prices and a three-letter currency code.',
                }),
            );
            return;
        }
        setSavingPlanId(id);
        try {
            const updated = await updateAdminPlan(id, updateData);
            setPlans((current) =>
                current.map((p) => (p.id === id ? updated : p)),
            );
            originalPlansRef.current = originalPlansRef.current.map((p) =>
                p.id === id ? updated : p,
            );
            toast.success(t('admin.updateSuccess'));
        } catch (error) {
            console.error('Error updating plan:', error);
            toast.error(t('admin.updateError'));
        } finally {
            setSavingPlanId(null);
        }
    };

    const toggleFeature = (planId: string, feature: string) => {
        const plan = plans.find((p) => p.id === planId);
        if (!plan) return;

        const newFeatures = plan.features.includes(feature)
            ? plan.features.filter((f) => f !== feature)
            : [...plan.features, feature];

        setPlans(
            plans.map((p) =>
                p.id === planId ? { ...p, features: newFeatures } : p,
            ),
        );
    };

    const handleLimitChange = (
        planId: string,
        limitKey: string,
        value: string,
    ) => {
        const numValue = parseInt(value);
        setPlans(
            plans.map((p) => {
                if (p.id === planId) {
                    return {
                        ...p,
                        limits: {
                            ...p.limits,
                            [limitKey]: isNaN(numValue)
                                ? 0
                                : Math.max(-1, numValue),
                        },
                    };
                }
                return p;
            }),
        );
    };

    if (loading) {
        return <LoadingSkeleton />;
    }

    const activePlan =
        plans.find((plan) => plan.id === selectedPlanId) || plans[0];
    return (
        <div
            className="workspace-page plans-page plan-admin-page"
            dir={isRtl ? 'rtl' : 'ltr'}
        >
            <div className="workspace-page-header plan-page-heading">
                <div>
                    <h1 className="workspace-page-title">{t('admin.title')}</h1>
                    <p>{t('admin.description')}</p>
                </div>
                <button
                    type="button"
                    onClick={() => fetchPlans(true)}
                    disabled={isRefreshing}
                    className="workspace-button workspace-button-secondary"
                >
                    <RefreshCw
                        size={16}
                        className={isRefreshing ? 'animate-spin' : ''}
                        aria-hidden="true"
                    />
                    {t('admin.refreshPlans')}
                </button>
            </div>
            {error && (
                <div className="plan-load-error" role="alert">
                    <AlertCircle size={20} aria-hidden="true" />
                    <div>
                        <p>{error}</p>
                        <button
                            type="button"
                            className="workspace-button workspace-button-secondary"
                            disabled={isRefreshing}
                            onClick={() => fetchPlans(true)}
                        >
                            {t('admin.tryAgain')}
                        </button>
                    </div>
                </div>
            )}
            {!error && plans.length === 0 && (
                <div className="plan-empty">
                    <h2>{t('admin.noBundles')}</h2>
                    <p>{t('admin.noBundlesDesc')}</p>
                </div>
            )}
            {plans.length > 0 && (
                <>
                    <fieldset className="plan-selector">
                        <legend>{t('admin.selectPlan')}</legend>
                        <div className="plan-selector-options">
                            {plans.map((plan) => (
                                <label
                                    key={plan.id}
                                    className="plan-selector-option"
                                    data-plan={plan.name}
                                    data-selected={activePlan?.id === plan.id}
                                >
                                    <input
                                        type="radio"
                                        name="plan-to-edit"
                                        value={plan.id}
                                        checked={activePlan?.id === plan.id}
                                        onChange={() =>
                                            setSelectedPlanId(plan.id)
                                        }
                                    />
                                    <span className="plan-selector-title">
                                        <PlanTierLabel tier={plan.name} />
                                        <strong>
                                            {t(`plans.${plan.name}.name`)}
                                        </strong>
                                    </span>
                                    <span className="plan-selector-price">
                                        <bdi>
                                            {Number.isFinite(
                                                Number(plan.priceMonthly),
                                            )
                                                ? plan.priceMonthly
                                                : '—'}{' '}
                                            {plan.currency}
                                        </bdi>
                                        <span>/ {t('monthly')}</span>
                                    </span>
                                </label>
                            ))}
                        </div>
                    </fieldset>
                    {activePlan && (
                        <PlanEditor
                            plan={activePlan}
                            metadata={metadata}
                            saving={savingPlanId === activePlan.id}
                            onChange={(patch) =>
                                setPlans((current) =>
                                    current.map((plan) =>
                                        plan.id === activePlan.id
                                            ? { ...plan, ...patch }
                                            : plan,
                                    ),
                                )
                            }
                            onToggleFeature={(key) =>
                                toggleFeature(activePlan.id, key)
                            }
                            onLimitChange={(key, value) =>
                                handleLimitChange(activePlan.id, key, value)
                            }
                            onSave={() =>
                                setConfirmModal({
                                    isOpen: true,
                                    plan: activePlan,
                                })
                            }
                        />
                    )}
                </>
            )}
            <ConfirmationModal
                isOpen={confirmModal.isOpen}
                title={t('admin.updateConfirmationTitle')}
                message={t('admin.updateConfirmationDescription', {
                    name: t(`plans.${confirmModal.plan?.name}.name`),
                })}
                confirmLabel={t('admin.confirmUpdate')}
                cancelLabel={t('admin.cancelUpdate')}
                onConfirm={() => {
                    if (confirmModal.plan)
                        handleUpdatePlan(
                            confirmModal.plan.id,
                            getPlanUpdate(
                                confirmModal.plan,
                                originalPlansRef.current.find(
                                    (plan) => plan.id === confirmModal.plan?.id,
                                ),
                            ),
                        );
                    setConfirmModal({ isOpen: false, plan: null });
                }}
                onCancel={() => setConfirmModal({ isOpen: false, plan: null })}
                isLoading={savingPlanId === confirmModal.plan?.id}
            />
        </div>
    );
};

export default PlansManagement;
