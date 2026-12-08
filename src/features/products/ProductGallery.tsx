import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';

function ProductImage({ src, alt }: { src?: string; alt: string }) {
    const { t } = useTranslation('products');
    const [failed, setFailed] = useState(false);
    return src && !failed ? (
        <img src={src} alt={alt} onError={() => setFailed(true)} />
    ) : (
        <div
            className="product-gallery-empty"
            role="img"
            aria-label={t('noImage')}
        >
            <ImageOff size={32} aria-hidden="true" />
            <span>{t('noImage')}</span>
        </div>
    );
}

export default function ProductGallery({
    name,
    coverImage,
    images = [],
}: {
    name: string;
    coverImage?: string;
    images?: string[] | null;
}) {
    const { t } = useTranslation('products');
    const sources = [
        ...new Set(
            [coverImage, ...(images || [])].filter(
                (src): src is string => !!src,
            ),
        ),
    ];
    const [selected, setSelected] = useState(0);
    const current = sources[selected] || sources[0];

    return (
        <section className="product-gallery" aria-label={t('media')}>
            <div className="product-gallery-stage">
                <ProductImage
                    key={current || 'empty'}
                    src={current}
                    alt={`${name} — ${t('imageNumber', { number: selected + 1 })}`}
                />
            </div>
            {sources.length > 1 && (
                <div
                    className="product-gallery-thumbnails"
                    aria-label={t('galleryImages')}
                >
                    {sources.map((src, index) => (
                        <button
                            key={src}
                            type="button"
                            onClick={() => setSelected(index)}
                            aria-pressed={selected === index}
                            aria-label={t('viewImage', { number: index + 1 })}
                            className="product-gallery-thumbnail"
                        >
                            <ProductImage src={src} alt="" />
                        </button>
                    ))}
                </div>
            )}
        </section>
    );
}
