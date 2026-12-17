import PreparationTimePicker from '../../../components/common/PreparationTimePicker';
import LoadingSkeleton from '../../../components/common/LoadingSkeleton';
import React from 'react';
import { useForm } from 'react-hook-form';
import { CreateBranchDto, Branch } from '../../../types/branch';
import { getMyStoreDeliveryAreas } from '../../towns/api/towns.api';
import { MapPin, Zap } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../../contexts/LanguageContext';
import toolsApi from '../../../services/tools.api';
import { toast } from '../../../utils/toast';

interface BranchFormProps {
    initialData?: Branch;
    onSubmit: (data: CreateBranchDto) => void;
    isLoading: boolean;
}

export const BranchForm: React.FC<BranchFormProps> = ({ initialData, onSubmit, isLoading }) => {
    const { t } = useTranslation(['branches', 'common']);
    const { isRTL } = useLanguage();
    const [isTranslating, setIsTranslating] = React.useState(false);

    const {
        register,
        handleSubmit,
        setValue,
        watch,
        reset,
        formState: { errors },
    } = useForm<CreateBranchDto>({
        defaultValues: {
            prepMinutesOverride: null,
            addressAr: '',
            addressEn: '',
            phone: '',
            isActive: true,
            link: '',
            townId: '',
            placeId: '',
            isMainBranch: false,
            latitude: undefined,
            longitude: undefined,
        },
    });

    React.useEffect(() => {
        if (initialData) {
            reset({
                prepMinutesOverride: initialData.prepMinutesOverride ?? null,
                addressAr: initialData.addressAr || '',
                addressEn: initialData.addressEn || '',
                phone: initialData.phone || '',
                isActive: initialData.isActive ?? true,
                link: initialData.link || '',
                townId: initialData.townId || initialData.town?.id || '',
                placeId: initialData.placeId || initialData.place?.id || '',
                isMainBranch: initialData.isMainBranch || false,
                latitude: initialData.latitude != null ? Number(initialData.latitude) : undefined,
                longitude:
                    initialData.longitude != null ? Number(initialData.longitude) : undefined,
            });
        } else {
            reset({
                prepMinutesOverride: null,
                addressAr: '',
                addressEn: '',
                phone: '',
                isActive: true,
                link: '',
                townId: '',
                placeId: '',
                isMainBranch: false,
                latitude: undefined,
                longitude: undefined,
            });
        }
    }, [initialData, reset]);

    const [towns, setTowns] = React.useState<any[]>([]);
    const [places, setPlaces] = React.useState<any[]>([]);
    const [deliveryAreas, setDeliveryAreas] = React.useState<any[]>([]);
    const [loadingTowns, setLoadingTowns] = React.useState(false);

    const selectedTownId = watch('townId');

    // Fetch delivery areas once
    React.useEffect(() => {
        const fetchDeliveryAreas = async () => {
            try {
                setLoadingTowns(true);
                const areas = await getMyStoreDeliveryAreas();
                setDeliveryAreas(areas);

                const uniqueTownsMap = new Map();
                areas.forEach((area: any) => {
                    const town = area.place.town;
                    if (!uniqueTownsMap.has(town.id)) {
                        uniqueTownsMap.set(town.id, town);
                    }
                });
                setTowns(Array.from(uniqueTownsMap.values()));
            } catch (error) {
                console.error('Failed to fetch delivery areas:', error);
                toast.error(t('failedToFetchTowns', 'Failed to load delivery areas'));
            } finally {
                setLoadingTowns(false);
            }
        };
        fetchDeliveryAreas();
    }, [t]);

    // Restore Town selection when towns list is populated
    React.useEffect(() => {
        const townId = initialData?.townId || initialData?.town?.id;
        if (townId && towns.length > 0) {
            const hasInitialTown = towns.some((t: any) => t.id === townId);
            if (hasInitialTown) {
                setValue('townId', townId, { shouldValidate: true });
            }
        }
    }, [towns, initialData, setValue]);

    // Filter places based on town selection
    React.useEffect(() => {
        if (!selectedTownId || deliveryAreas.length === 0) {
            setPlaces([]);
            return;
        }
        const townPlaces = deliveryAreas
            .filter((area: any) => area.place.town.id === selectedTownId)
            .map((area: any) => area.place);
        setPlaces(townPlaces);
    }, [selectedTownId, deliveryAreas]);

    // Restore Place selection when places list is populated
    React.useEffect(() => {
        const townId = initialData?.townId || initialData?.town?.id;
        const placeId = initialData?.placeId || initialData?.place?.id;
        if (placeId && places.length > 0 && selectedTownId === townId) {
            const hasInitialPlace = places.some((p) => p.id === placeId);
            if (hasInitialPlace) {
                setValue('placeId', placeId, { shouldValidate: true });
            }
        }
    }, [places, initialData, selectedTownId, setValue]);

    const addressEn = watch('addressEn');

    const handleTranslate = async (value: string) => {
        if (!value || addressEn) return;
        try {
            setIsTranslating(true);
            const res: any = await toolsApi.translate(value, 'ar', 'en');
            const translated = typeof res === 'string' ? res : res.translatedText;
            if (translated) {
                setValue('addressEn', translated);
                toast.success(t('autoTranslated'));
            }
        } catch (error) {
            console.error('Translation error', error);
        } finally {
            setIsTranslating(false);
        }
    };

    const extractCoordinates = () => {
        const link = watch('link');
        if (!link) {
            toast.error(t('linkRequired'));
            return;
        }

        // Try to match @lat,lng format
        const atMatch = link.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
        if (atMatch) {
            setValue('latitude', parseFloat(atMatch[1]), {
                shouldDirty: true,
                shouldValidate: true,
            });
            setValue('longitude', parseFloat(atMatch[2]), {
                shouldDirty: true,
                shouldValidate: true,
            });
            toast.success(t('coordinatesExtracted'));
            return;
        }

        // Try to match q=lat,lng format
        const qMatch = link.match(/q=(-?\d+\.\d+),(-?\d+\.\d+)/);
        if (qMatch) {
            setValue('latitude', parseFloat(qMatch[1]), {
                shouldDirty: true,
                shouldValidate: true,
            });
            setValue('longitude', parseFloat(qMatch[2]), {
                shouldDirty: true,
                shouldValidate: true,
            });
            toast.success(t('coordinatesExtracted'));
            return;
        }

        // Try to match search/lat,lng format
        const searchMatch = link.match(/search\/(-?\d+\.\d+),(-?\d+\.\d+)/);
        if (searchMatch) {
            setValue('latitude', parseFloat(searchMatch[1]), {
                shouldDirty: true,
                shouldValidate: true,
            });
            setValue('longitude', parseFloat(searchMatch[2]), {
                shouldDirty: true,
                shouldValidate: true,
            });
            toast.success(t('coordinatesExtracted'));
            return;
        }

        toast.error(t('extractionFailed'));
    };

    const error = (name: keyof CreateBranchDto) =>
        errors[name] && (
            <p className="branch-field-error" id={`branch-${name}-error`} role="alert">
                {errors[name]?.message}
            </p>
        );
    const field = (
        name: 'addressAr' | 'addressEn' | 'phone' | 'link' | 'latitude' | 'longitude',
        label: string,
        requiredKey: string,
        type = 'text',
        dir?: 'rtl' | 'ltr',
    ) => (
        <div className="branch-field">
            <label htmlFor={`branch-${name}`}>
                {t(label)} <span aria-hidden="true">*</span>
            </label>
            <input
                id={`branch-${name}`}
                type={type}
                step={type === 'number' ? 'any' : undefined}
                dir={dir}
                className="workspace-input"
                aria-required="true"
                aria-invalid={!!errors[name]}
                aria-describedby={errors[name] ? `branch-${name}-error` : undefined}
                {...register(name, {
                    required: t(requiredKey),
                    ...(type === 'number' ? { valueAsNumber: true } : {}),
                    ...(name === 'addressAr'
                        ? { onBlur: (e) => handleTranslate(e.target.value) }
                        : {}),
                })}
            />
            {name === 'addressEn' && isTranslating && <p role="status">{t('translating')}</p>}
            {error(name)}
        </div>
    );
    return (
        <form
            id="branch-editor-form"
            noValidate
            onSubmit={handleSubmit(onSubmit)}
            className="workspace-form branch-form"
        >
            <fieldset disabled={isLoading}>
                <legend>{t('addressSection')}</legend>
                <p className="branch-section-help">{t('addressHelp')}</p>
                {!loadingTowns && deliveryAreas.length === 0 && (
                    <p className="branch-limit-note" role="status">
                        {t('noDeliveryAreasDefined')}
                    </p>
                )}
                {loadingTowns && <LoadingSkeleton variant="inline" />}
                <div className="branch-form-grid">
                    <div className="branch-field">
                        <label htmlFor="branch-townId">
                            {t('town')} <span aria-hidden="true">*</span>
                        </label>
                        <select
                            id="branch-townId"
                            className="workspace-select"
                            aria-required="true"
                            aria-invalid={!!errors.townId}
                            aria-describedby={errors.townId ? 'branch-townId-error' : undefined}
                            {...register('townId', {
                                required: t('townRequired'),
                                onChange: () => setValue('placeId', '', { shouldValidate: false }),
                            })}
                        >
                            <option value="">{t('selectTown')}</option>
                            {towns.map((town) => (
                                <option key={town.id} value={town.id}>
                                    {isRTL
                                        ? town.arName || town.enName
                                        : town.enName || town.arName}
                                </option>
                            ))}
                        </select>
                        {error('townId')}
                    </div>
                    <div className="branch-field">
                        <label htmlFor="branch-placeId">
                            {t('place')} <span aria-hidden="true">*</span>
                        </label>
                        <select
                            id="branch-placeId"
                            disabled={!selectedTownId}
                            className="workspace-select"
                            aria-required="true"
                            aria-invalid={!!errors.placeId}
                            aria-describedby={errors.placeId ? 'branch-placeId-error' : undefined}
                            {...register('placeId', { required: t('placeRequired') })}
                        >
                            <option value="">
                                {t(selectedTownId ? 'selectArea' : 'chooseTownFirst')}
                            </option>
                            {places.map((place) => (
                                <option key={place.id} value={place.id}>
                                    {isRTL
                                        ? place.arName || place.enName
                                        : place.enName || place.arName}
                                </option>
                            ))}
                        </select>
                        {error('placeId')}
                    </div>
                    {field('addressAr', 'addressAr', 'addressArRequired', 'text', 'rtl')}
                    {field('addressEn', 'addressEn', 'addressEnRequired', 'text', 'ltr')}
                    {field('phone', 'phone', 'phoneRequired', 'tel', 'ltr')}
                </div>
            </fieldset>
            <fieldset disabled={isLoading}>
                <legend>
                    <MapPin size={16} aria-hidden="true" />
                    {t('mapSection')}
                </legend>
                <p className="branch-section-help">{t('linkDescription')}</p>
                <div className="branch-map-entry">
                    {field('link', 'link', 'linkRequired', 'url', 'ltr')}
                    <button
                        type="button"
                        className="workspace-button workspace-button-secondary"
                        onClick={extractCoordinates}
                    >
                        <Zap size={14} aria-hidden="true" />
                        {t('extractCoords')}
                    </button>
                </div>
                <div className="branch-form-grid branch-coordinate-grid">
                    {field('latitude', 'latitude', 'latRequired', 'number', 'ltr')}
                    {field('longitude', 'longitude', 'lngRequired', 'number', 'ltr')}
                </div>
            </fieldset>
            <fieldset disabled={isLoading}>
                <legend>{t('availabilitySection')}</legend>
                <PreparationTimePicker id="branch-preparation" value={watch('prepMinutesOverride') == null ? '' : String(watch('prepMinutesOverride'))} onChange={value => setValue('prepMinutesOverride', value ? Number(value) : null, { shouldDirty: true })} label={t('orders:preparation.branchLabel')} placeholder={t('orders:preparation.branchDefault')} help={t('orders:preparation.branchHelp')} disabled={isLoading} />
                <div className="branch-options">
                    <label>
                        <input
                            type="checkbox"
                            className="workspace-choice"
                            {...register('isActive')}
                            aria-describedby="branch-active-help"
                        />
                        <span>
                            <strong>{t('activeStatus')}</strong>
                            <small id="branch-active-help">{t('activeStatusDesc')}</small>
                        </span>
                    </label>
                    <label>
                        <input
                            type="checkbox"
                            className="workspace-choice"
                            {...register('isMainBranch')}
                            aria-describedby="branch-main-help"
                        />
                        <span>
                            <strong>{t('isMainBranch')}</strong>
                            <small id="branch-main-help">{t('isMainBranchDesc')}</small>
                        </span>
                    </label>
                </div>
            </fieldset>
        </form>
    );
};
