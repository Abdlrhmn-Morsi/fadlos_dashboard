import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Menu, type LucideIcon } from 'lucide-react';

export interface MobileNavItem {
    to: string;
    label: string;
    icon: LucideIcon;
}

interface Props {
    items: MobileNavItem[];
    onOpenMenu: () => void;
    menuOpen: boolean;
}

export default function MobileBottomNav({
    items,
    onOpenMenu,
    menuOpen,
}: Props) {
    const { pathname } = useLocation();
    const { t } = useTranslation('dashboard');
    const isActive = (to: string) =>
        pathname === to ||
        (to !== '/' &&
            pathname.startsWith(`${to}/`) &&
            !pathname.startsWith(`${to}/verification`) &&
            !pathname.startsWith('/orders/settlement'));
    const moreActive = !items.some(({ to }) => isActive(to));

    return (
        <nav
            className="dashboard-bottom-nav"
            aria-label={t('workspace.mobileNavigation')}
        >
            {items.map(({ to, label, icon: Icon }) => (
                <Link
                    key={to}
                    to={to}
                    aria-current={isActive(to) ? 'page' : undefined}
                    className="dashboard-bottom-nav-item"
                >
                    <Icon size={21} aria-hidden="true" />
                    <span>{label}</span>
                </Link>
            ))}
            <button
                type="button"
                className="dashboard-bottom-nav-item"
                data-active={moreActive || undefined}
                aria-haspopup="dialog"
                aria-controls="dashboard-sidebar"
                aria-expanded={menuOpen}
                onClick={onOpenMenu}
            >
                <Menu size={21} aria-hidden="true" />
                <span>{t('workspace.more')}</span>
            </button>
        </nav>
    );
}
