import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
    Check,
    LockKeyhole,
    LayoutDashboard,
    HeartHandshake,
    UsersRound,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../contexts/LanguageContext';
import BrandLogo from '../../components/common/BrandLogo';
import LanguageSwitcher from '../../components/common/LanguageSwitcher';
import ThemeToggle from '../../components/common/ThemeToggle';
import businessWorkspace from '../../assets/auth/business-workspace.webp';
import './auth.css';
import { getPortal } from '../../portal';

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
    const admin = getPortal() === 'admin';
    return (
        <div
            className={`auth-shell ${isRTL ? 'font-arabic' : 'font-sans'}`}
            dir={isRTL ? 'rtl' : 'ltr'}
        >
            <aside className="auth-story" aria-label={t('modern.aboutFadlos')}>
                <Link
                    to="/login"
                    className="auth-brand-link"
                    aria-label={isRTL ? 'فضلوس' : 'Fadlos'}
                >
                    <BrandLogo />
                </Link>
                <div className="auth-story-copy">
                    <span className="auth-eyebrow">
                        <i />
                        {t(admin ? 'admin.audience' : 'modern.forBusinessOwners')}
                    </span>
                    <p className="auth-story-title">
                        {t('modern.businessTitle')}
                        <br />
                        <span>{t('modern.businessHighlight')}</span>
                    </p>
                    <p className="auth-story-description">
                        {t(admin ? 'admin.storyIntro' : 'modern.storyIntro')}
                    </p>
                </div>
                <div className="auth-illustration-scene">
                    <div className="auth-illustration" aria-hidden="true">
                        <img
                            className="auth-business-art"
                            src={businessWorkspace}
                            alt=""
                            width={960}
                            height={640}
                            decoding="async"
                        />
                        <div
                            className="auth-business-caption"
                            dir={isRTL ? 'rtl' : 'ltr'}
                        >
                            <span className="auth-business-check">
                                <Check size={16} />
                            </span>
                            <span>{t('modern.welcomeTitle')}</span>
                        </div>
                    </div>
                </div>
                <div className="auth-story-footer">
                    <span>
                        <UsersRound size={16} />
                        {t('modern.team')}
                    </span>
                    <span>
                        <HeartHandshake size={16} />
                        {t('modern.customers')}
                    </span>
                    <span>
                        <LayoutDashboard size={16} />
                        {t('modern.operations')}
                    </span>
                </div>
            </aside>
            <section className="auth-stage">
                <header className="auth-toolbar">
                    <Link
                        to="/login"
                        className="auth-mobile-brand"
                        aria-label={isRTL ? 'فضلوس' : 'Fadlos'}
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
                            {t(admin ? 'admin.workspace' : 'modern.merchantWorkspace')}
                        </p>
                        <h1>{title}</h1>
                        <p>{description}</p>
                    </div>
                    {children}
                </main>
                <footer className="auth-footer">
                    <LockKeyhole size={13} />
                    <span>{t(admin ? 'admin.secureWorkspace' : 'modern.secureWorkspace')}</span>
                    <span className="auth-footer-dot">·</span>
                    <span>Fadlos</span>
                </footer>
            </section>
        </div>
    );
}
