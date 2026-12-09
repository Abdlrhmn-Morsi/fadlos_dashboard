import BrandLogo from '../components/common/BrandLogo';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import { useLanguage } from '../contexts/LanguageContext';

/** Preserve dashboard geometry while the server verifies the session, without exposing private links. */
export default function DashboardLoadingLayout() {
    const { isRTL } = useLanguage();
    return (
        <div dir={isRTL ? 'rtl' : 'ltr'} className="dashboard-shell dashboard-loading-shell flex h-dvh overflow-hidden">
            <aside aria-hidden="true" className={`dashboard-sidebar dashboard-loading-sidebar fixed inset-y-0 hidden lg:flex w-64 flex-col ${isRTL ? 'right-0' : 'left-0'}`}>
                <div className="dashboard-sidebar-brand"><BrandLogo inverse /></div>
                <div className="dashboard-loading-navigation">
                    {Array.from({ length: 10 }, (_, index) => (
                        <div className="dashboard-loading-nav-row" key={index}>
                            <span className="skeleton-block dashboard-loading-nav-icon" />
                            <span className="skeleton-block dashboard-loading-nav-label" />
                        </div>
                    ))}
                </div>
                <div className="dashboard-sidebar-footer"><span className="skeleton-block dashboard-loading-nav-label" /></div>
            </aside>
            <div className={`dashboard-content flex-1 flex flex-col min-w-0 overflow-hidden ${isRTL ? 'lg:mr-64' : 'lg:ml-64'}`}>
                <header className="dashboard-topbar flex items-center justify-between shrink-0">
                    <div className="dashboard-topbar-identity flex items-center gap-4">
                        <span className="dashboard-mobile-brand"><BrandLogo /></span>
                        <span aria-hidden="true" className="skeleton-block dashboard-loading-search" />
                    </div>
                    <div aria-hidden="true" className="dashboard-loading-utilities">
                        {[0, 1, 2, 3].map(index => <span key={index} className="skeleton-block dashboard-loading-nav-icon" />)}
                    </div>
                </header>
                <main id="main-content" className="flex-1 overflow-y-auto min-w-0">
                    <div className="workspace-pages w-full"><LoadingSkeleton /></div>
                </main>
            </div>
        </div>
    );
}
