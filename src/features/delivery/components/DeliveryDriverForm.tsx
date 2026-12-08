import WorkspaceIconLink from '../../../components/ui/WorkspaceIconLink';
import WorkspaceIconButton from '../../../components/ui/WorkspaceIconButton';
import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useParams, useLocation } from 'react-router-dom';
import {
    ArrowLeft,
    Save,
    User,
    Mail,
    Phone,
    Lock,
    Upload,
    Image as ImageIcon,
    X,
    Bike,
    CreditCard,
    Camera,
    Info,
    Footprints,
    Eye,
    EyeOff,
    XCircle,
    MapPin,
    CheckSquare,
    Square,
    Search,
    ChevronDown,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../../contexts/LanguageContext';
import { toast } from '../../../utils/toast';
import {
    createStoreDriver,
    getDriverById,
    updateStoreDriver,
} from '../api/delivery-drivers.api';
import { getMyStoreDeliveryAreas } from '../../towns/api/towns.api';
import clsx from 'clsx';

import { VehicleType } from '../../../types/vehicle-type';
import { ConfirmModal } from '../../../components/ConfirmModal';
import { useCache } from '../../../contexts/CacheContext';

const DeliveryDriverForm = () => {
    const { t } = useTranslation(['common', 'delivery']);
    const { invalidateCache } = useCache();
    const { isRTL } = useLanguage();
    const navigate = useNavigate();
    const { id } = useParams();
    const isEditMode = !!id;
    const location = useLocation();
    const backUrl = location.state?.from || '/delivery-drivers';

    const [submitting, setSubmitting] = useState(false);
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        username: '',
        email: '',
        phone: '',
        password: '',
        vehicleType: 'bicycle',
        townIds: [] as string[],
        placeIds: [] as string[],
    });
    const [availableTowns, setAvailableTowns] = useState<any[]>([]);
    const [availablePlaces, setAvailablePlaces] = useState<any[]>([]);
    const [storeDeliveryAreas, setStoreDeliveryAreas] = useState<any[]>([]);
    const [placeSearch, setPlaceSearch] = useState('');
    const [verificationStatus, setVerificationStatus] = useState<string | null>(
        null,
    );
    const [rejectionReason, setRejectionReason] = useState<string | null>(null);
    const [originalFormData, setOriginalFormData] = useState<any>(null);
    const [showConfirmModal, setShowConfirmModal] = useState(false);

    const [showPassword, setShowPassword] = useState(false);
    const [townSearch, setTownSearch] = useState('');
    const [townDropdownOpen, setTownDropdownOpen] = useState(false);
    const [placeDropdownOpen, setPlaceDropdownOpen] = useState(false);
    const townRef = React.useRef<HTMLDivElement>(null);
    const placeRef = React.useRef<HTMLDivElement>(null);

    // Handle clicking outside of dropdowns to close them
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                townRef.current &&
                !townRef.current.contains(event.target as Node)
            ) {
                setTownDropdownOpen(false);
            }
            if (
                placeRef.current &&
                !placeRef.current.contains(event.target as Node)
            ) {
                setPlaceDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () =>
            document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const [files, setFiles] = useState<{
        avatar: File | null;
        identityImageFront: File | null;
        identityImageBack: File | null;
        identityImageSelfie: File | null;
    }>({
        avatar: null,
        identityImageFront: null,
        identityImageBack: null,
        identityImageSelfie: null,
    });

    const [previews, setPreviews] = useState<{
        avatar: string | null;
        identityImageFront: string | null;
        identityImageBack: string | null;
        identityImageSelfie: string | null;
    }>({
        avatar: null,
        identityImageFront: null,
        identityImageBack: null,
        identityImageSelfie: null,
    });

    useEffect(() => {
        if (isEditMode && id) {
            fetchDriverDetails();
        }
        fetchTowns();
    }, [isEditMode, id]);

    const fetchTowns = async () => {
        try {
            const areas = await getMyStoreDeliveryAreas();
            const areasArr = Array.isArray(areas) ? areas : [];
            setStoreDeliveryAreas(areasArr);

            // Extract unique towns from delivery areas
            const townsMap = new Map<string, any>();
            areasArr.forEach((area: any) => {
                const town = area.place?.town;
                if (town && town.id && !townsMap.has(town.id)) {
                    townsMap.set(town.id, town);
                }
            });
            setAvailableTowns(Array.from(townsMap.values()));
        } catch (error) {
            console.error('Failed to fetch store delivery areas:', error);
        }
    };

    useEffect(() => {
        if (formData.townIds.length > 0) {
            // Derive places from store delivery areas for the selected towns
            const places = storeDeliveryAreas
                .filter(
                    (area: any) =>
                        area.place?.town?.id &&
                        formData.townIds.includes(area.place.town.id),
                )
                .map((area: any) => area.place)
                .filter(Boolean);

            // Deduplicate by place id
            const uniquePlaces = Array.from(
                new Map(places.map((p: any) => [p.id, p])).values(),
            );
            setAvailablePlaces(uniquePlaces);

            // Clean up placeIds that are no longer valid
            const validPlaceIds = uniquePlaces.map((p: any) => p.id);
            setFormData((prev) => ({
                ...prev,
                placeIds: prev.placeIds.filter((id) =>
                    validPlaceIds.includes(id),
                ),
            }));
        } else {
            setAvailablePlaces([]);
            if (formData.placeIds.length > 0) {
                setFormData((prev) => ({ ...prev, placeIds: [] }));
            }
        }
    }, [formData.townIds, storeDeliveryAreas]);

    const fetchDriverDetails = async () => {
        if (!id) return;
        setLoading(true);
        try {
            const driver = await getDriverById(id);
            if (driver) {
                const driverData = {
                    name: driver.name || '',
                    username: driver.username || '',
                    email: driver.email || '',
                    phone: driver.phone || '',
                    password: '', // Don't populate password
                    vehicleType:
                        driver.deliveryProfile?.vehicleType || 'bicycle',
                    townIds:
                        driver.deliveryProfile?.towns?.map((t: any) => t.id) ||
                        [],
                    placeIds:
                        driver.deliveryProfile?.places?.map((p: any) => p.id) ||
                        [],
                };
                setFormData(driverData as any);
                setOriginalFormData(driverData);
                setVerificationStatus(
                    driver.deliveryProfile?.verificationStatus || null,
                );
                setRejectionReason(
                    driver.deliveryProfile?.rejectionReason || null,
                );

                // Set image previews if available
                if (driver.deliveryProfile) {
                    setPreviews({
                        avatar: driver.deliveryProfile.avatarUrl || null,
                        identityImageFront:
                            driver.deliveryProfile.identityImageFrontUrl ||
                            null,
                        identityImageBack:
                            driver.deliveryProfile.identityImageBackUrl || null,
                        identityImageSelfie:
                            driver.deliveryProfile.identityImageSelfieUrl ||
                            null,
                    });
                }
            } else {
                toast.error(t('common:not_found'));
                navigate(backUrl);
            }
        } catch (error) {
            console.error('Failed to fetch driver:', error);
            toast.error(t('common:error'));
        } finally {
            setLoading(false);
        }
    };

    // ... handleFileChange, removeFile, handleSubmit ...

    const handleFileChange = (
        e: React.ChangeEvent<HTMLInputElement>,
        field: keyof typeof files,
    ) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setFiles((prev) => ({ ...prev, [field]: file }));
            setPreviews((prev) => ({
                ...prev,
                [field]: URL.createObjectURL(file),
            }));
        }
    };

    const removeFile = (field: keyof typeof files) => {
        setFiles((prev) => ({ ...prev, [field]: null }));
        setPreviews((prev) => ({ ...prev, [field]: null }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);

        try {
            const data = {
                ...formData,
                ...files,
            };

            if (isEditMode && id) {
                // Remove password if empty
                if (!data.password) delete (data as any).password;

                const hasNewIdentityImages = !!(
                    files.identityImageFront ||
                    files.identityImageBack ||
                    files.identityImageSelfie
                );
                const hasNewAvatar = !!files.avatar;

                // Check if any field changed (except password, vehicleType, and service areas)
                const anyFieldChanged = Object.keys(formData).some((key) => {
                    if (
                        [
                            'password',
                            'vehicleType',
                            'townIds',
                            'placeIds',
                        ].includes(key)
                    )
                        return false;
                    return (
                        formData[key as keyof typeof formData] !==
                        originalFormData?.[key as keyof typeof formData]
                    );
                });

                const becomesUnderReview =
                    anyFieldChanged || hasNewAvatar || hasNewIdentityImages;

                if (becomesUnderReview && !showConfirmModal) {
                    setShowConfirmModal(true);
                    return;
                }

                await updateStoreDriver(id, data);
                toast.success(t('common:update_success'));
            } else {
                await createStoreDriver(data);
                toast.success(t('delivery:drivers.hire_success'));
            }

            // Invalidate drivers cache
            invalidateCache('delivery_drivers');

            navigate(backUrl);
        } catch (error: any) {
            console.error('Failed to save driver', error);
            const errorData = error.response?.data?.message;
            const errorKey =
                typeof errorData === 'string'
                    ? errorData
                    : Array.isArray(errorData)
                      ? errorData[0]
                      : null;
            const message = errorKey
                ? String(t(`common:${errorKey}`, errorKey))
                : t('common:error');
            toast.error(message as string);
        } finally {
            setSubmitting(false);
        }
    };

    // ... FileUploadField and other render logic ...

    const FileUploadField = ({
        label,
        field,
        icon: Icon,
        description,
    }: {
        label: string;
        field: keyof typeof files;
        icon: any;
        description?: string;
    }) => (
        <div className="space-y-2">
            <div className="flex flex-col h-10 justify-end mb-2">
                <label className="workspace-label block text-sm font-semibold text-slate-700 dark:text-slate-500">
                    {label}
                </label>
                {description && (
                    <p className="text-[11px] leading-tight text-slate-500 dark:text-slate-500 mt-0.5">
                        {description}
                    </p>
                )}
            </div>
            <div className="relative">
                {previews[field] ? (
                    <div className="relative w-full h-48 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 group">
                        <img
                            src={previews[field]!}
                            alt={label}
                            className="w-full h-full object-cover"
                        />
                        <WorkspaceIconButton
                            type="button"
                            onClick={() => removeFile(field)}
                            className="workspace-icon-button absolute top-2 right-2 p-1.5 bg-rose-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                            action="close"
                        >
                            <X size={16} />
                        </WorkspaceIconButton>
                    </div>
                ) : (
                    <label className="workspace-label flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors bg-white dark:bg-slate-900/50">
                        <div className="flex flex-col items-center justify-center pt-5 pb-6 px-4 text-center">
                            <div className="mb-3 p-3 bg-primary/5 dark:bg-primary rounded-full text-primary dark:text-primary  transition-transform">
                                <Icon size={32} />
                            </div>
                            <p className="mb-1 text-sm text-slate-700 dark:text-slate-200">
                                <span className="font-semibold">
                                    {t('common:click_to_upload')}
                                </span>
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-500">
                                PNG, JPG (MAX. 5MB)
                            </p>
                        </div>
                        <input
                            type="file"
                            className="workspace-file hidden"
                            accept="image/*"
                            onChange={(e) => handleFileChange(e, field)}
                            aria-label={String(
                                [
                                    t('common:click_to_upload'),
                                    'PNG, JPG (MAX. 5MB)',
                                ]
                                    .filter(Boolean)
                                    .join(' '),
                            )}
                        />
                    </label>
                )}
            </div>
        </div>
    );

    if (loading) {
        return (
            <div className="p-6 flex justify-center">
                <div className="w-8 h-8 border-4 border-primary/20 border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <>
            <form
                onSubmit={handleSubmit}
                className="workspace-form p-6 space-y-6"
            >
                {isEditMode &&
                    verificationStatus === 'REJECTED' &&
                    rejectionReason && (
                        <div className="p-4 bg-rose-50 dark:bg-rose-900/20 border border-rose-100 dark:border-rose-900/30 rounded-2xl flex gap-3 animate-in fade-in slide-in-from-top-4 duration-300">
                            <XCircle
                                size={20}
                                className="text-rose-500 shrink-0"
                            />
                            <div className="space-y-1">
                                <p className="text-sm font-semibold text-rose-800 dark:text-rose-300  tracking-tight">
                                    {t('delivery:drivers.rejected_title')}
                                </p>
                                <p className="text-sm text-rose-600 dark:text-rose-400 font-medium">
                                    {rejectionReason}
                                </p>
                            </div>
                        </div>
                    )}
                {/* Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div className="flex items-center gap-4">
                        <WorkspaceIconLink
                            to={backUrl}
                            className="p-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-none"
                            action="back"
                        >
                            <ArrowLeft
                                size={20}
                                className={clsx(isRTL && 'rotate-180')}
                            />
                        </WorkspaceIconLink>
                        <div>
                            <h1 className="workspace-page-title text-2xl font-semibold text-slate-900 dark:text-white">
                                {isEditMode
                                    ? t('delivery:drivers.edit_title')
                                    : t('delivery:drivers.create_title')}
                            </h1>
                            {isEditMode && verificationStatus && (
                                <div className="flex items-center gap-3 mt-1">
                                    <span
                                        className={clsx(
                                            'px-2.5 py-0.5 rounded-full text-xs font-semibold  ',
                                            verificationStatus === 'VERIFIED'
                                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20'
                                                : verificationStatus ===
                                                    'REJECTED'
                                                  ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400 border border-rose-200 dark:border-rose-500/20'
                                                  : 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400 border border-amber-200 dark:border-amber-500/20',
                                        )}
                                    >
                                        {t(
                                            `common:verificationStatuses.${verificationStatus}`,
                                        )}
                                    </span>
                                    {verificationStatus === 'UNDER_REVIEW' && (
                                        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-500 italic">
                                            <Info
                                                size={14}
                                                className="text-amber-500"
                                            />
                                            {t('delivery:drivers.under_review')}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                    <button
                        type="submit"
                        disabled={submitting}
                        className="workspace-button flex items-center gap-2 bg-primary hover:bg-primary text-white px-6 py-2.5 rounded-xl shadow-none hover:shadow-none transition-all duration-200 font-medium disabled:opacity-70 disabled:cursor-not-allowed"
                        aria-label={String(t('common:save'))}
                    >
                        {submitting ? (
                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                            <Save size={20} />
                        )}
                        <span>{t('common:save')}</span>
                    </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Personal Info */}
                    <div className="workspace-panel bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-none border border-slate-200 dark:border-slate-800 space-y-6 md:col-span-2">
                        <div className="flex flex-col md:flex-row gap-8">
                            {/* Avatar Upload */}
                            <div className="flex flex-col items-center gap-4">
                                <label className="workspace-label block text-sm font-semibold text-slate-700 dark:text-slate-500">
                                    {t('common:fields.avatar')}{' '}
                                    <span className="text-rose-500">*</span>
                                </label>
                                <div className="relative group">
                                    <div className="w-32 h-32 rounded-full overflow-hidden border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center justify-center relative">
                                        {previews.avatar ? (
                                            <img
                                                src={previews.avatar}
                                                alt="Avatar"
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <User
                                                size={48}
                                                className="text-slate-500"
                                            />
                                        )}
                                        <label className="workspace-label absolute inset-0 bg-black/40 flex flex-col items-center justify-center text-white opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity text-[11px] font-semibold   text-center p-2">
                                            <Camera
                                                size={20}
                                                className="mb-1"
                                            />
                                            {t('common.click_to_upload')}
                                            <input
                                                type="file"
                                                className="workspace-file hidden"
                                                accept="image/*"
                                                onChange={(e) =>
                                                    handleFileChange(
                                                        e,
                                                        'avatar',
                                                    )
                                                }
                                                aria-label={String(
                                                    t('common.click_to_upload'),
                                                )}
                                            />
                                        </label>
                                    </div>
                                    {files.avatar && (
                                        <WorkspaceIconButton
                                            type="button"
                                            onClick={() => removeFile('avatar')}
                                            className="workspace-icon-button absolute -top-1 -right-1 p-1 bg-rose-500 text-white rounded-full shadow-none"
                                            action="close"
                                        >
                                            <X size={14} />
                                        </WorkspaceIconButton>
                                    )}
                                </div>
                            </div>

                            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-1.5">
                                    <label
                                        className="workspace-label block text-sm font-semibold text-slate-700 dark:text-slate-500"
                                        htmlFor="field-deliverydriverform-1"
                                    >
                                        {t('common:fields.name')}{' '}
                                        <span className="text-rose-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.name}
                                        onChange={(e) =>
                                            setFormData({
                                                ...formData,
                                                name: e.target.value,
                                            })
                                        }
                                        className="workspace-input w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/20 outline-none transition-all"
                                        id="field-deliverydriverform-1"
                                        aria-label={String(
                                            t('common:fields.name'),
                                        )}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label
                                        className="workspace-label block text-sm font-semibold text-slate-700 dark:text-slate-500"
                                        htmlFor="field-deliverydriverform-2"
                                    >
                                        {t('common:fields.username')}{' '}
                                        <span className="text-rose-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.username}
                                        onChange={(e) =>
                                            setFormData({
                                                ...formData,
                                                username: e.target.value,
                                            })
                                        }
                                        className="workspace-input w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/20 outline-none transition-all"
                                        id="field-deliverydriverform-2"
                                        aria-label={String(
                                            t('common:fields.username'),
                                        )}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label
                                        className="workspace-label block text-sm font-semibold text-slate-700 dark:text-slate-500"
                                        htmlFor="field-deliverydriverform-3"
                                    >
                                        {t('common:fields.email')}{' '}
                                        <span className="text-rose-500">*</span>
                                    </label>
                                    <div className="relative">
                                        <Mail
                                            size={18}
                                            className={clsx(
                                                'absolute top-1/2 -translate-y-1/2 text-slate-500',
                                                isRTL ? 'right-3' : 'left-3',
                                            )}
                                        />
                                        <input
                                            type="email"
                                            required
                                            value={formData.email}
                                            onChange={(e) =>
                                                setFormData({
                                                    ...formData,
                                                    email: e.target.value,
                                                })
                                            }
                                            className={
                                                'workspace-input ' +
                                                (clsx(
                                                    'w-full py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/20 outline-none transition-all',
                                                    isRTL
                                                        ? 'pr-10 pl-4'
                                                        : 'pl-10 pr-4',
                                                ) || '')
                                            }
                                            id="field-deliverydriverform-3"
                                            aria-label={String(
                                                t('common:fields.email'),
                                            )}
                                        />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <label
                                        className="workspace-label block text-sm font-semibold text-slate-700 dark:text-slate-500"
                                        htmlFor="field-deliverydriverform-4"
                                    >
                                        {t('common:fields.phone')}
                                    </label>
                                    <div className="relative">
                                        <Phone
                                            size={18}
                                            className={clsx(
                                                'absolute top-1/2 -translate-y-1/2 text-slate-500',
                                                isRTL ? 'right-3' : 'left-3',
                                            )}
                                        />
                                        <input
                                            type="text"
                                            value={formData.phone}
                                            onChange={(e) =>
                                                setFormData({
                                                    ...formData,
                                                    phone: e.target.value,
                                                })
                                            }
                                            className={
                                                'workspace-input ' +
                                                (clsx(
                                                    'w-full py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/20 outline-none transition-all',
                                                    isRTL
                                                        ? 'pr-10 pl-4'
                                                        : 'pl-10 pr-4',
                                                ) || '')
                                            }
                                            id="field-deliverydriverform-4"
                                            aria-label={String(
                                                t('common:fields.phone'),
                                            )}
                                        />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <label
                                        className="workspace-label block text-sm font-semibold text-slate-700 dark:text-slate-500"
                                        htmlFor="field-deliverydriverform-5"
                                    >
                                        {t('common:password')}{' '}
                                        {!isEditMode && (
                                            <span className="text-rose-500">
                                                *
                                            </span>
                                        )}
                                    </label>
                                    <div className="relative">
                                        <Lock
                                            size={18}
                                            className={clsx(
                                                'absolute top-1/2 -translate-y-1/2 text-slate-500',
                                                isRTL ? 'right-3' : 'left-3',
                                            )}
                                        />
                                        <input
                                            type={
                                                showPassword
                                                    ? 'text'
                                                    : 'password'
                                            }
                                            required={!isEditMode}
                                            minLength={6}
                                            value={formData.password}
                                            onChange={(e) =>
                                                setFormData({
                                                    ...formData,
                                                    password: e.target.value,
                                                })
                                            }
                                            placeholder={
                                                isEditMode
                                                    ? t(
                                                          'common:leave_blank_to_keep',
                                                      )
                                                    : ''
                                            }
                                            className={
                                                'workspace-input ' +
                                                (clsx(
                                                    'w-full py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary/20 outline-none transition-all',
                                                    isRTL
                                                        ? 'pr-10 pl-12'
                                                        : 'pl-10 pr-12',
                                                ) || '')
                                            }
                                            id="field-deliverydriverform-5"
                                            aria-label={String(
                                                t('common:password'),
                                            )}
                                        />
                                        <WorkspaceIconButton
                                            type="button"
                                            onClick={() =>
                                                setShowPassword(!showPassword)
                                            }
                                            className={
                                                'workspace-button ' +
                                                (clsx(
                                                    'absolute top-1/2 -translate-y-1/2 text-slate-500 hover:text-primary transition-colors focus:outline-none',
                                                    isRTL
                                                        ? 'left-3'
                                                        : 'right-3',
                                                ) || '')
                                            }
                                            action="togglePassword"
                                        >
                                            {showPassword ? (
                                                <EyeOff size={18} />
                                            ) : (
                                                <Eye size={18} />
                                            )}
                                        </WorkspaceIconButton>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-1.5 pt-4 border-t border-slate-100 dark:border-slate-800">
                            <label className="workspace-label block text-sm font-semibold text-slate-700 dark:text-slate-500 mb-2">
                                {t('common:fields.vehicle_type')}
                            </label>
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                                {Object.values(VehicleType).map((type) => {
                                    let VehicleIcon = Bike;
                                    if (type === VehicleType.WALKING)
                                        VehicleIcon = Footprints;
                                    if (type === VehicleType.BICYCLE)
                                        VehicleIcon = Bike;
                                    if (type === VehicleType.TRICYCLE)
                                        VehicleIcon = Bike;
                                    if (type === VehicleType.MOTORCYCLE)
                                        VehicleIcon = Bike;

                                    const isSelected =
                                        formData.vehicleType === type;

                                    return (
                                        <button
                                            key={type}
                                            type="button"
                                            onClick={() =>
                                                setFormData({
                                                    ...formData,
                                                    vehicleType: type,
                                                })
                                            }
                                            className={
                                                'workspace-button ' +
                                                (clsx(
                                                    'flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all duration-200 gap-2 h-24',
                                                    isSelected
                                                        ? 'border-primary/20 bg-primary/5 dark:bg-primary text-primary dark:text-primary shadow-none'
                                                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-500 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/50 dark:hover:bg-slate-800/50',
                                                ) || '')
                                            }
                                            aria-label={String(
                                                t(
                                                    `common:vehicle_types.${type.toLowerCase()}`,
                                                ),
                                            )}
                                        >
                                            <VehicleIcon
                                                size={24}
                                                className={
                                                    isSelected
                                                        ? 'text-primary dark:text-primary'
                                                        : 'text-slate-500 shadow-none'
                                                }
                                            />
                                            <span className="text-xs font-semibold break-words text-center">
                                                {t(
                                                    `common:vehicle_types.${type.toLowerCase()}`,
                                                )}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    {/* Service Areas */}
                    <div className="workspace-panel bg-white dark:bg-slate-900 rounded-3xl p-8 shadow-none border border-slate-200 dark:border-slate-800 space-y-8 md:col-span-2">
                        <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                            <div className="p-2.5 bg-primary/5 dark:bg-primary/10 rounded-xl">
                                <MapPin
                                    size={22}
                                    className="text-primary dark:text-primary"
                                />
                            </div>
                            <div>
                                <h3 className="workspace-card-title text-lg font-semibold text-slate-900 dark:text-white">
                                    {t('delivery:drivers.service_areas')}
                                </h3>
                                <p className="text-sm text-slate-500 dark:text-slate-500">
                                    {t('delivery:drivers.service_areas_desc')}
                                </p>
                            </div>
                        </div>

                        <div className="driver-service-areas-grid">
                            {/* Towns Selection Dropdown */}
                            <div className="driver-service-field" ref={townRef}>
                                <label
                                    className="workspace-label flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-500"
                                    id="driver-service-towns-label"
                                    htmlFor="field-deliverydriverform-6"
                                >
                                    <MapPin
                                        size={16}
                                        className="text-primary"
                                    />
                                    {t('delivery:drivers.select_towns')}
                                </label>

                                <div className="relative">
                                    <button
                                        type="button"
                                        aria-labelledby="driver-service-towns-label driver-service-towns-values"
                                        aria-expanded={townDropdownOpen}
                                        onKeyDown={(event) => { if (event.key === 'Escape') setTownDropdownOpen(false); }}
                                        onClick={() =>
                                            setTownDropdownOpen(
                                                !townDropdownOpen,
                                            )
                                        }
                                        className={
                                            'workspace-button ' +
                                            (clsx(
                                                'driver-service-select w-full flex items-center justify-between px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-medium transition-all text-left',
                                                townDropdownOpen
                                                    ? 'ring-2 ring-primary/20 border-primary/20'
                                                    : 'hover:border-slate-300 dark:hover:border-slate-600',
                                            ) || '')
                                        }
                                    >
                                        <div id="driver-service-towns-values" className="flex flex-wrap gap-1.5 overflow-hidden">
                                            {formData.townIds.length > 0 ? (
                                                <div className="flex flex-wrap gap-1.5">
                                                    {formData.townIds.map(
                                                        (id) => {
                                                            const town =
                                                                availableTowns.find(
                                                                    (t) =>
                                                                        t.id ===
                                                                        id,
                                                                );
                                                            return (
                                                                <span
                                                                    key={id}
                                                                    className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-primary/10 dark:bg-primary/20 text-primary dark:text-primary-light rounded text-xs"
                                                                >
                                                                    {town
                                                                        ? isRTL
                                                                            ? town.arName ||
                                                                              town.enName
                                                                            : town.enName
                                                                        : id}
                                                                    <X
                                                                        size={
                                                                            12
                                                                        }
                                                                        className="cursor-pointer hover:text-primary dark:hover:text-primary-light"
                                                                        onClick={(
                                                                            e: React.MouseEvent,
                                                                        ) => {
                                                                            e.stopPropagation();
                                                                            setFormData(
                                                                                {
                                                                                    ...formData,
                                                                                    townIds:
                                                                                        formData.townIds.filter(
                                                                                            (
                                                                                                tid,
                                                                                            ) =>
                                                                                                tid !==
                                                                                                id,
                                                                                        ),
                                                                                },
                                                                            );
                                                                        }}
                                                                    />
                                                                </span>
                                                            );
                                                        },
                                                    )}
                                                </div>
                                            ) : (
                                                <span className="text-slate-500">
                                                    {t('common:select_options')}
                                                </span>
                                            )}
                                        </div>
                                        <ChevronDown
                                            size={18}
                                            className={clsx(
                                                'text-slate-500 transition-transform',
                                                townDropdownOpen &&
                                                    'rotate-180',
                                            )}
                                        />
                                    </button>

                                    {townDropdownOpen && (
                                        <div className="workspace-panel absolute z-50 w-full mt-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-none overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                                            <div className="p-3 border-b border-slate-100 dark:border-slate-800">
                                                <div className="relative">
                                                    <Search
                                                        size={14}
                                                        className={clsx(
                                                            'absolute top-1/2 -translate-y-1/2 text-slate-500',
                                                            isRTL
                                                                ? 'right-3'
                                                                : 'left-3',
                                                        )}
                                                    />
                                                    <input
                                                        type="text"
                                                        autoFocus
                                                        placeholder={t(
                                                            'common:search',
                                                        )}
                                                        value={townSearch}
                                                        onChange={(e) =>
                                                            setTownSearch(
                                                                e.target.value,
                                                            )
                                                        }
                                                        className={
                                                            'workspace-input ' +
                                                            (clsx(
                                                                'w-full py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all',
                                                                isRTL
                                                                    ? 'pr-9 pl-4'
                                                                    : 'pl-9 pr-4',
                                                            ) || '')
                                                        }
                                                        id="field-deliverydriverform-6"
                                                    />
                                                </div>
                                            </div>
                                            <div className="max-h-60 overflow-y-auto p-1 custom-scrollbar">
                                                {availableTowns.filter((town) =>
                                                    (isRTL
                                                        ? town.arName ||
                                                          town.enName
                                                        : town.enName
                                                    )
                                                        .toLowerCase()
                                                        .includes(
                                                            townSearch.toLowerCase(),
                                                        ),
                                                ).length > 0 ? (
                                                    availableTowns
                                                        .filter((town) =>
                                                            (isRTL
                                                                ? town.arName ||
                                                                  town.enName
                                                                : town.enName
                                                            )
                                                                .toLowerCase()
                                                                .includes(
                                                                    townSearch.toLowerCase(),
                                                                ),
                                                        )
                                                        .map((town) => (
                                                            <button
                                                                key={town.id}
                                                                type="button"
                                                                onClick={() => {
                                                                    const newTownIds =
                                                                        formData.townIds.includes(
                                                                            town.id,
                                                                        )
                                                                            ? formData.townIds.filter(
                                                                                  (
                                                                                      id,
                                                                                  ) =>
                                                                                      id !==
                                                                                      town.id,
                                                                              )
                                                                            : [
                                                                                  ...formData.townIds,
                                                                                  town.id,
                                                                              ];
                                                                    setFormData(
                                                                        {
                                                                            ...formData,
                                                                            townIds:
                                                                                newTownIds,
                                                                        },
                                                                    );
                                                                }}
                                                                className={
                                                                    'workspace-button ' +
                                                                    (clsx(
                                                                        'w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-sm transition-all text-left',
                                                                        formData.townIds.includes(
                                                                            town.id,
                                                                        )
                                                                            ? 'bg-primary/5 dark:bg-primary/10 text-primary dark:text-primary-light font-semibold'
                                                                            : 'text-slate-600 dark:text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800/50',
                                                                    ) || '')
                                                                }
                                                            >
                                                                <span>
                                                                    {isRTL
                                                                        ? town.arName ||
                                                                          town.enName
                                                                        : town.enName}
                                                                </span>
                                                                {formData.townIds.includes(
                                                                    town.id,
                                                                ) && (
                                                                    <CheckSquare
                                                                        size={
                                                                            16
                                                                        }
                                                                        className="text-primary dark:text-primary"
                                                                    />
                                                                )}
                                                            </button>
                                                        ))
                                                ) : (
                                                    <div className="py-8 text-center text-slate-500 text-sm">
                                                        {t('common:no_results')}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Places Selection Dropdown */}
                            <div className="driver-service-field" ref={placeRef}>
                                <label
                                    className="workspace-label flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-500"
                                    id="driver-service-places-label"
                                    htmlFor="field-deliverydriverform-7"
                                >
                                    <MapPin
                                        size={16}
                                        className="text-primary"
                                    />
                                    {t('delivery:drivers.select_places')}
                                </label>

                                <div className="relative">
                                    <button
                                        type="button"
                                        disabled={formData.townIds.length === 0}
                                        aria-labelledby="driver-service-places-label driver-service-places-values"
                                        aria-expanded={placeDropdownOpen}
                                        onKeyDown={(event) => { if (event.key === 'Escape') setPlaceDropdownOpen(false); }}
                                        onClick={() =>
                                            setPlaceDropdownOpen(
                                                !placeDropdownOpen,
                                            )
                                        }
                                        className={
                                            'workspace-button ' +
                                            (clsx(
                                                'driver-service-select w-full flex items-center justify-between px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-medium transition-all text-left',
                                                placeDropdownOpen
                                                    ? 'ring-2 ring-primary/20 border-primary/20'
                                                    : 'hover:border-slate-300 dark:hover:border-slate-600',
                                                formData.townIds.length === 0 &&
                                                    ' cursor-not-allowed bg-slate-100 dark:bg-slate-900 font-normal',
                                            ) || '')
                                        }
                                    >
                                        <div id="driver-service-places-values" className="flex flex-wrap gap-1.5 overflow-hidden">
                                            {formData.placeIds.length > 0 ? (
                                                <div className="flex flex-wrap gap-1.5">
                                                    {formData.placeIds.map(
                                                        (id) => {
                                                            const place =
                                                                availablePlaces.find(
                                                                    (p) =>
                                                                        p.id ===
                                                                        id,
                                                                );
                                                            return (
                                                                <span
                                                                    key={id}
                                                                    className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-primary/10 dark:bg-primary/20 text-primary dark:text-primary-light rounded text-xs"
                                                                >
                                                                    {place
                                                                        ? isRTL
                                                                            ? place.arName ||
                                                                              place.enName
                                                                            : place.enName
                                                                        : id}
                                                                    <X
                                                                        size={
                                                                            12
                                                                        }
                                                                        className="cursor-pointer hover:text-primary dark:hover:text-primary-light"
                                                                        onClick={(
                                                                            e: React.MouseEvent,
                                                                        ) => {
                                                                            e.stopPropagation();
                                                                            setFormData(
                                                                                {
                                                                                    ...formData,
                                                                                    placeIds:
                                                                                        formData.placeIds.filter(
                                                                                            (
                                                                                                pid,
                                                                                            ) =>
                                                                                                pid !==
                                                                                                id,
                                                                                        ),
                                                                                },
                                                                            );
                                                                        }}
                                                                    />
                                                                </span>
                                                            );
                                                        },
                                                    )}
                                                </div>
                                            ) : (
                                                <span className="text-slate-500">
                                                    {formData.townIds.length ===
                                                    0
                                                        ? t(
                                                              'delivery:drivers.select_town_first',
                                                          )
                                                        : t(
                                                              'common:select_options',
                                                          )}
                                                </span>
                                            )}
                                        </div>
                                        <ChevronDown
                                            size={18}
                                            className={clsx(
                                                'text-slate-500 transition-transform',
                                                placeDropdownOpen &&
                                                    'rotate-180',
                                            )}
                                        />
                                    </button>

                                    {placeDropdownOpen &&
                                        formData.townIds.length > 0 && (
                                            <div className="workspace-panel absolute z-50 w-full mt-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-none overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                                                <div className="p-3 border-b border-slate-100 dark:border-slate-800">
                                                    <div className="relative">
                                                        <Search
                                                            size={14}
                                                            className={clsx(
                                                                'absolute top-1/2 -translate-y-1/2 text-slate-500',
                                                                isRTL
                                                                    ? 'right-3'
                                                                    : 'left-3',
                                                            )}
                                                        />
                                                        <input
                                                            type="text"
                                                            autoFocus
                                                            placeholder={t(
                                                                'common:search',
                                                            )}
                                                            value={placeSearch}
                                                            onChange={(e) =>
                                                                setPlaceSearch(
                                                                    e.target
                                                                        .value,
                                                                )
                                                            }
                                                            className={
                                                                'workspace-input ' +
                                                                (clsx(
                                                                    'w-full py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all',
                                                                    isRTL
                                                                        ? 'pr-9 pl-4'
                                                                        : 'pl-9 pr-4',
                                                                ) || '')
                                                            }
                                                            id="field-deliverydriverform-7"
                                                        />
                                                    </div>
                                                </div>
                                                <div className="max-h-60 overflow-y-auto p-1 custom-scrollbar">
                                                    {availablePlaces.filter(
                                                        (place) =>
                                                            (isRTL
                                                                ? place.arName ||
                                                                  place.enName
                                                                : place.enName
                                                            )
                                                                .toLowerCase()
                                                                .includes(
                                                                    placeSearch.toLowerCase(),
                                                                ),
                                                    ).length > 0 ? (
                                                        availablePlaces
                                                            .filter((place) =>
                                                                (isRTL
                                                                    ? place.arName ||
                                                                      place.enName
                                                                    : place.enName
                                                                )
                                                                    .toLowerCase()
                                                                    .includes(
                                                                        placeSearch.toLowerCase(),
                                                                    ),
                                                            )
                                                            .map((place) => (
                                                                <button
                                                                    key={
                                                                        place.id
                                                                    }
                                                                    type="button"
                                                                    onClick={() => {
                                                                        const newPlaceIds =
                                                                            formData.placeIds.includes(
                                                                                place.id,
                                                                            )
                                                                                ? formData.placeIds.filter(
                                                                                      (
                                                                                          id,
                                                                                      ) =>
                                                                                          id !==
                                                                                          place.id,
                                                                                  )
                                                                                : [
                                                                                      ...formData.placeIds,
                                                                                      place.id,
                                                                                  ];
                                                                        setFormData(
                                                                            {
                                                                                ...formData,
                                                                                placeIds:
                                                                                    newPlaceIds,
                                                                            },
                                                                        );
                                                                    }}
                                                                    className={
                                                                        'workspace-button ' +
                                                                        (clsx(
                                                                            'w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-sm transition-all text-left',
                                                                            formData.placeIds.includes(
                                                                                place.id,
                                                                            )
                                                                                ? 'bg-primary/5 dark:bg-primary/10 text-primary dark:text-primary-light font-semibold'
                                                                                : 'text-slate-600 dark:text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800/50',
                                                                        ) || '')
                                                                    }
                                                                >
                                                                    <span>
                                                                        {isRTL
                                                                            ? place.arName ||
                                                                              place.enName
                                                                            : place.enName}
                                                                    </span>
                                                                    {formData.placeIds.includes(
                                                                        place.id,
                                                                    ) && (
                                                                        <CheckSquare
                                                                            size={
                                                                                16
                                                                            }
                                                                            className="text-primary dark:text-primary"
                                                                        />
                                                                    )}
                                                                </button>
                                                            ))
                                                    ) : (
                                                        <div className="py-8 text-center text-slate-500 text-sm">
                                                            {t(
                                                                'delivery:drivers.no_places_found',
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Identity Verification - Restricted to REJECTED for updates */}
                    <div className="workspace-panel bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-none border border-slate-200 dark:border-slate-800 space-y-6 md:col-span-2">
                        <div className="flex items-center justify-between">
                            <h3 className="workspace-card-title text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                                <ImageIcon size={20} className="text-primary" />
                                {t('delivery:drivers.identity_verification')}
                            </h3>
                            {isEditMode &&
                                verificationStatus !== 'REJECTED' && (
                                    <span className="text-[11px] bg-slate-100 dark:bg-slate-800 text-slate-500 px-3 py-1 rounded-full font-semibold   border border-slate-200 dark:border-slate-700">
                                        {t(
                                            'delivery:drivers.locked_verification',
                                        )}
                                    </span>
                                )}
                        </div>

                        <div
                            className={clsx(
                                'grid grid-cols-1 md:grid-cols-3 gap-6',
                                isEditMode &&
                                    verificationStatus !== 'REJECTED' &&
                                    'pointer-events-none ',
                            )}
                        >
                            <FileUploadField
                                label={t('delivery:drivers.id_front')}
                                field="identityImageFront"
                                icon={CreditCard}
                            />
                            <FileUploadField
                                label={t('delivery:drivers.id_back')}
                                field="identityImageBack"
                                icon={CreditCard}
                            />
                            <FileUploadField
                                label={t('delivery:drivers.selfie')}
                                field="identityImageSelfie"
                                icon={Camera}
                                description={t('delivery:drivers.selfie_desc')}
                            />
                        </div>
                    </div>
                </div>
            </form>

            <ConfirmModal
                isOpen={showConfirmModal}
                title={t('delivery:drivers.confirm_update_title')}
                message={t('delivery:drivers.confirm_update_message')}
                onConfirm={() => {
                    setShowConfirmModal(false);
                    handleSubmit({ preventDefault: () => {} } as any); // Trigger submit again, now with modal bypassed
                }}
                onCancel={() => setShowConfirmModal(false)}
            />
        </>
    );
};

export default DeliveryDriverForm;
