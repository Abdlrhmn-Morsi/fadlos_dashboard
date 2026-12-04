import { useLanguage } from '../../contexts/LanguageContext';
import appLogo from '../../assets/app_logo_primary.png';

export default function BrandLogo({
    inverse = false,
    compact = false,
}: {
    inverse?: boolean;
    compact?: boolean;
}) {
    const { isRTL } = useLanguage();
    return (
        <span
            className={`fadlos-brand ${inverse ? 'fadlos-brand-inverse' : ''}`}
            role="img"
            aria-label={isRTL ? 'فضلوس' : 'Fadlos'}
        >
            <span
                aria-hidden="true"
                className="fadlos-brand-mark"
                style={{
                    maskImage: `url(${appLogo})`,
                    WebkitMaskImage: `url(${appLogo})`,
                }}
            />
            {!compact && (
                <span
                    aria-hidden="true"
                    dir={isRTL ? 'rtl' : 'ltr'}
                    className={`fadlos-brand-name ${isRTL ? 'fadlos-brand-name-ar' : ''}`}
                >
                    {isRTL ? 'فضلوس' : 'fadlos'}<span>.</span>
                </span>
            )}
        </span>
    );
}
