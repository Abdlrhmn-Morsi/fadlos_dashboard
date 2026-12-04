import {
    useId,
    useState,
    type InputHTMLAttributes,
    type ReactNode,
} from 'react';
import {
    AlertCircle,
    Check,
    Eye,
    EyeOff,
    ArrowRight,
    LoaderCircle,
    type LucideIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface AuthFieldProps extends InputHTMLAttributes<HTMLInputElement> {
    label: string;
    hint?: string;
    icon?: LucideIcon;
    action?: ReactNode;
}
export function AuthField({
    label,
    hint,
    icon: Icon,
    action,
    type,
    id,
    className = '',
    ...props
}: AuthFieldProps) {
    const generatedId = useId();
    const inputId = id || generatedId;
    const { t } = useTranslation('auth');
    const [visible, setVisible] = useState(false);
    const isPassword = type === 'password';
    return (
        <div className="auth-field">
            <div className="auth-label-row">
                <label htmlFor={inputId}>{label}</label>
                {action}
            </div>
            <div
                className={`auth-input-wrap ${Icon ? 'has-icon' : ''} ${isPassword ? 'has-toggle' : ''}`}
            >
                {Icon && (
                    <Icon
                        className="auth-field-icon"
                        size={18}
                        aria-hidden="true"
                    />
                )}
                <input
                    {...props}
                    id={inputId}
                    type={isPassword && visible ? 'text' : type || 'text'}
                    className={`auth-input ${className}`}
                    aria-describedby={
                        hint ? `${inputId}-hint` : props['aria-describedby']
                    }
                />
                {isPassword && (
                    <button
                        type="button"
                        className="auth-password-toggle"
                        aria-label={t(
                            visible
                                ? 'modern.hidePassword'
                                : 'modern.showPassword',
                        )}
                        aria-pressed={visible}
                        onClick={() => setVisible((value) => !value)}
                    >
                        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                )}
            </div>
            {hint && (
                <p className="auth-hint" id={`${inputId}-hint`}>
                    {hint}
                </p>
            )}
        </div>
    );
}
export function AuthMessage({
    children,
    success = false,
}: {
    children: ReactNode;
    success?: boolean;
}) {
    return (
        <div
            className={`auth-message ${success ? 'is-success' : ''}`}
            role={success ? 'status' : 'alert'}
        >
            {success ? <Check size={18} /> : <AlertCircle size={18} />}
            <span>{children}</span>
        </div>
    );
}
export function AuthSubmit({
    children,
    loading = false,
    disabled = false,
}: {
    children: ReactNode;
    loading?: boolean;
    disabled?: boolean;
}) {
    const { t } = useTranslation('auth');
    return (
        <button
            type="submit"
            className="auth-submit"
            disabled={disabled || loading}
            aria-busy={loading}
        >
            <span>{loading ? t('modern.processing') : children}</span>
            {loading ? (
                <LoaderCircle className="auth-spinner" size={18} />
            ) : (
                <ArrowRight size={18} className="rtl:rotate-180" />
            )}
        </button>
    );
}
export function AuthSteps({
    labels,
    current,
}: {
    labels: string[];
    current: number;
}) {
    return (
        <ol className="auth-steps">
            {labels.map((label, index) => (
                <li
                    key={label}
                    className={index + 1 <= current ? 'is-current' : ''}
                    aria-current={index + 1 === current ? 'step' : undefined}
                >
                    <span>
                        {index + 1 < current ? <Check size={12} /> : index + 1}
                    </span>
                    <small>{label}</small>
                </li>
            ))}
        </ol>
    );
}
