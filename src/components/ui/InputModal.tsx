import { useEffect, useId, useState, type FormEvent } from 'react';
import { LoaderCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import WorkspaceDialog from './WorkspaceDialog';
interface InputModalProps {
    isOpen: boolean;
    title: string;
    message?: string;
    placeholder?: string;
    onSubmit: (value: string) => void;
    onCancel: () => void;
    isLoading?: boolean;
    submitLabel?: string;
}
export default function InputModal({
    isOpen,
    title,
    message,
    placeholder,
    onSubmit,
    onCancel,
    isLoading = false,
    submitLabel,
}: InputModalProps) {
    const { t } = useTranslation('common');
    const id = useId();
    const [value, setValue] = useState('');
    useEffect(() => {
        if (isOpen) setValue('');
    }, [isOpen]);
    const handleSubmit = (event: FormEvent) => {
        event.preventDefault();
        if (value.trim()) onSubmit(value);
    };
    return (
        <WorkspaceDialog
            isOpen={isOpen}
            onClose={onCancel}
            title={title}
            busy={isLoading}
            width="480px"
        >
            <form onSubmit={handleSubmit} className="workspace-form">
                {message && (
                    <p className="workspace-dialog-message">{message}</p>
                )}
                <label htmlFor={id} className="workspace-label">
                    {title}
                </label>
                <textarea
                    id={id}
                    className="workspace-textarea"
                    value={value}
                    onChange={(event) => setValue(event.target.value)}
                    placeholder={placeholder || t('workspace.enterDetails')}
                    disabled={isLoading}
                    rows={4}
                    required
                />
                <div className="workspace-form-actions">
                    <button
                        type="button"
                        className="workspace-button workspace-button-secondary"
                        onClick={onCancel}
                        disabled={isLoading}
                    >
                        {t('cancel')}
                    </button>
                    <button
                        type="submit"
                        className="workspace-button workspace-button-primary"
                        disabled={isLoading || !value.trim()}
                    >
                        {isLoading && (
                            <LoaderCircle size={16} className="animate-spin" />
                        )}
                        {submitLabel || t('submit')}
                    </button>
                </div>
            </form>
        </WorkspaceDialog>
    );
}
