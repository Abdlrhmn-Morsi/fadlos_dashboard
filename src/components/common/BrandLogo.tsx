import appLogo from '../../assets/app_logo_primary.png';

export default function BrandLogo({
    inverse = false,
    compact = false,
}: {
    inverse?: boolean;
    compact?: boolean;
}) {
    return (
        <span
            className={`fadlos-brand ${inverse ? 'fadlos-brand-inverse' : ''}`}
            role="img"
            aria-label="Fadlos"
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
                    dir="ltr"
                    className="fadlos-brand-name"
                >
                    fadlos<span>.</span>
                </span>
            )}
        </span>
    );
}
