import type { ReactNode } from 'react';
import { FileText, ExternalLink } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { isPdfDocument } from '../verification-document';

interface Props {
    url: string;
    fileName?: string;
    mimeType?: string;
    action?: ReactNode;
}

export default function VerificationDocumentPreview({
    url, fileName, mimeType, action,
}: Props) {
    const { t } = useTranslation('stores');
    const pdf = isPdfDocument(url, mimeType);
    return (
        <div className="min-w-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
            <div className="flex items-center gap-4 p-5">
                {pdf ? (
                    <>
                        <FileText size={32} aria-hidden="true" className="shrink-0 text-primary" />
                        <div className="min-w-0 space-y-1 text-slate-700 dark:text-slate-200">
                            <p className="break-all text-sm font-semibold">{fileName || t('pdfDocument')}</p>
                            <p className="text-xs">PDF</p>
                        </div>
                    </>
                ) : (
                    <img src={url} alt={t('crDocumentLabel')} className="max-h-72 w-full object-contain" />
                )}
            </div>
            <div className="flex flex-wrap gap-3 border-t border-slate-200 p-4 dark:border-slate-700">
                <a href={url} target="_blank" rel="noopener noreferrer" className="workspace-button workspace-button-secondary flex-1 gap-2">
                    <ExternalLink size={16} aria-hidden="true" />
                    {t('viewDocument')}
                    <span className="sr-only">{t('documentOpensNewTab')}</span>
                </a>
                {action}
            </div>
        </div>
    );
}
