import { detailPath } from '../../utils/detail-links';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
    ArrowLeft,
    Edit,
    CheckCircle,
    XCircle,
    AlertCircle,
} from 'lucide-react';
import productsApi from './api/products.api';
import ProductGallery from './ProductGallery';
import { useLanguage } from '../../contexts/LanguageContext';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import { Permissions } from '../../types/permissions';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import './product-detail.css';

interface ProductDetails {
    slug?: string;
    id: string;
    name: string;
    nameAr?: string;
    description?: string;
    descriptionAr?: string;
    coverImage?: string;
    images?: string[];
    price: number | string;
    comparePrice?: number | string;
    isActive: boolean;
    isAvailable: boolean;
    isDisplayOnly?: boolean;
    isOffer?: boolean;
    sku?: string;
    trackInventory?: boolean;
    inventory?: number;
    orderCount?: number;
    unitsSold?: number;
    category?: { name: string; nameAr?: string };
    variants?: {
        id: string;
        name: string;
        nameAr?: string;
        isRequired?: boolean;
        values?: { id: string; value: string; valueAr?: string }[];
    }[];
    addonsRequired?: boolean;
    addons?: {
        id: string;
        name: string;
        nameAr?: string;
        image?: string;
        price: number | string;
    }[];
}

export default function ProductDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { isRTL } = useLanguage();
    const { t } = useTranslation(['products', 'common', 'addons']);
    const { hasPermission, user } = useAuth();
    const [product, setProduct] = useState<ProductDetails | null>(null);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const isSystemAdmin =
        user?.role === 'admin' || user?.role === 'super_admin';

    useEffect(() => {
        let current = true;
        setLoading(true);
        setFailed(false);
        productsApi
            .getProduct(id!)
            .then((data) => {
                if (current) {
                    setProduct(data as ProductDetails);
                    const canonical = detailPath('products', data);
                    if (id && canonical !== `/products/${encodeURIComponent(id)}`) navigate(canonical, { replace: true });
                }
            })
            .catch(() => {
                if (current) {
                    setProduct(null);
                    setFailed(true);
                }
            })
            .finally(() => {
                if (current) setLoading(false);
            });
        return () => {
            current = false;
        };
    }, [id, attempt, navigate]);

    if (loading) return <LoadingSkeleton />;

    if (!product)
        return (
            <div
                className="workspace-page product-detail"
                dir={isRTL ? 'rtl' : 'ltr'}
            >
                <h1 className="workspace-page-title">{t('productDetails')}</h1>
                <div
                    className="workspace-panel product-detail-empty"
                    role="status"
                >
                    <AlertCircle size={28} aria-hidden="true" />
                    <p>{failed ? t('loadFailed') : t('noProductsFound')}</p>
                    <div className="product-detail-actions">
                        {failed && (
                            <button
                                className="workspace-button workspace-button-primary"
                                onClick={() => setAttempt((value) => value + 1)}
                            >
                                {t('retry')}
                            </button>
                        )}
                        <Link
                            className="workspace-button workspace-button-secondary"
                            to="/products"
                        >
                            {t('backToProducts')}
                        </Link>
                    </div>
                </div>
            </div>
        );

    const name = (isRTL && product.nameAr) || product.name;
    const category =
        (isRTL && product.category?.nameAr) ||
        product.category?.name ||
        t('uncategorized');
    const description =
        (isRTL && product.descriptionAr) ||
        product.description ||
        t('noDescription');
    const discounted = Number(product.comparePrice) > Number(product.price);
    const currency = t('common:currencySymbol');
    const stock = product.trackInventory
        ? Number(product.inventory || 0) > 0
            ? `${product.inventory} ${t('inStock')}`
            : t('outOfStock')
        : t('unlimited');

    return (
        <div
            className="workspace-page product-detail"
            dir={isRTL ? 'rtl' : 'ltr'}
        >
            <header className="product-detail-header">
                <div className="product-detail-heading">
                    <button
                        className="product-detail-back"
                        onClick={() => navigate(-1)}
                        aria-label={t('common:back')}
                    >
                        <ArrowLeft
                            size={20}
                            className={isRTL ? 'rotate-180' : ''}
                            aria-hidden="true"
                        />
                    </button>
                    <div>
                        <p className="product-detail-eyebrow">
                            {t('productDetails')}
                        </p>
                        <h1 className="workspace-page-title">{name}</h1>
                    </div>
                </div>
                {hasPermission(Permissions.PRODUCTS_UPDATE) &&
                    !isSystemAdmin && (
                        <Link
                            to={`/products/edit/${product.id}`}
                            className="workspace-button workspace-button-primary product-detail-edit"
                        >
                            <Edit size={16} aria-hidden="true" />
                            {t('editProduct')}
                        </Link>
                    )}
            </header>

            <div className="product-detail-overview">
                <ProductGallery
                    key={product.id}
                    name={name}
                    coverImage={product.coverImage}
                    images={product.images}
                />
                <section
                    className="workspace-panel product-detail-summary"
                    aria-label={t('productInformation')}
                >
                    <div className="product-detail-summary-top">
                        <div>
                            <p className="product-detail-label">
                                {t('category')}
                            </p>
                            <p className="product-detail-category">
                                {category}
                            </p>
                        </div>
                        <span
                            className="product-detail-badge"
                            data-tone={product.isActive ? 'success' : 'neutral'}
                        >
                            {product.isActive ? (
                                <CheckCircle size={14} aria-hidden="true" />
                            ) : (
                                <XCircle size={14} aria-hidden="true" />
                            )}
                            {product.isActive ? t('active') : t('draft')}
                        </span>
                    </div>
                    <div className="product-detail-pricing">
                        <p className="product-detail-label">{t('price')}</p>
                        <div className="product-detail-price">
                            <bdi>{Number(product.price).toFixed(2)}</bdi>
                            <span>{currency}</span>
                        </div>
                        {discounted && (
                            <p className="product-detail-compare">
                                {t('originalPrice')}{' '}
                                <del>
                                    <bdi>
                                        {Number(product.comparePrice).toFixed(
                                            2,
                                        )}
                                    </bdi>{' '}
                                    {currency}
                                </del>
                            </p>
                        )}
                        <div className="product-detail-badges">
                            <span
                                className="product-detail-badge"
                                data-tone={
                                    product.isAvailable ? 'success' : 'danger'
                                }
                            >
                                {product.isAvailable ? (
                                    <CheckCircle size={14} aria-hidden="true" />
                                ) : (
                                    <XCircle size={14} aria-hidden="true" />
                                )}
                                {product.isAvailable
                                    ? t('available')
                                    : t('unavailable')}
                            </span>
                            {product.isOffer && (
                                <span className="product-detail-badge">
                                    {t('isOffer')}
                                </span>
                            )}
                            {product.isDisplayOnly && (
                                <span className="product-detail-badge">
                                    {t('displayOnlyBadge')}
                                </span>
                            )}
                        </div>
                    </div>
                    <dl className="product-detail-facts">
                        <div>
                            <dt>{t('stock')}</dt>
                            <dd>{stock}</dd>
                        </div>
                        <div>
                            <dt>{t('orderCount')}</dt>
                            <dd>{product.orderCount || 0}</dd>
                        </div>
                        <div>
                            <dt>{t('unitsSold')}</dt>
                            <dd>{product.unitsSold || 0}</dd>
                        </div>
                    </dl>
                    {product.sku && (
                        <dl className="product-detail-sku">
                            <div>
                                <dt>{t('sku')}</dt>
                                <dd>
                                    <bdi>{product.sku}</bdi>
                                </dd>
                            </div>
                        </dl>
                    )}
                    <section className="product-detail-description">
                        <h2>{t('description')}</h2>
                        <p>{description}</p>
                    </section>
                </section>
            </div>

            {(!!product.variants?.length || !!product.addons?.length) && (
                <div className="product-detail-sections">
                    {!!product.variants?.length && (
                        <section className="workspace-panel product-detail-section">
                            <h2>{t('variants')}</h2>
                            {product.variants.map((variant) => (
                                <div
                                    key={variant.id}
                                    className="product-detail-option"
                                >
                                    <h3>
                                        {(isRTL && variant.nameAr) ||
                                            variant.name}
                                        {variant.isRequired && (
                                            <span className="product-detail-required">
                                                {t('common:required')}
                                            </span>
                                        )}
                                    </h3>
                                    <ul className="product-detail-values">
                                        {variant.values?.map((value) => (
                                            <li key={value.id}>
                                                {(isRTL && value.valueAr) ||
                                                    value.value}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </section>
                    )}
                    {!!product.addons?.length && (
                        <section className="workspace-panel product-detail-section">
                            <div className="product-detail-section-heading">
                                <h2>{t('addons:title')}</h2>
                                {product.addonsRequired && (
                                    <span className="product-detail-required">
                                        {t('common:required')}
                                    </span>
                                )}
                            </div>
                            <ul className="product-detail-addons">
                                {product.addons.map((addon) => (
                                    <li key={addon.id}>
                                        {addon.image && (
                                            <ImageWithFallback
                                                src={addon.image}
                                                alt=""
                                                className="product-detail-addon-image object-cover"
                                            />
                                        )}
                                        <span>
                                            {(isRTL && addon.nameAr) ||
                                                addon.name}
                                        </span>
                                        <strong>
                                            <bdi>
                                                {Number(addon.price).toFixed(2)}
                                            </bdi>{' '}
                                            {currency}
                                        </strong>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                </div>
            )}
        </div>
    );
}
