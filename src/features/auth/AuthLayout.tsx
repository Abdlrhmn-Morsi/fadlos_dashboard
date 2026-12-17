import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
    Check,
    LockKeyhole,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../contexts/LanguageContext';
import BrandLogo from '../../components/common/BrandLogo';
import LanguageSwitcher from '../../components/common/LanguageSwitcher';
import ThemeToggle from '../../components/common/ThemeToggle';
import businessWorkspace from '../../assets/auth/business-workspace.webp';
import storeFeature from '../../assets/auth/feature-store.webp';
import teamFeature from '../../assets/auth/feature-team.webp';
import insightsFeature from '../../assets/auth/feature-insights.webp';
import './auth.css';
import { getPortal } from '../../portal';

export default function AuthLayout({
    title,
    description,
    children,
    wide = false,
    signIn = false,
}: {
    title: string;
    description: string;
    children: ReactNode;
    wide?: boolean;
    signIn?: boolean;
}) {
    const { t } = useTranslation('auth');
    const { isRTL } = useLanguage();
    const admin = getPortal() === 'admin';
    return (
        <div
            className={`auth-shell ${signIn ? 'auth-sign-in' : ''} ${isRTL ? 'font-arabic' : 'font-sans'}`}
            dir={isRTL ? 'rtl' : 'ltr'}
        >
            <aside className="auth-story" aria-label={t('modern.aboutFadlos')}>
                <div className="auth-story-copy">
                    <p className="auth-story-title">
                        {t('modern.businessTitle')}
                        <br />
                        <span>{t('modern.businessHighlight')}</span>
                    </p>
                    <p className="auth-story-description">
                        {t(admin ? 'admin.storyIntro' : 'modern.storyIntro')}
                    </p>
                    <ul className="auth-story-benefits">
                        <li>
                            <img src={storeFeature} alt="" width={256} height={256} decoding="async" />
                            <strong>{t(admin ? 'admin.benefitStoresTitle' : 'modern.benefitOrdersTitle')}</strong>
                            <span>{t(admin ? 'admin.benefitStores' : 'modern.benefitOrders')}</span>
                        </li>
                        <li>
                            <img src={teamFeature} alt="" width={256} height={256} decoding="async" />
                            <strong>{t(admin ? 'admin.benefitTeamTitle' : 'modern.benefitTeamTitle')}</strong>
                            <span>{t(admin ? 'admin.benefitTeam' : 'modern.benefitTeam')}</span>
                        </li>
                        <li>
                            <img src={insightsFeature} alt="" width={256} height={256} decoding="async" />
                            <strong>{t(admin ? 'admin.benefitActivityTitle' : 'modern.benefitInsightsTitle')}</strong>
                            <span>{t(admin ? 'admin.benefitActivity' : 'modern.benefitInsights')}</span>
                        </li>
                    </ul>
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
            </aside>
            <div className="auth-stage">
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
                        {!signIn && (
                            <p className="auth-eyebrow">
                                {t(admin ? 'admin.workspace' : 'modern.merchantWorkspace')}
                            </p>
                        )}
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
            </div>
        </div>
    );
}
