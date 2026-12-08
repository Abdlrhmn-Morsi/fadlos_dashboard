import './product-detail.css';
import WorkspaceTableScroll from '../../components/ui/WorkspaceTableScroll';
import React, { useState, useEffect } from 'react';
import {
    Plus,
    Search,
    Edit,
    Trash2,
    Tag,
    Package,
    PackageOpen,
    Star,
    Eye,
    ShieldAlert,
    MoreVertical,
    Crown,
} from 'lucide-react';
import {
    Menu,
    MenuButton,
    MenuItem,
    MenuItems,
    Transition,
} from '@headlessui/react';
import clsx from 'clsx';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import productsApi from './api/products.api';
import categoriesApi from '../categories/api/categories.api';
import { ConfirmModal } from '../../components/ConfirmModal';
import { toast } from '../../utils/toast';

import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAuth } from '../../contexts/AuthContext';
import { useCache } from '../../contexts/CacheContext';
import { Permissions } from '../../types/permissions';
import { Pagination } from '../../components/common/Pagination';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import { getMySubscriptionUsage } from '../subscriptions/api/subscriptions.api';
import { useSubscription } from '../../hooks/useSubscription';

const ProductList = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const storeId = searchParams.get('storeId');
    const { user, hasPermission, hasAdminPermission } = useAuth();
    const { t } = useTranslation(['products', 'common']);
    const { isRTL } = useLanguage();
    const { getCache, setCache, invalidateCache } = useCache();
    const { usage } = useSubscription();
    const [products, setProducts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    // Pagination State
    const [page, setPage] = useState(1);
    const [limit] = useState(10);
    const [totalPages, setTotalPages] = useState(1);

    // Filters & Sorting State
    const [selectedCategory, setSelectedCategory] = useState('');
    const [isOfferFilter, setIsOfferFilter] = useState<boolean | undefined>(
        undefined,
    );
    const [hasDiscountFilter, setHasDiscountFilter] = useState<
        boolean | undefined
    >(undefined);
    const [sortBy, setSortBy] = useState('sortOrder');
    const [sortOrder, setSortOrder] = useState<'ASC' | 'DESC'>('ASC');
    const [categories, setCategories] = useState<any[]>([]);

    const [confirmOpen, setConfirmOpen] = useState(false);
    const [deleteId, setDeleteId] = useState<string | null>(null);

    const [statusToggleItem, setStatusToggleItem] = useState<any>(null);
    const isSystemAdmin =
        user?.role === 'admin' || user?.role === 'super_admin';

    useEffect(() => {
        const timer = setTimeout(
            () => {
                fetchProducts();
            },
            searchTerm ? 300 : 0,
        ); // Debounce search
        return () => clearTimeout(timer);
    }, [
        page,
        searchTerm,
        selectedCategory,
        isOfferFilter,
        hasDiscountFilter,
        sortBy,
        sortOrder,
    ]);

    useEffect(() => {
        fetchCategories();
    }, []);

    const fetchCategories = async () => {
        try {
            // Check cache first
            const cachedCategories = getCache<any[]>('categories');
            if (cachedCategories) {
                setCategories(cachedCategories);
                return;
            }

            // Fetch from API if not cached
            const res: any = await categoriesApi.getSellerCategories();
            const categoriesData = res.data || [];
            setCategories(categoriesData);

            // Cache the data
            setCache('categories', categoriesData);
        } catch (error) {
            console.error('Failed to fetch categories', error);
        }
    };

    // Reset to page 1 when search changes
    useEffect(() => {
        setPage(1);
    }, [searchTerm]);

    const fetchProducts = async () => {
        try {
            setLoading(true);
            const params: any = {
                page,
                limit,
                sortBy,
                sort: sortOrder,
            };
            if (searchTerm) params.search = searchTerm;
            if (selectedCategory) params.categoryId = selectedCategory;
            if (isOfferFilter !== undefined) params.isOffer = isOfferFilter;
            if (hasDiscountFilter !== undefined)
                params.hasDiscount = hasDiscountFilter;

            // Check cache first
            const cacheKey = 'products';
            const cachedData = getCache<any>(cacheKey, params);
            if (cachedData) {
                setProducts(cachedData.data || []);
                setTotalPages(cachedData.meta?.totalPages || 1);
                setLoading(false);
                return;
            }

            // Fetch from API if not cached
            const data: any = storeId
                ? await productsApi.getStoreProducts({ ...params, storeId })
                : await productsApi.getSellerProducts(params);

            if (data && data.data) {
                setProducts(data.data);
                if (data.meta) {
                    setTotalPages(data.meta.totalPages || 1);
                }

                // Cache the data
                setCache(cacheKey, data, params);
            } else {
                setProducts([]);
                setTotalPages(1);
            }
        } catch (error) {
            console.error('Failed to fetch products', error);
            toast.error(t('loadFailed'));
            setProducts([]);
            setTotalPages(1);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        setDeleteId(id);
        setConfirmOpen(true);
    };

    const confirmDelete = async () => {
        if (!deleteId) return;
        try {
            await productsApi.deleteProduct(deleteId);
            toast.success(t('deleteSuccess'));

            // Update the product status locally instead of removing it
            setProducts((prevProducts) =>
                prevProducts.map((p) =>
                    p.id === deleteId ? { ...p, isActive: false } : p,
                ),
            );

            // Invalidate products cache to force refresh on next load
            invalidateCache('products');
        } catch (error) {
            console.error('Failed to delete product', error);
            toast.error(t('deleteFailed'));
            // Refetch to restore the list if deletion failed
            fetchProducts();
        } finally {
            setConfirmOpen(false);
            setDeleteId(null);
        }
    };

    const confirmStatusToggle = async () => {
        if (!statusToggleItem) return;
        try {
            await productsApi.toggleStatus(
                statusToggleItem.id,
                !statusToggleItem.isActive,
            );
            toast.success(
                t('common:success', {
                    defaultValue: 'Status updated via toggle',
                }),
            );
            setProducts((prevProducts) =>
                prevProducts.map((p) =>
                    p.id === statusToggleItem.id
                        ? { ...p, isActive: !statusToggleItem.isActive }
                        : p,
                ),
            );
            invalidateCache('products');
        } catch (error: any) {
            console.error('Failed to update status', error);
            toast.error(
                t('common:error', { defaultValue: 'Failed to update status' }),
            );
        } finally {
            setStatusToggleItem(null);
        }
    };

    return (
        <div className="workspace-page p-6 max-w-full mx-auto space-y-6">
            {/* Header Section */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className={isRTL ? 'text-right' : 'text-left'}>
                    <h1 className="workspace-page-title text-3xl font-semibold text-slate-900 dark:text-white tracking-tight">
                        {t('title')}
                    </h1>
                    <p className="text-slate-500 dark:text-slate-500 mt-1">
                        {t('subtitle')}
                    </p>
                </div>
                {hasPermission(Permissions.PRODUCTS_CREATE) &&
                    !storeId &&
                    (usage &&
                    usage.limits.products !== -1 &&
                    products.length >= usage.limits.products ? (
                        <button
                            onClick={() => navigate('/subscription')}
                            className="workspace-button flex items-center justify-center gap-2 bg-primary   text-white px-5 py-2.5 rounded-lg   transition-colors w-full sm:w-auto font-medium shadow-none hover:shadow-none"
                            title={t('common:upgradeRequired', {
                                feature: t('common:productsLimit', {
                                    defaultValue: 'products',
                                }),
                            })}
                        >
                            <Crown size={20} className="text-amber-100" />
                            <span>{t('addProduct')}</span>
                        </button>
                    ) : (
                        <button
                            onClick={async () => {
                                try {
                                    const usageData =
                                        await getMySubscriptionUsage();
                                    if (
                                        usageData.limits.products !== -1 &&
                                        usageData.limits.products <=
                                            products.length
                                    ) {
                                        // Note: this might need totalItems from meta
                                        toast.error(
                                            t('common:upgradeRequired', {
                                                feature: t(
                                                    'common:productsLimit',
                                                    {
                                                        defaultValue:
                                                            'products',
                                                    },
                                                ),
                                            }),
                                        );
                                        navigate('/subscription');
                                        return;
                                    }
                                    navigate('/products/new');
                                } catch (e) {
                                    toast.error(
                                        t('common:errorCheckingLimits'),
                                    );
                                }
                            }}
                            className="workspace-button flex items-center gap-2 bg-primary hover:bg-primary text-white px-5 py-2.5 rounded-lg shadow-none hover:shadow-none transition-all duration-200 font-medium"
                            aria-label={String(t('addProduct'))}
                        >
                            <Plus size={20} />
                            <span>{t('addProduct')}</span>
                        </button>
                    ))}
            </div>

            {/* Search and Filters Bar */}
            <div className="workspace-panel bg-white dark:bg-slate-900 rounded-2xl shadow-none border border-slate-200 dark:border-slate-800 p-4 space-y-4">
                <div className="flex flex-col md:flex-row gap-4">
                    <div className="relative flex-1">
                        <Search
                            className={clsx(
                                'absolute top-1/2 -translate-y-1/2 text-slate-500',
                                isRTL ? 'right-3' : 'left-3',
                            )}
                            size={20}
                        />
                        <input
                            type="text"
                            placeholder={t('searchPlaceholder')}
                            className={
                                'workspace-input ' +
                                (clsx(
                                    'w-full py-2.5 bg-slate-50 dark:bg-slate-800 border-transparent focus:bg-white dark:focus:bg-slate-900 border focus:border-primary/20 rounded-xl transition-all duration-200 outline-none',
                                    isRTL
                                        ? 'pr-10 pl-4 text-right'
                                        : 'pl-10 pr-4',
                                ) || '')
                            }
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            aria-label={t('searchPlaceholder')}
                        />
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        {/* Category Filter */}
                        <select
                            value={selectedCategory}
                            onChange={(e) =>
                                setSelectedCategory(e.target.value)
                            }
                            className="workspace-select bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20"
                            aria-label={String(t('category'))}
                        >
                            <option value="">{t('category')}</option>
                            {categories.map((cat) => (
                                <option key={cat.id} value={cat.id}>
                                    {isRTL ? cat.nameAr || cat.name : cat.name}
                                </option>
                            ))}
                        </select>

                        {/* Offer Filter */}
                        <button
                            onClick={() =>
                                setIsOfferFilter(
                                    isOfferFilter === true ? undefined : true,
                                )
                            }
                            className={
                                'workspace-button ' +
                                (clsx(
                                    'flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 border',
                                    isOfferFilter === true
                                        ? 'bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-900/20 dark:border-amber-800 dark:text-amber-400'
                                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-500 dark:hover:bg-slate-700',
                                ) || '')
                            }
                            aria-label={String(t('isOffer'))}
                        >
                            <Tag
                                size={16}
                                className={
                                    isOfferFilter === true
                                        ? 'fill-amber-500'
                                        : ''
                                }
                            />
                            <span>{t('isOffer')}</span>
                        </button>

                        {/* Discount Filter */}
                        <button
                            onClick={() =>
                                setHasDiscountFilter(
                                    hasDiscountFilter === true
                                        ? undefined
                                        : true,
                                )
                            }
                            className={
                                'workspace-button ' +
                                (clsx(
                                    'flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 border',
                                    hasDiscountFilter === true
                                        ? 'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-900/20 dark:border-rose-800 dark:text-rose-400'
                                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-500 dark:hover:bg-slate-700',
                                ) || '')
                            }
                            aria-label={String(t('hasDiscount'))}
                        >
                            <Tag
                                size={16}
                                className={
                                    hasDiscountFilter === true
                                        ? 'fill-rose-500'
                                        : ''
                                }
                            />
                            <span>{t('hasDiscount')}</span>
                        </button>

                        <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 hidden md:block"></div>

                        {/* Sort By */}
                        <select
                            value={`${sortBy}:${sortOrder}`}
                            onChange={(e) => {
                                const [field, order] =
                                    e.target.value.split(':');
                                setSortBy(field);
                                setSortOrder(order as any);
                            }}
                            className="workspace-select bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20"
                            aria-label={String(t('sortOrder'))}
                        >
                            <option value="sortOrder:ASC">
                                {t('sortOrder')}
                            </option>
                            <option value="price:ASC">{t('lowToHigh')}</option>
                            <option value="price:DESC">{t('highToLow')}</option>
                            <option value="orderCount:DESC">
                                {t('topSelling')}
                            </option>
                            <option value="orderCount:ASC">
                                {t('lowSelling')}
                            </option>
                            <option value="averageRating:DESC">
                                {t('topRated')}
                            </option>
                            <option value="averageRating:ASC">
                                {t('lowRated')}
                            </option>
                            <option value="createdAt:DESC">
                                {t('common:newest')}
                            </option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Products Table */}
            <div className="workspace-panel bg-white dark:bg-slate-900 rounded-2xl shadow-none border border-slate-200 dark:border-slate-800 overflow-hidden">
                <WorkspaceTableScroll className="overflow-x-auto">
                    <table
                        className={
                            'workspace-table ' +
                            (clsx(
                                'w-full border-collapse',
                                isRTL ? 'text-right' : 'text-left',
                            ) || '')
                        }
                    >
                        <thead>
                            <tr className="bg-slate-50/50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
                                <th className="px-6 py-5 text-xs font-semibold text-slate-500 dark:text-slate-500  ">
                                    {t('product')}
                                </th>
                                <th className="px-6 py-5 text-xs font-semibold text-slate-500 dark:text-slate-500  ">
                                    {t('sortOrder')}
                                </th>
                                <th className="px-6 py-5 text-xs font-semibold text-slate-500 dark:text-slate-500  ">
                                    {t('rating', { defaultValue: 'Rating' })}
                                </th>
                                <th className="px-6 py-5 text-xs font-semibold text-slate-500 dark:text-slate-500  ">
                                    {t('stock')}
                                </th>
                                <th className="px-6 py-5 text-xs font-semibold text-slate-500 dark:text-slate-500  ">
                                    {t('price')}
                                </th>
                                <th className="px-6 py-5 text-xs font-semibold text-slate-500 dark:text-slate-500  ">
                                    {t('orderCount')}
                                </th>
                                <th className="px-6 py-5 text-xs font-semibold text-slate-500 dark:text-slate-500  ">
                                    {t('unitsSold')}
                                </th>
                                <th className="px-6 py-5 text-xs font-semibold text-slate-500 dark:text-slate-500  ">
                                    {t('status')}
                                </th>
                                <th
                                    className={clsx(
                                        'px-6 py-5 text-xs font-semibold text-slate-500 dark:text-slate-500  ',
                                        isRTL ? 'text-left' : 'text-right',
                                    )}
                                >
                                    {t('actions')}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {loading ? (
                                [...Array(5)].map((_, i) => (
                                    <tr key={i} className="animate-pulse">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 bg-slate-200 dark:bg-slate-700 rounded-lg"></div>
                                                <div className="space-y-2">
                                                    <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-32"></div>
                                                    <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-20"></div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-16"></div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-12"></div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-16"></div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-12"></div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-20"></div>
                                        </td>
                                        <td className="px-6 py-4"></td>
                                        <td className="px-6 py-4"></td>
                                    </tr>
                                ))
                            ) : products.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={9}
                                        className="px-6 py-12 text-center"
                                    >
                                        <div className="flex flex-col items-center justify-center text-slate-500">
                                            <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-full mb-4">
                                                <PackageOpen
                                                    size={48}
                                                    strokeWidth={1}
                                                    className="text-slate-500 dark:text-slate-600"
                                                />
                                            </div>
                                            <p className="text-lg font-medium text-slate-600 dark:text-slate-500">
                                                {t('noProductsFound')}
                                            </p>
                                            <p className="text-sm mt-1">
                                                {t('getStarted')}
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                products.map((product) => (
                                    <tr
                                        key={product.id}
                                        className="product-list-row group hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors duration-200"
                                        onClick={(event) => {
                                            // Keep native links and menu actions independent of row navigation.
                                            if (
                                                event.target instanceof Element &&
                                                event.target.closest(
                                                    'a, button, input, select, textarea, [role="menuitem"]',
                                                )
                                            ) {
                                                return;
                                            }
                                            if (window.getSelection()?.toString()) {
                                                return;
                                            }
                                            navigate(`/products/${product.id}`);
                                        }}
                                    >
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-4">
                                                <div className="relative flex-shrink-0">
                                                    {product.coverImage ? (
                                                        <ImageWithFallback
                                                            src={
                                                                product.coverImage
                                                            }
                                                            alt={product.name}
                                                            className="w-16 h-16 rounded-lg object-cover border border-slate-100 dark:border-slate-700 shadow-none  transition-transform duration-200"
                                                        />
                                                    ) : (
                                                        <div className="w-16 h-16 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 border border-slate-200 dark:border-slate-700  transition-transform duration-200">
                                                            <Package
                                                                size={20}
                                                                strokeWidth={
                                                                    1.5
                                                                }
                                                            />
                                                        </div>
                                                    )}
                                                    {product.isOffer && (
                                                        <div
                                                            className={clsx(
                                                                'absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-md text-[9px] font-semibold   shadow-none border',
                                                                'bg-amber-500 text-white border-amber-400 animate-pulse',
                                                            )}
                                                        >
                                                            {t('isOffer')}
                                                        </div>
                                                    )}
                                                    {product.isDisplayOnly && (
                                                        <div
                                                            className={clsx(
                                                                'absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-md text-[9px] font-semibold   shadow-none border whitespace-nowrap',
                                                                'bg-slate-800 text-white border-slate-700 dark:bg-slate-700 dark:border-slate-600',
                                                            )}
                                                        >
                                                            {t(
                                                                'displayOnlyBadge',
                                                                {
                                                                    defaultValue:
                                                                        'Display Only',
                                                                },
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                                <div>
                                                    <div className="flex flex-col">
                                                        <h3 className="workspace-card-title">
                                                            <Link
                                                                to={`/products/${product.id}`}
                                                                className="product-list-link font-semibold text-slate-800 dark:text-white hover:text-primary dark:hover:text-primary transition-colors"
                                                            >
                                                                {isRTL
                                                                    ? product.nameAr ||
                                                                      product.name
                                                                    : product.name}
                                                            </Link>
                                                        </h3>
                                                        {(product as any)
                                                            .isOverLimit && (
                                                            <div className="mt-1 flex items-center gap-1.5 text-amber-600 dark:text-amber-400 text-xs font-medium bg-amber-50 dark:bg-amber-900/20 px-3 py-1.5 rounded-lg w-fit">
                                                                <ShieldAlert
                                                                    size={14}
                                                                />
                                                                {t(
                                                                    'common:notAvailableInPlan',
                                                                    {
                                                                        defaultValue:
                                                                            'Not available in your current plan',
                                                                    },
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="flex items-center text-xs text-slate-500 mt-0.5">
                                                        <Tag
                                                            size={12}
                                                            className={
                                                                isRTL
                                                                    ? 'ml-1'
                                                                    : 'mr-1'
                                                            }
                                                        />
                                                        {(isRTL
                                                            ? product.category
                                                                  ?.nameAr ||
                                                              product.category
                                                                  ?.name
                                                            : product.category
                                                                  ?.name) ||
                                                            t('uncategorized')}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/50 px-2 py-1 rounded-md w-fit border border-slate-200 dark:border-slate-700">
                                                <span className="text-xs font-semibold text-slate-700 dark:text-slate-500">
                                                    #{product.sort || 0}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-1.5 bg-yellow-50 dark:bg-yellow-900/20 px-2 py-1 rounded-md w-fit border border-yellow-100 dark:border-yellow-900/40">
                                                <Star
                                                    size={14}
                                                    className="fill-yellow-400 text-yellow-400"
                                                />
                                                <span className="text-xs font-semibold text-yellow-700 dark:text-yellow-400">
                                                    {Number(
                                                        product.averageRating ||
                                                            0,
                                                    ).toFixed(1)}
                                                </span>
                                                <span className="text-[11px] text-yellow-600 dark:text-yellow-400  font-medium">
                                                    ({product.totalReviews || 0}
                                                    )
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            {product.trackInventory ? (
                                                <span
                                                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                                        product.inventory > 10
                                                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400'
                                                            : product.inventory >
                                                                0
                                                              ? 'bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400'
                                                              : 'bg-rose-50 text-rose-700 dark:bg-rose-900/20 dark:text-rose-400'
                                                    }`}
                                                >
                                                    {product.inventory}{' '}
                                                    {t('inStock')}
                                                </span>
                                            ) : (
                                                <span className="text-slate-500 text-xs italic">
                                                    {t('unlimited')}
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col">
                                                <span className="font-semibold text-slate-900 dark:text-white">
                                                    {Number(
                                                        product.price,
                                                    ).toFixed(2)}{' '}
                                                    {t('common:currencySymbol')}
                                                </span>
                                                {product.comparePrice &&
                                                    Number(
                                                        product.comparePrice,
                                                    ) >
                                                        Number(
                                                            product.price,
                                                        ) && (
                                                        <span className="text-xs text-slate-500 line-through decoration-rose-400/50">
                                                            {Number(
                                                                product.comparePrice,
                                                            ).toFixed(2)}{' '}
                                                            {t(
                                                                'common:currencySymbol',
                                                            )}
                                                        </span>
                                                    )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col gap-1.5 w-fit">
                                                <div className="flex items-center gap-1.5 px-2 py-1 rounded-md text-slate-600 dark:text-slate-500 font-medium text-xs">
                                                    <Package
                                                        size={14}
                                                        className=""
                                                    />
                                                    <span>
                                                        {product.orderCount ||
                                                            0}
                                                    </span>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-1.5 bg-primary/5 dark:bg-primary px-2 py-1 rounded-md w-fit border border-primary/20 dark:border-primary/40">
                                                <PackageOpen
                                                    size={14}
                                                    className="text-primary dark:text-primary"
                                                />
                                                <span className="text-xs font-semibold text-primary dark:text-primary">
                                                    {product.unitsSold || 0}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span
                                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                                                    product.isActive
                                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800'
                                                        : 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-500 dark:border-slate-700'
                                                }`}
                                            >
                                                <span
                                                    className={clsx(
                                                        'w-1.5 h-1.5 rounded-full',
                                                        isRTL
                                                            ? 'ml-1.5'
                                                            : 'mr-1.5',
                                                        product.isActive
                                                            ? 'bg-emerald-500'
                                                            : 'bg-slate-400',
                                                    )}
                                                />
                                                {product.isActive
                                                    ? t('active')
                                                    : t('draft')}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div
                                                className={clsx(
                                                    'flex items-center gap-2',
                                                    isRTL
                                                        ? 'justify-start'
                                                        : 'justify-end',
                                                )}
                                            >
                                                <Menu
                                                    as="div"
                                                    className="relative inline-block text-left"
                                                >
                                                    <MenuButton
                                                        className="p-2 text-slate-500 hover:text-primary hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all focus:outline-none"
                                                        aria-label={t(
                                                            'common:workspace.actions.actions',
                                                        )}
                                                    >
                                                        <MoreVertical
                                                            size={20}
                                                        />
                                                    </MenuButton>

                                                    <MenuItems
                                                        transition
                                                        anchor="bottom end"
                                                        className={
                                                            'workspace-menu ' +
                                                            (clsx(
                                                                'z-50 w-48 mt-1 bg-white dark:bg-slate-800 rounded-xl shadow-none border border-slate-200 dark:border-slate-700 py-2 focus:outline-none',
                                                                'transition duration-100 ease-out [--anchor-gap:4px] sm:[--anchor-gap:8px]',
                                                                'data-[closed]:scale-95 data-[closed]:opacity-0',
                                                            ) || '')
                                                        }
                                                    >
                                                        <MenuItem>
                                                            {({ focus }) => (
                                                                <button
                                                                    onClick={() =>
                                                                        navigate(
                                                                            `/products/${product.id}`,
                                                                        )
                                                                    }
                                                                    className={
                                                                        'workspace-button ' +
                                                                        (clsx(
                                                                            'w-full px-4 py-2.5 text-sm flex items-center gap-3 transition-colors',
                                                                            focus
                                                                                ? 'bg-slate-50 dark:bg-slate-700/50'
                                                                                : '',
                                                                            isRTL
                                                                                ? 'text-right'
                                                                                : 'text-left',
                                                                        ) || '')
                                                                    }
                                                                    aria-label={String(
                                                                        t(
                                                                            'common:view',
                                                                        ),
                                                                    )}
                                                                >
                                                                    <Eye
                                                                        size={
                                                                            16
                                                                        }
                                                                        className="text-slate-500"
                                                                    />
                                                                    <span className="text-slate-700 dark:text-slate-500 font-medium">
                                                                        {t(
                                                                            'common:view',
                                                                        )}
                                                                    </span>
                                                                </button>
                                                            )}
                                                        </MenuItem>

                                                        {hasPermission(
                                                            Permissions.PRODUCTS_UPDATE,
                                                        ) && (
                                                            <MenuItem>
                                                                {({
                                                                    focus,
                                                                }) => (
                                                                    <button
                                                                        onClick={() => {
                                                                            if (
                                                                                isSystemAdmin
                                                                            ) {
                                                                                setStatusToggleItem(
                                                                                    product,
                                                                                );
                                                                            } else {
                                                                                navigate(
                                                                                    `/products/edit/${product.id}`,
                                                                                );
                                                                            }
                                                                        }}
                                                                        className={
                                                                            'workspace-button ' +
                                                                            (clsx(
                                                                                'w-full px-4 py-2.5 text-sm flex items-center gap-3 transition-colors',
                                                                                focus
                                                                                    ? 'bg-slate-50 dark:bg-slate-700/50'
                                                                                    : '',
                                                                                isRTL
                                                                                    ? 'text-right'
                                                                                    : 'text-left',
                                                                            ) ||
                                                                                '')
                                                                        }
                                                                    >
                                                                        <Edit
                                                                            size={
                                                                                16
                                                                            }
                                                                            className="text-slate-500"
                                                                        />
                                                                        <span className="text-slate-700 dark:text-slate-500 font-medium">
                                                                            {isSystemAdmin
                                                                                ? t(
                                                                                      'toggleStatus',
                                                                                      {
                                                                                          defaultValue:
                                                                                              'Toggle Status',
                                                                                      },
                                                                                  )
                                                                                : t(
                                                                                      'common:edit',
                                                                                  )}
                                                                        </span>
                                                                    </button>
                                                                )}
                                                            </MenuItem>
                                                        )}

                                                        {hasPermission(
                                                            Permissions.PRODUCTS_DELETE,
                                                        ) &&
                                                            !isSystemAdmin && (
                                                                <>
                                                                    <div className="h-px bg-slate-100 dark:bg-slate-700/50 my-1 mx-3" />
                                                                    <MenuItem>
                                                                        {({
                                                                            focus,
                                                                        }) => (
                                                                            <button
                                                                                onClick={() =>
                                                                                    handleDelete(
                                                                                        product.id,
                                                                                    )
                                                                                }
                                                                                className={
                                                                                    'workspace-button ' +
                                                                                    (clsx(
                                                                                        'w-full px-4 py-2.5 text-sm flex items-center gap-3 transition-colors text-rose-600 dark:text-rose-400',
                                                                                        focus
                                                                                            ? 'bg-rose-50 dark:bg-rose-900/20'
                                                                                            : '',
                                                                                        isRTL
                                                                                            ? 'text-right'
                                                                                            : 'text-left',
                                                                                    ) ||
                                                                                        '')
                                                                                }
                                                                                aria-label={String(
                                                                                    t(
                                                                                        'common:delete',
                                                                                    ),
                                                                                )}
                                                                            >
                                                                                <Trash2
                                                                                    size={
                                                                                        16
                                                                                    }
                                                                                />
                                                                                <span className="font-medium">
                                                                                    {t(
                                                                                        'common:delete',
                                                                                    )}
                                                                                </span>
                                                                            </button>
                                                                        )}
                                                                    </MenuItem>
                                                                </>
                                                            )}
                                                    </MenuItems>
                                                </Menu>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </WorkspaceTableScroll>
            </div>

            <Pagination
                currentPage={page}
                totalPages={totalPages}
                onPageChange={setPage}
                isLoading={loading}
            />

            <ConfirmModal
                isOpen={confirmOpen}
                title={t('deleteProduct')}
                message={t('deleteConfirmation')}
                onConfirm={confirmDelete}
                onCancel={() => setConfirmOpen(false)}
            />

            <ConfirmModal
                isOpen={!!statusToggleItem}
                title={t('toggleStatus', { defaultValue: 'Toggle Status' })}
                message={t('statusToggleConfirmation', {
                    defaultValue:
                        'Are you sure you want to toggle the active status of this item?',
                })}
                onConfirm={confirmStatusToggle}
                onCancel={() => setStatusToggleItem(null)}
            />
        </div>
    );
};

export default ProductList;
