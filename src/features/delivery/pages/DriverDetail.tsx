import '../driver-workspace.css';
import { storeHiringActions } from '../hiring-request-actions';
import DriverAssignmentStatus from '../components/DriverAssignmentStatus';
import DriverVerificationBadge from '../components/DriverVerificationBadge';
import DriverResignationPanel from '../components/DriverResignationPanel';
import LoadingSkeleton from '../../../components/common/LoadingSkeleton';
import WorkspaceDialog from '../../../components/ui/WorkspaceDialog';
import React, { useEffect, useState, useRef } from 'react';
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

const StatCard = ({ title, value, icon: Icon, color }: any) => (
    <div className="driver-profile-stat" data-tone={color}>
        <dt>
            <span className="driver-profile-stat-icon">
                <Icon size={18} aria-hidden="true" />
            </span>
            {title}
        </dt>
        <dd>{value}</dd>
    </div>
);

const DetailCard = ({
    title,
    icon: Icon,
    children,
    className,
    action,
}: any) => (
    <section
        className={clsx('workspace-panel driver-profile-section', className)}
    >
        <header className="driver-profile-section-heading">
            <h2>
                <Icon size={18} aria-hidden="true" />
                {title}
            </h2>
            {action}
        </header>
        <div className="driver-profile-section-content">{children}</div>
    </section>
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

    const canToggleAvailability =
        hasPermission(Permissions.DELIVERY_DRIVERS_UPDATE) &&
        driver?.deliveryProfile?.driverType === 'STORE_DRIVER' &&
        ['ACCEPTED', 'RESIGNATION_PENDING'].includes(driver?.storeDriverStatus);

    const detailRequest = useRef(0);
    const shiftInFlight = useRef(false);
    const transitionInFlight = useRef(false);
    const handleToggleAvailability = async () => {
        if (!id || shiftInFlight.current) return;
        shiftInFlight.current = true;
        const version = ++detailRequest.current;
        setToggling(true);
        try {
            await adminToggleDriverAvailability(id);
            invalidateOrderCycleCaches(invalidateCache);
            const response: any = await getDriverById(id);
            if (version === detailRequest.current)
                setDriver(response.data || response);
            toast.success(t('statusUpdated', 'Status updated successfully'));
        } catch (err) {
            console.error('Failed to toggle availability status:', err);
            toast.error(t('errorUpdatingStatus', 'Failed to update status'));
        } finally {
            shiftInFlight.current = false;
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
    const [documentsOpen, setDocumentsOpen] = useState(false);
    const [failedAvatar, setFailedAvatar] = useState<string | null>(null);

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
        if (
            !id ||
            !actionModal.type ||
            transitionInFlight.current ||
            !hasPermission(Permissions.DELIVERY_DRIVERS_UPDATE) ||
            (actionModal.type === 'CONVERT_TO_STORE_DRIVER' &&
                driver?.pendingTransition)
        )
            return;
        transitionInFlight.current = true;
        ++detailRequest.current;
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
                const response: any = await getDriverById(id);
                setDriver(response.data || response);
                setActionModal({ isOpen: false, type: null });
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
            transitionInFlight.current = false;
            setTransitioning(false);
            setActionModal({ isOpen: false, type: null });
        }
    };

    const canCancelPendingInvite = () =>
        hasPermission(Permissions.DELIVERY_DRIVERS_CREATE) &&
        storeHiringActions({
            id: driver?.storeDriverRequestId,
            status: driver?.storeDriverStatus,
            senderRole: driver?.storeDriverRequestSenderRole,
            requestedDriverType: driver?.storeDriverRequestedDriverType,
            requestToken: driver?.storeDriverRequestToken,
        }).cancel;

    const cancelRequestRef = useRef<{ id: string; token?: string } | null>(
        null,
    );

    const handleCancelHiringRequest = async () => {
        if (!canCancelPendingInvite() || !driver?.storeDriverRequestId) return;
        cancelRequestRef.current = {
            id: driver.storeDriverRequestId,
            token: driver.storeDriverRequestToken ?? undefined,
        };
        setIsCancelModalOpen(true);
    };

    const confirmCancelHiring = async () => {
        const request = cancelRequestRef.current;
        if (
            !request ||
            !canCancelPendingInvite() ||
            request.id !== driver.storeDriverRequestId ||
            request.token !== (driver.storeDriverRequestToken ?? undefined)
        )
            return;
        cancelRequestRef.current = null;
        setIsCancelModalOpen(false);
        setCancelling(true);
        try {
            await cancelHiringRequest(request.id, request.token);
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
        let mounted = true;
        const fetchDriverDetail = async (initial = false) => {
            if (!id) return;
            const version = ++detailRequest.current;
            if (initial) setLoading(true);
            try {
                const response = await getDriverById(id);
                if (!mounted || version !== detailRequest.current) return;
                setDriver(response.data || response);
                setError(null);
            } catch {
                if (mounted && version === detailRequest.current)
                    if (initial) setError(t('failedToLoad'));
            } finally {
                if (mounted && version === detailRequest.current)
                    setLoading(false);
            }
        };
        void fetchDriverDetail(true);
        const refresh = () => {
            if (
                document.visibilityState === 'visible' &&
                !shiftInFlight.current &&
                !transitionInFlight.current
            )
                void fetchDriverDetail();
        };
        const timer = window.setInterval(refresh, 60000);
        window.addEventListener('focus', refresh);
        return () => {
            mounted = false;
            detailRequest.current++;
            window.clearInterval(timer);
            window.removeEventListener('focus', refresh);
        };
    }, [id, t]);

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
        <div className="workspace-page driver-profile p-6 space-y-4">
            <nav className="driver-profile-navigation" aria-label={t('back')}>
                <button
                    type="button"
                    onClick={() => navigate(backUrl)}
                    className="workspace-button workspace-button-secondary driver-profile-back"
                >
                    <ChevronLeft
                        size={18}
                        className="rtl:rotate-180"
                        aria-hidden="true"
                    />
                    {t('back')}
                </button>
            </nav>

            <section
                className="workspace-panel driver-profile-overview"
                aria-labelledby="driver-profile-name"
            >
                <div className="driver-profile-overview-top">
                    <div className="driver-profile-identity">
                        <div
                            className="driver-profile-avatar"
                            aria-hidden="true"
                        >
                            <span>
                                {driver.name
                                    ?.trim()
                                    .split(/\s+/)
                                    .slice(0, 2)
                                    .map((part: string) => Array.from(part)[0])
                                    .join('') || '—'}
                            </span>
                            {driver.deliveryProfile?.avatarUrl &&
                                failedAvatar !==
                                    driver.deliveryProfile.avatarUrl && (
                                    <img
                                        src={driver.deliveryProfile.avatarUrl}
                                        alt=""
                                        onError={() =>
                                            setFailedAvatar(
                                                driver.deliveryProfile
                                                    .avatarUrl,
                                            )
                                        }
                                    />
                                )}
                        </div>
                        <div className="driver-profile-identity-text">
                            <h1
                                id="driver-profile-name"
                                className="workspace-page-title"
                            >
                                <bdi>{driver.name}</bdi>
                            </h1>
                            {driver.username && (
                                <p className="driver-profile-handle">
                                    <bdi dir="ltr">@{driver.username}</bdi>
                                </p>
                            )}
                            <div className="driver-profile-badges">
                                <DriverVerificationBadge
                                    status={
                                        driver.deliveryProfile
                                            ?.verificationStatus
                                    }
                                />
                                <span className="driver-profile-mode">
                                    <Truck size={14} aria-hidden="true" />
                                    {driver.deliveryProfile?.driverType ===
                                    'FREELANCER'
                                        ? t('driverTypes.FREELANCER')
                                        : t('driverTypes.STORE_DRIVER')}
                                </span>
                                {driver.storeDriverStatus && (
                                    <span
                                        className="driver-profile-membership"
                                        data-status={driver.storeDriverStatus}
                                    >
                                        {
                                            t(
                                                `delivery:drivers.hiring_status.${driver.storeDriverStatus.toLowerCase()}`,
                                                driver.storeDriverStatus,
                                            ) as string
                                        }
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                    <div className="driver-profile-actions">
                        {driver.deliveryProfile?.driverType === 'FREELANCER' &&
                            driver.storeDriverStatus === 'PENDING' &&
                            canCancelPendingInvite() && (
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
                        {hasPermission(Permissions.DELIVERY_DRIVERS_UPDATE) &&
                            driver.deliveryProfile?.driverType ===
                                'FREELANCER' &&
                            driver.storeDriverStatus === 'ACCEPTED' && (
                                <div className="flex flex-col gap-2">
                                    {driver.pendingTransition ? (
                                        <button
                                            className="workspace-button workspace-button-secondary"
                                            onClick={() =>
                                                navigate(
                                                    `/delivery-drivers?mainTab=${(driver.pendingTransition.initiatedBy ?? driver.pendingTransition.senderRole ?? 'STORE') === 'DRIVER' ? 'incoming' : 'sent'}`,
                                                )
                                            }
                                        >
                                            <Clock size={16} />
                                            {t(
                                                (driver.pendingTransition
                                                    .initiatedBy ??
                                                    driver.pendingTransition
                                                        .senderRole ??
                                                    'STORE') === 'DRIVER'
                                                    ? 'delivery:workflow.reviewApplication'
                                                    : 'dashboard:sentInvitations',
                                            )}
                                        </button>
                                    ) : (
                                        <button
                                            onClick={() =>
                                                setActionModal({
                                                    isOpen: true,
                                                    type: 'CONVERT_TO_STORE_DRIVER',
                                                })
                                            }
                                            disabled={transitioning}
                                            className="workspace-button workspace-button-secondary"
                                        >
                                            <ArrowRightLeft size={16} />
                                            {t(
                                                'delivery:drivers.transition.make_store_driver',
                                            )}
                                        </button>
                                    )}
                                </div>
                            )}
                    </div>
                </div>
                <div className="driver-profile-overview-bottom">
                    <dl className="driver-profile-meta">
                        <div>
                            <dt>
                                <Calendar size={15} aria-hidden="true" />
                                {t('fields.joined_at')}
                            </dt>
                            <dd>
                                {driver.joinedAt &&
                                !Number.isNaN(Date.parse(driver.joinedAt))
                                    ? new Date(
                                          driver.joinedAt,
                                      ).toLocaleDateString(
                                          isRTL ? 'ar-EG' : 'en-US',
                                          {
                                              numberingSystem: 'latn',
                                              year: 'numeric',
                                              month: 'short',
                                          },
                                      )
                                    : t('notSet')}
                            </dd>
                        </div>
                        <div>
                            <dt>
                                <Phone size={15} aria-hidden="true" />
                                {t('fields.phone')}
                            </dt>
                            <dd>
                                {driver.phone ? (
                                    <a href={`tel:${driver.phone}`}>
                                        <bdi dir="ltr">{driver.phone}</bdi>
                                    </a>
                                ) : (
                                    t('notSet')
                                )}
                            </dd>
                        </div>
                    </dl>
                    <p className="driver-profile-pay">
                        <Truck size={17} aria-hidden="true" />
                        {t(
                            driver.deliveryProfile?.driverType ===
                                'STORE_DRIVER'
                                ? 'delivery:handover.salary'
                                : 'delivery:handover.freelancerPay',
                        )}
                    </p>
                </div>
            </section>

            {driver.resignation && (
                <DriverResignationPanel
                    headingLevel={2}
                    resignation={driver.resignation}
                    reason={driver.resignationReason}
                    busy={transitioning}
                    onApprove={
                        hasPermission(Permissions.DELIVERY_DRIVERS_UPDATE)
                            ? () =>
                                  setActionModal({
                                      isOpen: true,
                                      type: 'APPROVE_RESIGNATION',
                                  })
                            : undefined
                    }
                />
            )}

            {/* Performance Metrics Row */}
            <dl className="workspace-panel driver-profile-stats">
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
            </dl>

            <div className="driver-profile-grid">
                <DetailCard
                    title={t('delivery:handover.assignmentTitle')}
                    icon={Clock}
                >
                    <DriverAssignmentStatus
                        dedicated={
                            driver.deliveryProfile?.driverType ===
                            'STORE_DRIVER'
                        }
                        shiftEnabled={driver.storeShiftEnabled !== false}
                        ready={
                            !!driver.deliveryProfile?.isAvailableForWork &&
                            driver.isAvailableForCurrentStore !== false
                        }
                        busy={!!driver.isBusy}
                        activeOrders={
                            driver.activeDeliveriesCount ||
                            driver.onTheWayOrdersCount ||
                            0
                        }
                        resignation={driver.resignation}
                        canManage={canToggleAvailability}
                        pending={toggling}
                        onToggleShift={handleToggleAvailability}
                    />
                </DetailCard>
                <DetailCard title={t('fields.contact')} icon={User}>
                    <div className="driver-profile-contact-list">
                        {driver.email ? (
                            <a
                                href={`mailto:${driver.email}`}
                                className="driver-profile-contact"
                            >
                                <Mail size={18} aria-hidden="true" />
                                <span>
                                    <small>{t('fields.email')}</small>
                                    <bdi dir="ltr">{driver.email}</bdi>
                                </span>
                                <ExternalLink size={15} aria-hidden="true" />
                            </a>
                        ) : (
                            <p className="driver-profile-missing">
                                {t('fields.email')} · {t('notSet')}
                            </p>
                        )}
                        {driver.phone ? (
                            <a
                                href={`tel:${driver.phone}`}
                                className="driver-profile-contact"
                            >
                                <Phone size={18} aria-hidden="true" />
                                <span>
                                    <small>{t('fields.phone')}</small>
                                    <bdi dir="ltr">{driver.phone}</bdi>
                                </span>
                                <ExternalLink size={15} aria-hidden="true" />
                            </a>
                        ) : (
                            <p className="driver-profile-missing">
                                {t('fields.phone')} · {t('notSet')}
                            </p>
                        )}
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
                            <div className="flex items-center gap-2">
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
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200   tabular-nums bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded">
                                    <bdi>
                                        {driver.deliveryProfile
                                            ?.vehiclePlateNumber || t('notSet')}
                                    </bdi>
                                </span>
                            </div>
                        </div>
                    </div>
                </DetailCard>

                {/* Operating Regions Card */}
                <DetailCard
                    title={t('delivery:drivers.operating_regions')}
                    icon={Map}
                >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-4">
                            <div className="flex items-center gap-2 mb-2">
                                <MapPin size={14} className="text-primary" />
                                <h3 className="text-[11px] font-semibold  text-slate-500  leading-none">
                                    {t('towns')}
                                </h3>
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
                                                    ? town.arName || town.enName
                                                    : town.enName ||
                                                      town.arName}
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
                                <h3 className="text-[11px] font-semibold  text-slate-500  leading-none">
                                    {t('places')}
                                </h3>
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
                                                    ? place.arName ||
                                                      place.enName
                                                    : place.enName ||
                                                      place.arName}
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
                {/* Identity Verification */}
                <DetailCard
                    className="driver-profile-documents"
                    title={t('delivery:drivers.identity_verification')}
                    icon={ShieldCheck}
                >
                    <details
                        onToggle={(event) =>
                            setDocumentsOpen(event.currentTarget.open)
                        }
                    >
                        <summary className="driver-documents-summary">
                            {t('delivery:handover.documentsToggle')}
                        </summary>
                        {documentsOpen && (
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
                                                    {t(
                                                        'delivery:drivers.id_front',
                                                    )}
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
                                                            driver
                                                                .deliveryProfile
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
                                                    {t(
                                                        'delivery:drivers.id_back',
                                                    )}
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
                                                            driver
                                                                .deliveryProfile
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
                                                    {t(
                                                        'delivery:drivers.selfie',
                                                    )}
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
                                                            driver
                                                                .deliveryProfile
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
                        )}
                    </details>

                    {driver.deliveryProfile?.verificationStatus ===
                        'REJECTED' &&
                        driver.deliveryProfile?.rejectionReason && (
                            <div className="mt-8 p-4 bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/50 rounded-lg flex items-start gap-4">
                                <div className="p-2 bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 rounded-full shrink-0">
                                    <XCircle size={18} />
                                </div>
                                <div>
                                    <h3 className="text-xs font-semibold  text-rose-800 dark:text-rose-300  mb-1">
                                        {t('delivery:drivers.rejection_reason')}
                                    </h3>
                                    <p className="text-sm text-rose-700 dark:text-rose-400 font-medium leading-relaxed">
                                        {driver.deliveryProfile.rejectionReason}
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
                                    aria-label={String(t('approve', 'Approve'))}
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
                                    aria-label={String(t('reject', 'Reject'))}
                                >
                                    <XCircle size={14} />{' '}
                                    {t('reject', 'Reject')}
                                </button>
                            </div>
                        )}
                </DetailCard>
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

            {actionModal.isOpen &&
                hasPermission(Permissions.DELIVERY_DRIVERS_UPDATE) && (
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
                                {actionModal.type ===
                                    'CONVERT_TO_STORE_DRIVER' &&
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
                                    t('delivery:handover.approveConfirm')}
                                {actionModal.type === 'REJECT_RESIGNATION' &&
                                    t(
                                        'delivery:drivers.drivers.reject_resignation_confirm',
                                    )}
                            </p>

                            {(actionModal.type === 'CONVERT_TO_STORE_DRIVER' ||
                                actionModal.type ===
                                    'CONVERT_TO_FREELANCER') && (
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
                                        value={
                                            actionModal.rejectionReason || ''
                                        }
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
