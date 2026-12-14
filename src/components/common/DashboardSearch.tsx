import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type RefObject,
} from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function DashboardSearch({
    navigation,
}: {
    navigation: RefObject<HTMLElement>;
}) {
    const { t } = useTranslation('dashboard');
    const dialog = useRef<HTMLDialogElement>(null);
    const [query, setQuery] = useState('');
    const [pages, setPages] = useState<{ label: string; href: string }[]>([]);
    const openSearch = useCallback(() => {
        setPages(
            Array.from(
                navigation.current?.querySelectorAll<HTMLAnchorElement>(
                    'a[href]',
                ) || [],
            ).map((link) => ({
                label: link.textContent?.trim() || '',
                href: link.getAttribute('href') || '/',
            })),
        );
        setQuery('');
        dialog.current?.showModal();
    }, [navigation]);
    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (
                (event.metaKey || event.ctrlKey) &&
                event.key.toLowerCase() === 'k'
            ) {
                event.preventDefault();
                openSearch();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [openSearch]);
    const results = pages.filter((page) =>
        page.label
            .toLocaleLowerCase()
            .includes(query.trim().toLocaleLowerCase()),
    );
    return (
        <>
            <button
                type="button"
                onClick={openSearch}
                className="dashboard-search-trigger"
                aria-haspopup="dialog"
                aria-label={t('workspace.search')}
            >
                <Search size={17} />
                <span>{t('workspace.search')}</span>
                <kbd>⌘ K</kbd>
            </button>
            <dialog
                ref={dialog}
                className="dashboard-search-dialog"
                aria-label={t('workspace.search')}
                onClick={(event) => {
                    if (event.target === dialog.current) dialog.current.close();
                }}
            >
                <div className="dashboard-search-input">
                    <Search size={19} />
                    <input
                        type="search"
                        autoFocus
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        onKeyDown={(event) => {
                            if (event.key === 'Escape') {
                                event.preventDefault();
                                dialog.current?.close();
                            }
                        }}
                        placeholder={t('workspace.search')}
                        aria-label={t('workspace.search')}
                    />
                    <button
                        type="button"
                        aria-label={t('workspace.closeSearch')}
                        onClick={() => dialog.current?.close()}
                    >
                        <X size={19} />
                    </button>
                </div>
                <p className="dashboard-search-caption">
                    {t('workspace.pages')}
                </p>
                <div className="dashboard-search-results">
                    {results.length ? (
                        results.map((page) => (
                            <Link
                                key={page.href}
                                to={page.href}
                                onClick={() => dialog.current?.close()}
                            >
                                <span>{page.label}</span>
                                <ArrowUpRight
                                    size={16}
                                    className="rtl:-scale-x-100"
                                />
                            </Link>
                        ))
                    ) : (
                        <p className="dashboard-description">
                            {t('workspace.noPages')}
                        </p>
                    )}
                </div>
            </dialog>
        </>
    );
}
