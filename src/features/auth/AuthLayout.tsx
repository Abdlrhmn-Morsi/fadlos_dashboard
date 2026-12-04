import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
    Check,
    LockKeyhole,
    Package,
    Pause,
    Play,
    ShoppingBag,
    Truck,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../contexts/LanguageContext';
import BrandLogo from '../../components/common/BrandLogo';
import LanguageSwitcher from '../../components/common/LanguageSwitcher';
import ThemeToggle from '../../components/common/ThemeToggle';
import './auth.css';

export default function AuthLayout({
    title,
    description,
    children,
    wide = false,
}: {
    title: string;
    description: string;
    children: ReactNode;
    wide?: boolean;
}) {
    const { t } = useTranslation('auth');
    const { isRTL } = useLanguage();
    const [motionPaused, setMotionPaused] = useState(() => {
        try {
            return (
                localStorage.getItem('fadlos-illustration-paused') === 'true'
            );
        } catch {
            return false;
        }
    });
    const [pageVisible, setPageVisible] = useState(() => !document.hidden);

    useEffect(() => {
        const updateVisibility = () => setPageVisible(!document.hidden);
        document.addEventListener('visibilitychange', updateVisibility);
        return () =>
            document.removeEventListener('visibilitychange', updateVisibility);
    }, []);

    const toggleMotion = () => {
        const next = !motionPaused;
        setMotionPaused(next);
        try {
            localStorage.setItem('fadlos-illustration-paused', String(next));
        } catch {
            // The control still works when browser storage is unavailable.
        }
    };
    return (
        <div
            className={`auth-shell ${isRTL ? 'font-arabic' : 'font-sans'}`}
            dir={isRTL ? 'rtl' : 'ltr'}
        >
            <aside className="auth-story" aria-label={t('modern.aboutFadlos')}>
                <Link
                    to="/login"
                    className="auth-brand-link"
                    aria-label="Fadlos"
                >
                    <BrandLogo />
                </Link>
                <div className="auth-story-copy">
                    <span className="auth-eyebrow">
                        <i />
                        {t('modern.forLocalBusiness')}
                    </span>
                    <p className="auth-story-title">
                        {t('modern.goodFood')}
                        <br />
                        <span>{t('modern.closeToHome')}</span>
                    </p>
                    <p className="auth-story-description">
                        {t('modern.storyIntro')}
                    </p>
                </div>
                <div
                    className="auth-illustration-scene"
                    data-motion-paused={motionPaused || !pageVisible}
                >
                    <div className="auth-illustration" aria-hidden="true">
                        <div className="auth-illustration-orbit" />
                        <span className="auth-illustration-mark">
                            <BrandLogo compact />
                        </span>
                        <div className="auth-store-label">
                            <span>
                                <ShoppingBag size={22} />
                            </span>
                            <div>
                                <strong>{t('modern.yourBusiness')}</strong>
                                <small>{t('modern.roomToGrow')}</small>
                            </div>
                            <i>
                                <Check size={16} />
                            </i>
                        </div>
                        <div className="auth-order-label">
                            <Package size={20} />
                            <span>{t('modern.everythingInOrder')}</span>
                            <span className="auth-order-dot" />
                        </div>
                    </div>
                    <button
                        type="button"
                        className="auth-motion-toggle"
                        onClick={toggleMotion}
                        aria-label={t(
                            motionPaused
                                ? 'modern.playAnimation'
                                : 'modern.pauseAnimation',
                        )}
                    >
                        {motionPaused ? (
                            <Play size={13} />
                        ) : (
                            <Pause size={13} />
                        )}
                        <span>
                            {t(
                                motionPaused
                                    ? 'modern.playAnimation'
                                    : 'modern.pauseAnimation',
                            )}
                        </span>
                    </button>
                </div>
                <div className="auth-story-footer">
                    <span>
                        <Package size={16} />
                        {t('modern.products')}
                    </span>
                    <span>
                        <ShoppingBag size={16} />
                        {t('modern.orders')}
                    </span>
                    <span>
                        <Truck size={16} />
                        {t('modern.delivery')}
                    </span>
                </div>
            </aside>
            <section className="auth-stage">
                <header className="auth-toolbar">
                    <Link
                        to="/login"
                        className="auth-mobile-brand"
                        aria-label="Fadlos"
                    >
                        <BrandLogo />
                    </Link>
                    <div>
                        <LanguageSwitcher />
                        <ThemeToggle />
                    </div>
                </header>
                <main className={`auth-main ${wide ? 'auth-main-wide' : ''}`}>
                    <div className="auth-form-heading">
                        <p className="auth-eyebrow">
                            {t('modern.merchantWorkspace')}
                        </p>
                        <h1>{title}</h1>
                        <p>{description}</p>
                    </div>
                    {children}
                </main>
                <footer className="auth-footer">
                    <LockKeyhole size={13} />
                    <span>{t('modern.secureWorkspace')}</span>
                    <span className="auth-footer-dot">·</span>
                    <span>Fadlos</span>
                </footer>
            </section>
        </div>
    );
}
