import LoadingSkeleton from '../../../components/common/LoadingSkeleton';
import WorkspaceDialog from '../../../components/ui/WorkspaceDialog';
import React, { useEffect, useState } from 'react';
import { ConfirmModal } from '../../../components/ConfirmModal';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
    ChevronLeft,
    Package,
    Truck,
    CheckCircle,
    XCircle,
    Mail,
    Phone,
    Clock,
    ShieldCheck,
    User,
    MapPin,
    Edit,
    Calendar,
    ExternalLink,
    Map,
    ArrowRightLeft,
    UserMinus,
    UserPlus,
    MessageSquare,
    ShieldAlert,
    X,
} from 'lucide-react';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import {
    getDriverById,
    adminToggleDriverAvailability,
    adminToggleDriverBusy,
    cancelHiringRequest,
    respondToResignation,
    initiateTransition,
    respondToTransition,
    verifyDriver,
} from '../api/delivery-drivers.api';
import { useLanguage } from '../../../contexts/LanguageContext';
import { useAuth } from '../../../contexts/AuthContext';
import { useCache } from '../../../contexts/CacheContext';
import { invalidateOrderCycleCaches } from '../../../contexts/operational-cache';
import { UserRole } from '../../../types/user-role';
import { Permissions } from '../../../types/permissions';
import { toast } from '../../../utils/toast';
import clsx from 'clsx';

// Modern Stat Card with Gradient Subtle Accent
const StatCard = ({ title, value, icon: Icon, color, trend }: any) => {
    const colorClasses: any = {
        emerald:
            'from-emerald-50 to-emerald-100/30 text-emerald-700 border-emerald-100 dark:from-emerald-900/20 dark:to-emerald-900/5 dark:text-emerald-400 dark:border-emerald-800',
        blue: 'from-blue-50 to-blue-100/30 text-primary border-primary/20 dark:from-blue-900/20 dark:to-blue-900/5 dark:text-primary dark:border-primary/20',
        orange: 'from-orange-50 to-orange-100/30 text-orange-700 border-orange-100 dark:from-orange-900/20 dark:to-orange-900/5 dark:text-orange-400 dark:border-orange-800',
        red: 'from-rose-50 to-rose-100/30 text-rose-700 border-rose-100 dark:from-rose-900/20 dark:to-rose-900/5 dark:text-rose-400 dark:border-rose-800',
        indigo: 'from-indigo-50 to-indigo-100/30 text-primary border-primary/20 dark:from-indigo-900/20 dark:to-indigo-900/5 dark:text-primary dark:border-primary/20',
    };

    return (
        <div
            className={
                'workspace-panel ' +
                (clsx(
                    'relative overflow-hidden bg-white dark:bg-slate-900 p-5 border border-slate-200 dark:border-slate-800 shadow-none transition-all   group rounded-lg',
                ) || '')
            }
        >
            <div className="flex justify-between items-start relative z-10">
                <div>
                    <p className="text-slate-500 dark:text-slate-500 text-xs font-semibold   mb-1">
                        {title}
                    </p>
                    <h3 className="workspace-card-title text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums tracking-tight">
                        {value}
                    </h3>
                </div>
                <div
                    className={clsx(
                        'p-2 rounded-lg bg-primary/5',
                        colorClasses[color] || colorClasses.indigo,
                    )}
                >
                    <Icon size={20} strokeWidth={2.5} />
                </div>
            </div>
            {/* Background Decorative Element */}
            <div className="absolute -right-2 -bottom-2 opacity-[0.03] dark:opacity-[0.05] group-hover:opacity-[0.07] transition-opacity">
                <Icon size={80} strokeWidth={1} />
            </div>
        </div>
    );
};

// Modern Detail Section Card
const DetailCard = ({
    title,
    icon: Icon,
    children,
    className,
    action,
}: any) => (
    <div
        className={
            'workspace-panel ' +
            (clsx(
                'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-none rounded-lg flex flex-col overflow-hidden',
                className,
            ) || '')
        }
    >
        <div className="px-6 py-4 border-b border-slate-50 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/30">
            <div className="flex items-center gap-2.5">
                <div className="workspace-panel p-1.5 bg-white dark:bg-slate-800 rounded shadow-none border border-slate-100 dark:border-slate-700 text-primary dark:text-primary">
                    <Icon size={16} strokeWidth={2.5} />
                </div>
                <h3 className="workspace-card-title text-xs font-semibold   text-slate-800 dark:text-slate-200">
                    {title}
                </h3>
            </div>
            {action && <div>{action}</div>}
        </div>
        <div className="p-6 h-full font-medium">{children}</div>
    </div>
);

const DriverDetail: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { t } = useTranslation(['common', 'delivery']);
    const { isRTL } = useLanguage();
    const { user: authUser, hasPermission } = useAuth();
    const { invalidateCache } = useCache();
    const [driver, setDriver] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [toggling, setToggling] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const location = useLocation();
    const backUrl = location.state?.from || '/delivery-drivers';

    const isSystemAdmin =
        authUser?.role === UserRole.ADMIN ||
        authUser?.role === UserRole.SUPER_ADMIN;

    // Store levels can only edit store drivers. System admins can edit both.
    const canEdit =
        hasPermission(Permissions.DELIVERY_DRIVERS_UPDATE) &&
        (isSystemAdmin ||
            driver?.deliveryProfile?.driverType === 'STORE_DRIVER');

    const canToggleAvailability =
        hasPermission(Permissions.DELIVERY_DRIVERS_UPDATE) &&
        driver?.deliveryProfile?.driverType === 'STORE_DRIVER';

    const canToggleBusy = hasPermission(Permissions.DELIVERY_DRIVERS_UPDATE);

    const handleToggleAvailability = async () => {
        if (!id) return;
        setToggling(true);
        try {
            await adminToggleDriverAvailability(id);
            invalidateOrderCycleCaches(invalidateCache);
            const response: any = await getDriverById(id);
            setDriver(response.data || response);
            toast.success(t('statusUpdated', 'Status updated successfully'));
        } catch (err) {
            console.error('Failed to toggle availability status:', err);
            toast.error(t('errorUpdatingStatus', 'Failed to update status'));
        } finally {
            setToggling(false);
        }
    };

    const handleToggleBusy = async () => {
        if (!id) return;
        setToggling(true);
        try {
            await adminToggleDriverBusy(id);
            invalidateOrderCycleCaches(invalidateCache);
            const response: any = await getDriverById(id);
            setDriver(response.data || response);
            toast.success(t('statusUpdated', 'Status updated successfully'));
        } catch (err) {
            console.error('Failed to toggle busy status:', err);
            toast.error(t('errorUpdatingStatus', 'Failed to update status'));
        } finally {
            setToggling(false);
        }
    };

    const [cancelling, setCancelling] = useState(false);
    const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
    const [transitioning, setTransitioning] = useState(false);
    const [actionModal, setActionModal] = useState<{
        isOpen: boolean;
        type:
            | 'CONVERT_TO_STORE_DRIVER'
            | 'CONVERT_TO_FREELANCER'
            | 'APPROVE_RESIGNATION'
            | 'REJECT_RESIGNATION'
            | null;
        notes?: string;
        rejectionReason?: string;
    }>({ isOpen: false, type: null });

    const [verificationModal, setVerificationModal] = useState<{
        isOpen: boolean;
        status: string;
        rejectionReason: string;
        notes: string;
    }>({ isOpen: false, status: '', rejectionReason: '', notes: '' });

    const [verifying, setVerifying] = useState(false);

    const confirmVerification = async () => {
        if (!id) return;
        setVerifying(true);
        try {
            const reason =
                verificationModal.status === 'REJECTED'
                    ? verificationModal.rejectionReason
                    : undefined;
            await verifyDriver(
                id,
                verificationModal.status,
                verificationModal.notes,
                reason,
            );
            toast.success(
                t(
                    'verificationSuccess',
                    'Driver verification updated successfully',
                ),
            );
            setVerificationModal({ ...verificationModal, isOpen: false });

            invalidateOrderCycleCaches(invalidateCache);
            // Refresh driver data
            const response: any = await getDriverById(id);
            setDriver(response.data || response);
        } catch (error) {
            console.error('Failed to verify driver', error);
            toast.error(
                t('verificationError', 'Failed to update verification status'),
            );
        } finally {
            setVerifying(false);
        }
    };

    const handleTransition = async () => {
        if (!id || !actionModal.type) return;
        setTransitioning(true);
        try {
            if (actionModal.type === 'CONVERT_TO_STORE_DRIVER') {
                await initiateTransition({
                    deliveryId: id,
                    type: 'TO_STORE_DRIVER',
                    notes: actionModal.notes,
                });
                toast.success(
                    t(
                        'delivery:drivers.transition.offer_sent',
                        'Store driver offer sent successfully',
                    ),
                );
            } else if (actionModal.type === 'CONVERT_TO_FREELANCER') {
                await initiateTransition({
                    deliveryId: id,
                    type: 'TO_FREELANCER',
                    notes: actionModal.notes,
                });
                toast.success(
                    t(
                        'delivery:drivers.transition.request_sent',
                        'Request to become freelancer sent',
                    ),
                );
            } else if (actionModal.type === 'APPROVE_RESIGNATION') {
                await respondToResignation(id, true);
            invalidateOrderCycleCaches(invalidateCache);
                toast.success(
                    t(
                        'delivery:drivers.resignation.approved',
                        'Resignation approved',
                    ),
                );
                navigate(backUrl);
                return;
            } else if (actionModal.type === 'REJECT_RESIGNATION') {
                await respondToResignation(
                    id,
                    false,
                    actionModal.rejectionReason,
                );
                toast.success(
                    t(
                        'delivery:drivers.resignation.rejected',
                        'Resignation rejected',
                    ),
                );
            }

            invalidateOrderCycleCaches(invalidateCache);
            // Refresh driver data
            const response: any = await getDriverById(id);
            setDriver(response.data || response);
        } catch (err: any) {
            console.error('Transition action failed:', err);
            toast.error(err.response?.data?.message || t('common.error'));
        } finally {
            setTransitioning(false);
            setActionModal({ isOpen: false, type: null });
        }
    };

    const handleCancelHiringRequest = async () => {
        if (!driver?.storeDriverRequestId) return;

        setIsCancelModalOpen(true);
    };

    const confirmCancelHiring = async () => {
        if (!driver?.storeDriverRequestId) return;
        setIsCancelModalOpen(false);
        setCancelling(true);
        try {
            await cancelHiringRequest(driver.storeDriverRequestId);
            invalidateOrderCycleCaches(invalidateCache);
            toast.success(
                t(
                    'delivery:drivers.drivers.cancel_hiring_success',
                    'Hiring request cancelled successfully',
                ),
            );
            navigate(backUrl);
        } catch (err: any) {
            console.error('Failed to cancel hiring request:', err);
            toast.error(
                t(
                    'delivery:drivers.drivers.cancel_hiring_failed',
                    'Failed to cancel hiring request',
                ),
            );
        } finally {
            setCancelling(false);
        }
    };

    useEffect(() => {
        const fetchDriverDetail = async () => {
            if (!id) return;
            setLoading(true);
            try {
                const response = await getDriverById(id);
                setDriver(response.data || response);
                setError(null);
            } catch (err: any) {
                console.error('Failed to fetch driver details:', err);
                setError(t('failedToLoad'));
            } finally {
                setLoading(false);
            }
        };

        fetchDriverDetail();
    }, [id, t]);

    const getStatusBadge = (status: string) => {
        const baseClass =
            'inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-semibold   rounded-lg border transition-all';
        switch (status) {
            case 'VERIFIED':
                return (
                    <span
                        className={`${baseClass} bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800/50`}
                    >
                        <ShieldCheck size={12} strokeWidth={2.5} />{' '}
                        {t('delivery:drivers.verification.verified')}
                    </span>
                );
            case 'UNDER_REVIEW':
                return (
                    <span
                        className={`${baseClass} bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800/50`}
                    >
                        <Clock size={12} strokeWidth={2.5} />{' '}
                        {t('delivery:drivers.verification.under_review')}
                    </span>
                );
            case 'REJECTED':
                return (
                    <span
                        className={`${baseClass} bg-rose-50 text-rose-700 border-rose-100 dark:bg-rose-900/30 dark:text-rose-400 dark:border-rose-800/50`}
                    >
                        <XCircle size={12} strokeWidth={2.5} />{' '}
                        {t('delivery:drivers.verification.rejected')}
                    </span>
                );
            case 'PENDING':
                return (
                    <span
                        className={`${baseClass} bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800/50`}
                    >
                        <Clock size={12} strokeWidth={2.5} />{' '}
                        {t('delivery:drivers.hiring_status.pending', 'Pending')}
                    </span>
                );
            case 'ACCEPTED':
                return (
                    <span
                        className={`${baseClass} bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800/50`}
                    >
                        <CheckCircle size={12} strokeWidth={2.5} />{' '}
                        {t('verificationStatuses.ACCEPTED', 'Accepted')}
                    </span>
                );
            case 'REMOVED':
                return (
                    <span
                        className={`${baseClass} bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-500 dark:border-slate-700`}
                    >
                        <XCircle size={12} strokeWidth={2.5} />{' '}
                        {t('verificationStatuses.REMOVED', 'Removed')}
                    </span>
                );
            case 'CANCELLED':
            case 'RESIGNATION_PENDING':
                return (
                    <span
                        className={`${baseClass} bg-rose-50 text-rose-700 border-rose-100 dark:bg-rose-900/30 dark:text-rose-400 dark:border-rose-800/50`}
                    >
                        <Clock size={12} strokeWidth={2.5} />{' '}
                        {t(
                            'delivery:drivers.hiring_status.resignation_pending',
                            'Resignation Pending',
                        )}
                    </span>
                );
            default:
                return (
                    <span
                        className={`${baseClass} bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-500 dark:border-slate-700`}
                    >
                        {status}
                    </span>
                );
        }
    };

    if (loading) return <LoadingSkeleton />;

    if (error || !driver) {
        return (
            <div className="p-10 text-center">
                <div className="bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 p-6 border border-rose-100 dark:border-rose-900/30 font-semibold inline-block rounded-lg">
                    {error || t('noDataAvailable')}
                </div>
                <div className="mt-6">
                    <button
                        onClick={() => navigate(backUrl)}
                        className="workspace-button flex items-center gap-2 mx-auto text-primary dark:text-primary font-semibold   text-sm  transition-transform duration-200"
                        aria-label={String(t('back'))}
                    >
                        <ChevronLeft size={18} className="rtl:rotate-180" />{' '}
                        {t('back')}
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="workspace-page min-h-screen bg-slate-50/50 dark:bg-slate-950 p-6 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* Top Bar Navigation */}
            <div className="flex items-center justify-between">
                <button
                    onClick={() => navigate(backUrl)}
                    className="workspace-button group flex items-center gap-2 text-slate-500 hover:text-primary dark:text-slate-500 dark:hover:text-primary transition-colors"
                    aria-label={String(t('back'))}
                >
                    <div className="workspace-panel p-2 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 group-hover:border-primary/20 dark:group-hover:border-primary/20 shadow-none transition-all">
                        <ChevronLeft size={18} className="rtl:rotate-180" />
                    </div>
                    <span className="text-sm font-semibold  ">{t('back')}</span>
                </button>

                {canEdit && (
                    <button
                        onClick={() =>
                            navigate(`/delivery-drivers/edit/${driver.id}`, {
                                state: { from: backUrl },
                            })
                        }
                        className="workspace-button flex items-center gap-2 px-6 py-2.5 bg-primary hover:bg-primary text-white font-semibold rounded-lg shadow-none shadow-none dark:shadow-none transition-all text-sm active:scale-95"
                        aria-label={String(t('delivery:drivers.edit_title'))}
                    >
                        <Edit size={16} />
                        {t('delivery:drivers.edit_title')}
                    </button>
                )}
            </div>

            {/* Profile Overview Banner */}
            <div className="relative group">
                <div className="absolute inset-0 bg-primary   rounded-lg opacity-10 group-hover:opacity-15 transition-opacity blur-xl shadow-none -z-10" />
                <div className="workspace-panel bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 rounded-lg shadow-none relative overflow-hidden">
                    {/* Abstract background pattern */}
                    <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 dark:bg-primary rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl -z-0" />

                    <div className="flex flex-col md:flex-row items-center gap-8 relative z-10">
                        <div className="relative">
                            <div className="w-32 h-32 rounded-lg border-4 border-slate-50 dark:border-slate-800 overflow-hidden shadow-none bg-slate-100 dark:bg-slate-800 ring-1 ring-slate-200 dark:ring-slate-700">
                                {driver.deliveryProfile?.avatarUrl ? (
                                    <img
                                        src={driver.deliveryProfile.avatarUrl}
                                        alt={driver.name}
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-slate-500 text-5xl font-semibold bg-slate-50 dark:bg-slate-800">
                                        {driver.name?.charAt(0)}
                                    </div>
                                )}
                            </div>
                            <div
                                className={clsx(
                                    'absolute -bottom-2 -inset-inline-end-2 w-8 h-8 rounded-lg border-4 border-white dark:border-slate-900 shadow-none flex items-center justify-center',
                                    driver.deliveryProfile
                                        ?.isAvailableForWork &&
                                        driver.isAvailableForCurrentStore !==
                                            false
                                        ? 'bg-emerald-500'
                                        : 'bg-slate-400',
                                )}
                                title={
                                    driver.deliveryProfile
                                        ?.isAvailableForWork &&
                                    driver.isAvailableForCurrentStore !== false
                                        ? t('delivery:status.online')
                                        : t('delivery:status.offline')
                                }
                            >
                                {driver.deliveryProfile?.isAvailableForWork &&
                                driver.isAvailableForCurrentStore !== false ? (
                                    <CheckCircle
                                        size={16}
                                        className="text-white"
                                    />
                                ) : (
                                    <XCircle size={16} className="text-white" />
                                )}
                            </div>
                        </div>

                        <div className="flex-1 text-center md:text-start">
                            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mb-2">
                                <h1 className="workspace-page-title text-3xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight  leading-tight">
                                    {driver.name}
                                </h1>
                                {getStatusBadge(
                                    driver.deliveryProfile
                                        ?.verificationStatus ||
                                        driver.storeDriverStatus,
                                )}
                            </div>
                            <p className="text-slate-500 lowercase font-medium text-lg flex items-center justify-center md:justify-start gap-2">
                                <span className="">@</span>
                                {driver.username}
                                <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
                                <span className="text-xs   font-semibold text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                                    {driver.deliveryProfile?.driverType ===
                                    'FREELANCER'
                                        ? t('driverTypes.FREELANCER')
                                        : t('driverTypes.STORE_DRIVER')}
                                </span>
                                {driver.storeDriverStatus && (
                                    <>
                                        <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
                                        <span
                                            className={clsx(
                                                'text-[11px] font-semibold   px-2 py-0.5 rounded border transition-all',
                                                driver.storeDriverStatus ===
                                                    'ACCEPTED'
                                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800/50'
                                                    : driver.storeDriverStatus ===
                                                            'REMOVED' ||
                                                        driver.storeDriverStatus ===
                                                            'REJECTED'
                                                      ? 'bg-rose-50 text-rose-700 border-rose-100 dark:bg-rose-900/30 dark:text-rose-400 dark:border-rose-800/50'
                                                      : 'bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800/50',
                                            )}
                                        >
                                            {
                                                t(
                                                    `delivery:drivers.hiring_status.${driver.storeDriverStatus.toLowerCase()}`,
                                                    driver.storeDriverStatus,
                                                ) as string
                                            }
                                        </span>
                                    </>
                                )}
                            </p>

                            <div className="mt-6 flex flex-wrap items-center justify-center md:justify-start gap-6">
                                <div className="flex items-center gap-2 px-4 py-2 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-700/50">
                                    <Calendar
                                        size={14}
                                        className="text-primary"
                                    />
                                    <div className="text-[11px] text-slate-500  font-semibold  leading-none">
                                        {t('fields.joined_at')}
                                        <div className="text-xs text-slate-700 dark:text-slate-200 mt-0.5 font-semibold">
                                            {new Date(
                                                driver.joinedAt,
                                            ).toLocaleDateString(
                                                isRTL ? 'ar-EG' : 'en-US',
                                                {
                                                    numberingSystem: 'latn',
                                                    year: 'numeric',
                                                    month: 'short',
                                                },
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 px-4 py-2 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-700/50">
                                    <Phone size={14} className="text-primary" />
                                    <div className="text-[11px] text-slate-500  font-semibold  leading-none">
                                        {t('fields.phone')}
                                        <div className="text-xs text-slate-700 dark:text-slate-200 mt-0.5 font-semibold">
                                            {driver.phone}
                                        </div>
                                    </div>
                                </div>
                                {driver.deliveryProfile?.driverType ===
                                    'FREELANCER' &&
                                    driver.storeDriverStatus === 'PENDING' && (
                                        <button
                                            onClick={handleCancelHiringRequest}
                                            disabled={cancelling}
                                            className="workspace-button flex items-center gap-2 px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-900/20 dark:hover:bg-rose-900/40 dark:text-rose-400 rounded-lg border border-rose-100 dark:border-rose-900/30 transition-all text-[11px] font-semibold   disabled:opacity-50"
                                            aria-label={String(
                                                t(
                                                    'delivery:drivers.drivers.cancel_hiring',
                                                    'Cancel Application',
                                                ),
                                            )}
                                        >
                                            {cancelling ? (
                                                <LoadingSpinner
                                                    size="sm"
                                                    fullHeight={false}
                                                />
                                            ) : (
                                                <XCircle size={14} />
                                            )}
                                            {t(
                                                'delivery:drivers.drivers.cancel_hiring',
                                                'Cancel Application',
                                            )}
                                        </button>
                                    )}
                                {driver.deliveryProfile?.driverType ===
                                    'FREELANCER' &&
                                    driver.storeDriverStatus === 'ACCEPTED' && (
                                        <div className="flex flex-col gap-2">
                                            <button
                                                onClick={() =>
                                                    setActionModal({
                                                        isOpen: true,
                                                        type: 'CONVERT_TO_STORE_DRIVER',
                                                    })
                                                }
                                                disabled={transitioning}
                                                className="workspace-button flex items-center gap-2 px-4 py-2 bg-primary/5 hover:bg-primary/10 text-primary dark:bg-primary dark:hover:bg-primary dark:text-primary rounded-lg border border-primary/20 dark:border-primary/30 transition-all text-[11px] font-semibold   disabled:opacity-50"
                                            >
                                                {transitioning ? (
                                                    <LoadingSpinner
                                                        size="sm"
                                                        fullHeight={false}
                                                    />
                                                ) : (
                                                    <ArrowRightLeft size={14} />
                                                )}
                                                {driver.pendingTransition
                                                    ? t(
                                                          'delivery:drivers.transition.resend_store_driver_offer',
                                                          'Resend Store Driver Offer',
                                                      )
                                                    : t(
                                                          'delivery:drivers.transition.make_store_driver',
                                                          'Make Store Driver',
                                                      )}
                                            </button>
                                            {driver.pendingTransition && (
                                                <div className="text-[11px] text-primary font-semibold flex items-center gap-1">
                                                    <Clock size={12} />
                                                    {t(
                                                        'delivery:drivers.transition.offer_pending',
                                                        'Offer Pending Response',
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    )}
                            </div>

                            {driver.storeDriverStatus ===
                                'RESIGNATION_PENDING' && (
                                <div className="mt-6 p-4 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 rounded-lg max-w-2xl">
                                    <div className="flex items-center gap-2 text-rose-700 dark:text-rose-400 mb-3">
                                        <ShieldAlert size={18} />
                                        <span className="text-sm font-semibold  ">
                                            {t(
                                                'delivery:drivers.resignation.request_received',
                                            )}
                                        </span>
                                    </div>
                                    {driver.resignationReason && (
                                        <div className="workspace-panel mb-4 p-3 bg-white/80 dark:bg-slate-900/80 rounded border border-rose-200/50 dark:border-rose-900/30 text-sm text-slate-700 dark:text-slate-500 italic border-s-4 border-s-rose-500">
                                            "{driver.resignationReason}"
                                        </div>
                                    )}
                                    <div className="flex flex-wrap items-center gap-3">
                                        <button
                                            onClick={() =>
                                                setActionModal({
                                                    isOpen: true,
                                                    type: 'APPROVE_RESIGNATION',
                                                })
                                            }
                                            className="workspace-button px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold   rounded transition-all shadow-none shadow-none active:scale-95"
                                            aria-label={String(t('accept'))}
                                        >
                                            {t('accept')}
                                        </button>
                                        <button
                                            onClick={() =>
                                                setActionModal({
                                                    isOpen: true,
                                                    type: 'REJECT_RESIGNATION',
                                                })
                                            }
                                            className="workspace-button px-6 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold   rounded transition-all shadow-none shadow-none active:scale-95"
                                            aria-label={String(t('reject'))}
                                        >
                                            {t('reject')}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Performance Metrics Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
                <StatCard
                    title={t('delivery:drivers.stats.on_the_way_orders')}
                    value={driver.onTheWayOrdersCount || 0}
                    icon={Package}
                    color="orange"
                />
                <StatCard
                    title={t('delivery:drivers.stats.delivered_orders')}
                    value={driver.deliveredOrdersCount || 0}
                    icon={CheckCircle}
                    color="emerald"
                />
                <StatCard
                    title={t(
                        'delivery:drivers.stats.returned_orders',
                        'Returned Orders',
                    )}
                    value={driver.returnedOrdersCount || 0}
                    icon={MapPin}
                    color="blue"
                />
                <StatCard
                    title={t('delivery:drivers.stats.cancelled_orders')}
                    value={driver.cancelledOrdersCount || 0}
                    icon={XCircle}
                    color="red"
                />
                <StatCard
                    title={t('delivery:drivers.stats.total_orders')}
                    value={driver.totalOrdersCount || 0}
                    icon={Truck}
                    color="indigo"
                />
            </div>

            {/* Detailed Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Left Side: Status, Vehicle & Operating Regions */}
                <div className="lg:col-span-4 space-y-8">
                    {/* Availability Card */}
                    <DetailCard title={t('fields.status')} icon={Clock}>
                        <div className="space-y-6">
                            <div className="group/item">
                                <div className="flex items-center justify-between mb-3">
                                    <span className="text-[11px] font-semibold text-slate-500  ">
                                        {t('fields.availability')}
                                    </span>
                                    <div className="flex items-center gap-3">
                                        {canToggleAvailability && (
                                            <label
                                                className={
                                                    'workspace-label ' +
                                                    (clsx(
                                                        'relative inline-flex items-center',
                                                        !toggling
                                                            ? 'cursor-pointer'
                                                            : 'cursor-default',
                                                    ) || '')
                                                }
                                            >
                                                <input
                                                    type="checkbox"
                                                    className="workspace-choice sr-only peer"
                                                    checked={
                                                        driver.deliveryProfile
                                                            ?.isAvailableForWork
                                                    }
                                                    onChange={
                                                        handleToggleAvailability
                                                    }
                                                    disabled={toggling}
                                                    aria-label={String(
                                                        t(
                                                            'fields.availability',
                                                        ),
                                                    )}
                                                />
                                                <div className="w-12 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary dark:peer-checked:bg-primary shadow-none transition-all"></div>
                                            </label>
                                        )}
                                        <div
                                            className={clsx(
                                                'flex items-center gap-2 px-2.5 py-1 rounded-lg text-[11px] font-semibold   transition-all',
                                                driver.deliveryProfile
                                                    ?.isAvailableForWork &&
                                                    driver.isAvailableForCurrentStore !==
                                                        false
                                                    ? 'bg-emerald-50 text-emerald-600 border border-emerald-100 dark:bg-emerald-900/20 dark:border-emerald-800/50'
                                                    : 'bg-slate-100 text-slate-500 border border-slate-200 dark:bg-slate-800 dark:border-slate-700',
                                            )}
                                        >
                                            <span
                                                className={clsx(
                                                    'w-2 h-2 rounded-full',
                                                    driver.deliveryProfile
                                                        ?.isAvailableForWork &&
                                                        driver.isAvailableForCurrentStore !==
                                                            false
                                                        ? 'bg-emerald-500 animate-pulse'
                                                        : 'bg-slate-400',
                                                )}
                                            />
                                            {driver.deliveryProfile
                                                ?.isAvailableForWork &&
                                            driver.isAvailableForCurrentStore !==
                                                false
                                                ? t('delivery:status.online')
                                                : t('delivery:status.offline')}
                                        </div>
                                    </div>
                                </div>
                                <div className="p-3 bg-slate-50 dark:bg-slate-800/80 rounded-lg border border-slate-100 dark:border-slate-800/50 text-xs text-slate-500 dark:text-slate-500 leading-relaxed transition-colors group-hover/item:border-primary/20 dark:group-hover/item:border-primary/40">
                                    {driver.deliveryProfile
                                        ?.isAvailableForWork &&
                                    driver.isAvailableForCurrentStore !== false
                                        ? t('delivery:status.online_desc')
                                        : t('delivery:status.offline_desc')}
                                </div>
                            </div>

                            <div className="group/item pt-6 border-t border-slate-50 dark:border-slate-800">
                                <div className="flex items-center justify-between mb-3">
                                    <span className="text-[11px] font-semibold text-slate-500  ">
                                        {t('delivery:status.busy')}
                                    </span>
                                    <div className="flex items-center gap-3">
                                        {canToggleBusy && (
                                            <label
                                                className={
                                                    'workspace-label ' +
                                                    (clsx(
                                                        'relative inline-flex items-center',
                                                        !toggling
                                                            ? 'cursor-pointer'
                                                            : 'cursor-default',
                                                    ) || '')
                                                }
                                            >
                                                <input
                                                    type="checkbox"
                                                    className="workspace-choice sr-only peer"
                                                    checked={driver.isBusy}
                                                    onChange={handleToggleBusy}
                                                    disabled={toggling}
                                                    aria-label={String(
                                                        t(
                                                            'delivery:status.busy',
                                                        ),
                                                    )}
                                                />
                                                <div className="w-12 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500 dark:peer-checked:bg-amber-500 shadow-none transition-all"></div>
                                            </label>
                                        )}
                                        <div
                                            className={clsx(
                                                'flex items-center gap-2 px-2.5 py-1 rounded-lg text-[11px] font-semibold   transition-all',
                                                driver.isBusy
                                                    ? 'bg-amber-50 text-amber-600 border border-amber-100 dark:bg-amber-900/20 dark:border-emerald-800/50'
                                                    : 'bg-emerald-50 text-emerald-600 border border-emerald-100 dark:bg-emerald-900/20 dark:border-emerald-800/50',
                                            )}
                                        >
                                            <span
                                                className={clsx(
                                                    'w-2 h-2 rounded-full',
                                                    driver.isBusy
                                                        ? 'bg-amber-500 animate-pulse'
                                                        : 'bg-emerald-500',
                                                )}
                                            />
                                            {driver.isBusy
                                                ? t('delivery:status.busy')
                                                : t(
                                                      'delivery:status.available',
                                                  )}
                                        </div>
                                    </div>
                                </div>
                                <div className="p-3 bg-slate-50 dark:bg-slate-800/80 rounded-lg border border-slate-100 dark:border-slate-800/50 text-xs text-slate-500 dark:text-slate-500 leading-relaxed transition-colors group-hover/item:border-primary/20 dark:group-hover/item:border-primary/40">
                                    {driver.isBusy
                                        ? t('delivery:status.busy_desc')
                                        : t('delivery:status.available_desc')}
                                </div>
                            </div>
                        </div>
                    </DetailCard>

                    {/* Vehicle Details Card */}
                    <DetailCard
                        title={t('delivery:drivers.vehicle_details')}
                        icon={Truck}
                    >
                        <div className="space-y-4">
                            <div className="flex justify-between items-center group/v">
                                <span className="text-[11px] font-semibold text-slate-500  ">
                                    {t('delivery:drivers.vehicle_type')}
                                </span>
                                <div className="flex items-center gap-2 group-hover/v:translate-x-[-4px] transition-transform">
                                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200  tracking-tight tabular-nums">
                                        {driver.deliveryProfile?.vehicleType
                                            ? t(
                                                  'vehicle_types.' +
                                                      driver.deliveryProfile
                                                          .vehicleType,
                                              )
                                            : t('notSet')}
                                    </span>
                                </div>
                            </div>
                            <div className="flex justify-between items-center group/v pt-4 border-t border-slate-50 dark:border-slate-800">
                                <span className="text-[11px] font-semibold text-slate-500  ">
                                    {t('delivery:drivers.plate_number')}
                                </span>
                                <div className="flex items-center gap-2 group-hover/v:translate-x-[-4px] transition-transform">
                                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200   tabular-nums bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded">
                                        {driver.deliveryProfile
                                            ?.vehiclePlateNumber || t('notSet')}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </DetailCard>

                    {/* Contact Card (Dark Theme) */}
                    <div className="bg-slate-900 text-white p-6 rounded-lg shadow-none relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rotate-45 translate-x-1/2 -translate-y-1/2 group-hover:bg-primary/20 transition-all duration-1000" />
                        <h3 className="workspace-card-title text-xs font-semibold   mb-6 flex items-center gap-2 border-b border-white/10 pb-4 relative z-10">
                            <User
                                size={16}
                                className="text-primary"
                                strokeWidth={2.5}
                            />{' '}
                            {t('fields.contact')}
                        </h3>
                        <div className="space-y-5 relative z-10">
                            <a
                                href={`mailto:${driver.email}`}
                                className="flex items-center gap-4 hover:bg-white/5 p-2 rounded transition-colors group/e"
                            >
                                <div className="p-2 bg-primary/20 rounded text-primary group-hover/e:scale-110 transition-transform">
                                    <Mail size={16} strokeWidth={2} />
                                </div>
                                <div>
                                    <p className="text-[9px] font-semibold text-white/80  ">
                                        {t('fields.email')}
                                    </p>
                                    <p className="text-xs font-semibold mt-0.5 break-all ">
                                        {driver.email}
                                    </p>
                                </div>
                                <ExternalLink
                                    size={12}
                                    className="ml-auto opacity-0 group-hover/e: transition-opacity"
                                />
                            </a>
                            <a
                                href={`tel:${driver.phone}`}
                                className="flex items-center gap-4 hover:bg-white/5 p-2 rounded transition-colors group/p"
                            >
                                <div className="p-2 bg-emerald-500/20 rounded text-emerald-400 group-hover/p:scale-110 transition-transform">
                                    <Phone size={16} strokeWidth={2} />
                                </div>
                                <div>
                                    <p className="text-[9px] font-semibold text-white/80  ">
                                        {t('fields.phone')}
                                    </p>
                                    <p className="text-xs font-semibold mt-0.5 ">
                                        {driver.phone}
                                    </p>
                                </div>
                                <ExternalLink
                                    size={12}
                                    className="ml-auto opacity-0 group-hover/p: transition-opacity"
                                />
                            </a>
                        </div>
                    </div>
                </div>

                {/* Right Side: Verification Documents & Regions */}
                <div className="lg:col-span-8 space-y-8">
                    {/* Identity Verification */}
                    <DetailCard
                        title={t('delivery:drivers.identity_verification')}
                        icon={ShieldCheck}
                    >
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {driver.deliveryProfile?.driverType ===
                                'FREELANCER' &&
                            driver.storeDriverStatus !== 'ACCEPTED' ? (
                                <div className="col-span-full py-12 px-6 bg-slate-50 dark:bg-slate-800/30 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg text-center space-y-3">
                                    <div className="w-12 h-12 bg-primary/5 dark:bg-primary text-primary rounded-full flex items-center justify-center mx-auto shadow-none">
                                        <ShieldCheck
                                            size={24}
                                            strokeWidth={2}
                                        />
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-500   mb-1">
                                            {t(
                                                'delivery:drivers.identity_verification',
                                            )}
                                        </p>
                                        <p className="text-xs text-slate-500 dark:text-slate-500 font-medium max-w-sm mx-auto leading-relaxed">
                                            {t(
                                                'delivery:drivers.drivers.pending_freelancer_docs_msg',
                                                'Identity documents will be visible once the hiring request status is ACCEPTED.',
                                            )}
                                        </p>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    <div className="space-y-3 group/doc">
                                        <div className="flex items-center justify-between">
                                            <p className="text-[11px] font-semibold  text-slate-500  leading-none">
                                                {t('delivery:drivers.id_front')}
                                            </p>
                                            <div className="p-1 bg-slate-100 dark:bg-slate-800 rounded opacity-0 group-hover/doc:opacity-100 transition-opacity">
                                                <ExternalLink size={10} />
                                            </div>
                                        </div>
                                        <div className="aspect-[3/2] rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 flex items-center justify-center relative shadow-none group-hover/doc:shadow-md transition-all group-hover/doc:border-primary/20 dark:group-hover/doc:border-primary/50">
                                            {driver.deliveryProfile
                                                ?.identityImageFrontUrl ? (
                                                <a
                                                    href={
                                                        driver.deliveryProfile
                                                            .identityImageFrontUrl
                                                    }
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="w-full h-full cursor-pointer"
                                                >
                                                    <img
                                                        src={
                                                            driver
                                                                .deliveryProfile
                                                                .identityImageFrontUrl
                                                        }
                                                        alt="Identity Front"
                                                        className="w-full h-full object-cover transition-transform duration-700 hover:scale-110"
                                                    />
                                                </a>
                                            ) : (
                                                <div className="flex flex-col items-center gap-2 text-slate-500">
                                                    <ShieldCheck
                                                        size={32}
                                                        strokeWidth={1.5}
                                                    />
                                                    <span className="text-[9px] font-semibold  tracking-tight ">
                                                        {t(
                                                            'noDocument',
                                                            'No Document',
                                                        )}
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    <div className="space-y-3 group/doc">
                                        <div className="flex items-center justify-between">
                                            <p className="text-[11px] font-semibold  text-slate-500  leading-none">
                                                {t('delivery:drivers.id_back')}
                                            </p>
                                            <div className="p-1 bg-slate-100 dark:bg-slate-800 rounded opacity-0 group-hover/doc:opacity-100 transition-opacity">
                                                <ExternalLink size={10} />
                                            </div>
                                        </div>
                                        <div className="aspect-[3/2] rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 flex items-center justify-center relative shadow-none group-hover/doc:shadow-md transition-all group-hover/doc:border-primary/20 dark:group-hover/doc:border-primary/50">
                                            {driver.deliveryProfile
                                                ?.identityImageBackUrl ? (
                                                <a
                                                    href={
                                                        driver.deliveryProfile
                                                            .identityImageBackUrl
                                                    }
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="w-full h-full cursor-pointer"
                                                >
                                                    <img
                                                        src={
                                                            driver
                                                                .deliveryProfile
                                                                .identityImageBackUrl
                                                        }
                                                        alt="Identity Back"
                                                        className="w-full h-full object-cover transition-transform duration-700 hover:scale-110"
                                                    />
                                                </a>
                                            ) : (
                                                <div className="flex flex-col items-center gap-2 text-slate-500">
                                                    <ShieldCheck
                                                        size={32}
                                                        strokeWidth={1.5}
                                                    />
                                                    <span className="text-[9px] font-semibold  tracking-tight ">
                                                        {t(
                                                            'noDocument',
                                                            'No Document',
                                                        )}
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    <div className="space-y-3 group/doc">
                                        <div className="flex items-center justify-between">
                                            <p className="text-[11px] font-semibold  text-slate-500  leading-none">
                                                {t('delivery:drivers.selfie')}
                                            </p>
                                            <div className="p-1 bg-slate-100 dark:bg-slate-800 rounded opacity-0 group-hover/doc:opacity-100 transition-opacity">
                                                <ExternalLink size={10} />
                                            </div>
                                        </div>
                                        <div className="aspect-[3/2] rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 flex items-center justify-center relative shadow-none group-hover/doc:shadow-md transition-all group-hover/doc:border-primary/20 dark:group-hover/doc:border-primary/50">
                                            {driver.deliveryProfile
                                                ?.identityImageSelfieUrl ? (
                                                <a
                                                    href={
                                                        driver.deliveryProfile
                                                            .identityImageSelfieUrl
                                                    }
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="w-full h-full cursor-pointer"
                                                >
                                                    <img
                                                        src={
                                                            driver
                                                                .deliveryProfile
                                                                .identityImageSelfieUrl
                                                        }
                                                        alt="Selfie"
                                                        className="w-full h-full object-cover transition-transform duration-700 hover:scale-110"
                                                    />
                                                </a>
                                            ) : (
                                                <div className="flex flex-col items-center gap-2 text-slate-500">
                                                    <ShieldCheck
                                                        size={32}
                                                        strokeWidth={1.5}
                                                    />
                                                    <span className="text-[9px] font-semibold  tracking-tight ">
                                                        {t(
                                                            'noDocument',
                                                            'No Document',
                                                        )}
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>

                        {driver.deliveryProfile?.verificationStatus ===
                            'REJECTED' &&
                            driver.deliveryProfile?.rejectionReason && (
                                <div className="mt-8 p-4 bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/50 rounded-lg flex items-start gap-4">
                                    <div className="p-2 bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 rounded-full shrink-0">
                                        <XCircle size={18} />
                                    </div>
                                    <div>
                                        <h4 className="text-xs font-semibold  text-rose-800 dark:text-rose-300  mb-1">
                                            {t(
                                                'delivery:drivers.rejection_reason',
                                            )}
                                        </h4>
                                        <p className="text-sm text-rose-700 dark:text-rose-400 font-medium leading-relaxed">
                                            {
                                                driver.deliveryProfile
                                                    .rejectionReason
                                            }
                                        </p>
                                    </div>
                                </div>
                            )}

                        {isSystemAdmin &&
                            driver.deliveryProfile?.verificationStatus !==
                                'VERIFIED' && (
                                <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
                                    <button
                                        onClick={() =>
                                            setVerificationModal({
                                                isOpen: true,
                                                status: 'VERIFIED',
                                                rejectionReason: '',
                                                notes: '',
                                            })
                                        }
                                        className="workspace-button px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold   rounded transition-all shadow-none shadow-none active:scale-95 flex items-center gap-2"
                                        aria-label={String(
                                            t('approve', 'Approve'),
                                        )}
                                    >
                                        <CheckCircle size={14} />{' '}
                                        {t('approve', 'Approve')}
                                    </button>
                                    <button
                                        onClick={() =>
                                            setVerificationModal({
                                                isOpen: true,
                                                status: 'REJECTED',
                                                rejectionReason: '',
                                                notes: '',
                                            })
                                        }
                                        className="workspace-button px-6 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 dark:bg-rose-900/20 dark:hover:bg-rose-900/40 dark:text-rose-400 dark:border-rose-900/30 text-xs font-semibold   rounded transition-all active:scale-95 flex items-center gap-2"
                                        aria-label={String(
                                            t('reject', 'Reject'),
                                        )}
                                    >
                                        <XCircle size={14} />{' '}
                                        {t('reject', 'Reject')}
                                    </button>
                                </div>
                            )}
                    </DetailCard>

                    {/* Operating Regions Card */}
                    <DetailCard
                        title={t('delivery:drivers.operating_regions')}
                        icon={Map}
                    >
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                            <div className="space-y-4">
                                <div className="flex items-center gap-2 mb-2">
                                    <MapPin
                                        size={14}
                                        className="text-primary"
                                    />
                                    <h4 className="text-[11px] font-semibold  text-slate-500  leading-none">
                                        {t('towns')}
                                    </h4>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {driver.deliveryProfile?.towns &&
                                    driver.deliveryProfile.towns.length > 0 ? (
                                        driver.deliveryProfile.towns.map(
                                            (town: any) => (
                                                <span
                                                    key={town.id}
                                                    className="inline-flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-500 rounded-lg shadow-none hover:border-primary/20 dark:hover:border-primary/50 transition-all cursor-default group/chip"
                                                >
                                                    <span className="w-1.5 h-1.5 rounded-full bg-primary group-hover/chip:scale-125 transition-transform" />
                                                    {isRTL
                                                        ? town.arName
                                                        : town.enName}
                                                </span>
                                            ),
                                        )
                                    ) : (
                                        <div className="w-full p-4 bg-slate-50 dark:bg-slate-800/30 border border-dashed border-slate-200 dark:border-slate-800 rounded text-center">
                                            <span className="text-[11px] text-slate-500 italic font-semibold   leading-none">
                                                {t('notSet')}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-4">
                                <div className="flex items-center gap-2 mb-2">
                                    <MapPin
                                        size={14}
                                        className="text-emerald-500"
                                    />
                                    <h4 className="text-[11px] font-semibold  text-slate-500  leading-none">
                                        {t('places')}
                                    </h4>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {driver.deliveryProfile?.places &&
                                    driver.deliveryProfile.places.length > 0 ? (
                                        driver.deliveryProfile.places.map(
                                            (place: any) => (
                                                <span
                                                    key={place.id}
                                                    className="inline-flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-500 rounded-lg shadow-none hover:border-emerald-300 dark:hover:border-emerald-900/50 transition-all cursor-default group/chip"
                                                >
                                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 group-hover/chip:scale-125 transition-transform" />
                                                    {isRTL
                                                        ? place.arName
                                                        : place.enName}
                                                </span>
                                            ),
                                        )
                                    ) : (
                                        <div className="w-full p-4 bg-slate-50 dark:bg-slate-800/30 border border-dashed border-slate-200 dark:border-slate-800 rounded text-center">
                                            <span className="text-[11px] text-slate-500 italic font-semibold   leading-none">
                                                {t('notSet')}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </DetailCard>
                </div>
            </div>
            {isCancelModalOpen && (
                <ConfirmModal
                    isOpen={isCancelModalOpen}
                    title={t(
                        'delivery:drivers.drivers.cancel_hiring_title',
                        'Cancel Hiring Request',
                    )}
                    message={t(
                        'delivery:drivers.drivers.confirm_cancel_hiring',
                        'Are you sure you want to cancel this hiring request?',
                    )}
                    onConfirm={confirmCancelHiring}
                    onCancel={() => setIsCancelModalOpen(false)}
                />
            )}

            {actionModal.isOpen && (
                <WorkspaceDialog
                    isOpen={true}
                    onClose={() =>
                        setActionModal({ isOpen: false, type: null })
                    }
                    title={
                        <>
                            <ArrowRightLeft
                                size={16}
                                className="text-primary"
                            />
                            {actionModal.type?.includes('RESIGNATION')
                                ? t(
                                      'delivery:drivers.resignation.title',
                                      'Resignation Action',
                                  )
                                : t(
                                      'delivery:drivers.transition.title',
                                      'Transition Action',
                                  )}
                        </>
                    }
                    width="448px"
                >
                    <div className="p-6">
                        <p className="text-xs text-slate-500 dark:text-slate-500 font-medium mb-4 leading-relaxed">
                            {actionModal.type === 'CONVERT_TO_STORE_DRIVER' &&
                                t(
                                    'delivery:drivers.transition.make_store_driver_confirm',
                                    'Are you sure you want to invite this driver to become a Store Driver? They will be exclusive to your store once they accept.',
                                )}
                            {actionModal.type === 'CONVERT_TO_FREELANCER' &&
                                t(
                                    'delivery:drivers.transition.convert_to_freelancer_confirm',
                                    'Are you sure you want to transition this store driver to freelancer status? They will be able to work with other stores.',
                                )}
                            {actionModal.type === 'APPROVE_RESIGNATION' &&
                                t(
                                    'delivery:drivers.drivers.accept_resignation_confirm',
                                )}
                            {actionModal.type === 'REJECT_RESIGNATION' &&
                                t(
                                    'delivery:drivers.drivers.reject_resignation_confirm',
                                )}
                        </p>

                        {(actionModal.type === 'CONVERT_TO_STORE_DRIVER' ||
                            actionModal.type === 'CONVERT_TO_FREELANCER') && (
                            <div className="space-y-2 mb-6">
                                <label
                                    className="workspace-label text-[11px] font-semibold   text-slate-500 flex items-center gap-2"
                                    htmlFor="field-driverdetail-1"
                                >
                                    <MessageSquare size={12} />{' '}
                                    {t('fields.notes', 'Notes')}
                                </label>
                                <textarea
                                    className="workspace-textarea w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:ring-2 focus:ring-primary/20 focus:border-primary/20 outline-none transition-all placeholder:text-slate-500"
                                    rows={3}
                                    placeholder={t(
                                        'fields.notes_placeholder',
                                        'Add any additional notes...',
                                    )}
                                    onChange={(e) =>
                                        setActionModal((prev) => ({
                                            ...prev,
                                            notes: e.target.value,
                                        }))
                                    }
                                    id="field-driverdetail-1"
                                    aria-label={String(
                                        t('fields.notes', 'Notes'),
                                    )}
                                />
                            </div>
                        )}

                        {actionModal.type === 'REJECT_RESIGNATION' && (
                            <div className="space-y-2 mb-6">
                                <label
                                    className="workspace-label text-[11px] font-semibold   text-slate-500 flex items-center gap-2"
                                    htmlFor="field-driverdetail-2"
                                >
                                    <MessageSquare size={12} />{' '}
                                    {t(
                                        'rejection_reason',
                                        'Reason for rejection',
                                    )}{' '}
                                    <span className="text-rose-500">*</span>
                                </label>
                                <textarea
                                    className="workspace-textarea w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none transition-all placeholder:text-slate-500"
                                    rows={3}
                                    placeholder={t(
                                        'rejection_reason_placeholder',
                                        'Please provide a reason...',
                                    )}
                                    value={actionModal.rejectionReason || ''}
                                    onChange={(e) =>
                                        setActionModal((prev) => ({
                                            ...prev,
                                            rejectionReason: e.target.value,
                                        }))
                                    }
                                    id="field-driverdetail-2"
                                    aria-label={String(
                                        t(
                                            'rejection_reason',
                                            'Reason for rejection',
                                        ),
                                    )}
                                />
                            </div>
                        )}

                        <div className="flex items-center gap-3 mt-8">
                            <button
                                onClick={() =>
                                    setActionModal({
                                        isOpen: false,
                                        type: null,
                                    })
                                }
                                className="workspace-button flex-1 py-3 px-4 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-500 rounded-lg font-semibold   text-xs transition-colors hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95"
                                aria-label={String(t('common.cancel'))}
                            >
                                {t('common.cancel')}
                            </button>
                            <button
                                onClick={handleTransition}
                                disabled={
                                    transitioning ||
                                    (actionModal.type ===
                                        'REJECT_RESIGNATION' &&
                                        !actionModal.rejectionReason)
                                }
                                className={
                                    'workspace-button ' +
                                    (clsx(
                                        'flex-[2] py-3 px-4 text-white rounded-lg font-semibold   text-xs transition-all shadow-none shadow-none disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 flex items-center justify-center gap-2',
                                        actionModal.type?.includes('REJECT')
                                            ? 'bg-rose-600 hover:bg-rose-700'
                                            : 'bg-primary hover:bg-primary',
                                    ) || '')
                                }
                            >
                                {transitioning ? (
                                    <LoadingSpinner
                                        size="sm"
                                        fullHeight={false}
                                    />
                                ) : (
                                    t('common:confirm')
                                )}
                            </button>
                        </div>
                    </div>
                </WorkspaceDialog>
            )}

            {/* Verification Modal */}
            {verificationModal.isOpen && (
                <WorkspaceDialog
                    isOpen={true}
                    onClose={() =>
                        setVerificationModal({
                            ...verificationModal,
                            isOpen: false,
                        })
                    }
                    title={
                        <>
                            <ShieldCheck size={16} className="text-primary" />
                            {verificationModal.status === 'VERIFIED'
                                ? t('approve', 'Approve')
                                : t('reject', 'Reject')}{' '}
                            {driver?.name}
                        </>
                    }
                    width="448px"
                >
                    <div className="p-6">
                        <p className="text-xs text-slate-500 dark:text-slate-500 font-medium mb-4 leading-relaxed">
                            {verificationModal.status === 'VERIFIED'
                                ? t(
                                      'approve_confirm_msg',
                                      'Are you sure you want to verify this driver? They will be able to start accepting orders immediately.',
                                  )
                                : t(
                                      'reject_confirm_msg',
                                      "Please provide a reason for rejecting this driver's application.",
                                  )}
                        </p>

                        {verificationModal.status === 'REJECTED' && (
                            <div className="space-y-2 mb-4">
                                <label
                                    className="workspace-label text-[11px] font-semibold   text-slate-500"
                                    htmlFor="field-driverdetail-3"
                                >
                                    {t('rejection_reason', 'Rejection Reason')}
                                </label>
                                <textarea
                                    className="workspace-textarea w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none transition-all placeholder:text-slate-500"
                                    rows={3}
                                    placeholder={t(
                                        'provide_rejection_reason',
                                        'Provide a reason for rejection (required)',
                                    )}
                                    value={verificationModal.rejectionReason}
                                    onChange={(e) =>
                                        setVerificationModal((prev) => ({
                                            ...prev,
                                            rejectionReason: e.target.value,
                                        }))
                                    }
                                    id="field-driverdetail-3"
                                    aria-label={String(
                                        t(
                                            'rejection_reason',
                                            'Rejection Reason',
                                        ),
                                    )}
                                />
                            </div>
                        )}

                        <div className="space-y-2 mb-6">
                            <label
                                className="workspace-label text-[11px] font-semibold   text-slate-500"
                                htmlFor="field-driverdetail-4"
                            >
                                {t('admin_notes', 'Admin Notes')} (
                                {t('optional', 'Optional')})
                            </label>
                            <textarea
                                className="workspace-textarea w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:ring-2 focus:ring-primary/20 focus:border-primary/20 outline-none transition-all placeholder:text-slate-500"
                                rows={2}
                                placeholder={t(
                                    'provide_notes',
                                    'Internal notes (optional)',
                                )}
                                value={verificationModal.notes}
                                onChange={(e) =>
                                    setVerificationModal((prev) => ({
                                        ...prev,
                                        notes: e.target.value,
                                    }))
                                }
                                id="field-driverdetail-4"
                                aria-label={String(
                                    [
                                        t('admin_notes', 'Admin Notes'),
                                        '(',
                                        t('optional', 'Optional'),
                                        ')',
                                    ]
                                        .filter(Boolean)
                                        .join(' '),
                                )}
                            />
                        </div>

                        <div className="flex items-center gap-3">
                            <button
                                onClick={() =>
                                    setVerificationModal({
                                        ...verificationModal,
                                        isOpen: false,
                                    })
                                }
                                className="workspace-button flex-1 py-3 px-4 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-500 rounded-lg font-semibold   text-xs transition-colors hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95"
                                aria-label={String(t('cancel', 'Cancel'))}
                            >
                                {t('cancel', 'Cancel')}
                            </button>
                            <button
                                onClick={confirmVerification}
                                disabled={
                                    verifying ||
                                    (verificationModal.status === 'REJECTED' &&
                                        !verificationModal.rejectionReason)
                                }
                                className={
                                    'workspace-button ' +
                                    (clsx(
                                        'flex-[2] py-3 px-4 text-white rounded-lg font-semibold   text-xs transition-all shadow-none disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 flex items-center justify-center gap-2',
                                        verificationModal.status === 'VERIFIED'
                                            ? 'bg-emerald-600 hover:bg-emerald-700 shadow-none'
                                            : 'bg-rose-600 hover:bg-rose-700 shadow-none',
                                    ) || '')
                                }
                            >
                                {verifying ? (
                                    <LoadingSpinner
                                        size="sm"
                                        fullHeight={false}
                                    />
                                ) : (
                                    t('confirm', 'Confirm')
                                )}
                            </button>
                        </div>
                    </div>
                </WorkspaceDialog>
            )}
        </div>
    );
};

// Internal Helper Icon
const SmartphoneIcon = ({ size, className }: any) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
    >
        <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
        <line x1="12" y1="18" x2="12" y2="18" />
    </svg>
);

export default DriverDetail;
