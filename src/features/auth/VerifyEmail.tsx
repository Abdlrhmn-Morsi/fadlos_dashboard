import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import authApi from './api/auth.api';
import { useAuth } from '../../contexts/AuthContext';
import { useNotification } from '../notification/context/NotificationContext';
import AuthLayout from './AuthLayout';
import { AuthMessage, AuthSubmit } from './AuthUI';
import { authError } from './auth.utils';
import VerificationCodeInput from './VerificationCodeInput';

export default function VerifyEmail() {
    const { t } = useTranslation('auth');
    const navigate = useNavigate();
    const location = useLocation();
    const token: string | undefined = location.state?.token;
    const { login } = useAuth();
    const { loginOneSignal } = useNotification();
    const [code, setCode] = useState('');
    const [loading, setLoading] = useState(false);
    const [resending, setResending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [message, setMessage] = useState<string | null>(null);
    const [countdown, setCountdown] = useState(60);
    const isCoolingDown = countdown > 0;
    useEffect(() => {
        if (!token) navigate('/login', { replace: true });
    }, [token, navigate]);
    useEffect(() => {
        if (!isCoolingDown) return;
        const timer = setInterval(
            () => setCountdown((previous) => Math.max(previous - 1, 0)),
            1000,
        );
        return () => clearInterval(timer);
    }, [isCoolingDown]);
    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault();
        if (!token || code.length !== 6) return;
        setLoading(true);
        setError(null);
        setMessage(null);
        try {
            const response = await authApi.verifyEmail(token, code);
            if (response.user) {
                await login(response.user);
                void loginOneSignal(response.user.id);
                navigate('/', { replace: true });
            } else setError(t('verificationFailed'));
        } catch (error: unknown) {
            setError(authError(error, t('verificationFailed')));
        } finally {
            setLoading(false);
        }
    };
    const handleResend = async () => {
        if (isCoolingDown || !token || resending) return;
        setResending(true);
        setError(null);
        setMessage(null);
        try {
            await authApi.resendVerificationCode(token);
            setMessage(t('resendSuccess'));
            setCountdown(60);
        } catch (error: unknown) {
            setError(authError(error, t('resendFailed')));
        } finally {
            setResending(false);
        }
    };
    return (
        <AuthLayout
            title={t('verifyEmailTitle')}
            description={t('verifyEmailSubtitle')}
        >
            {error && (
                <div id="verification-code-error">
                    <AuthMessage>{error}</AuthMessage>
                </div>
            )}
            {message && <AuthMessage success>{message}</AuthMessage>}
            <form className="auth-form" onSubmit={handleSubmit}>
                <VerificationCodeInput
                    onChange={setCode}
                    disabled={loading || resending}
                    errorId={error ? 'verification-code-error' : undefined}
                />
                <AuthSubmit
                    loading={loading}
                    disabled={code.length !== 6 || resending}
                >
                    {t('verifyAccount')}
                </AuthSubmit>
            </form>
            <div className="auth-resend">
                <p>{t('didNotReceiveCode')}</p>
                <button
                    type="button"
                    onClick={handleResend}
                    disabled={isCoolingDown || resending || loading}
                >
                    <RefreshCw
                        size={14}
                        className={resending ? 'auth-spinner' : ''}
                    />
                    {resending
                        ? t('resending')
                        : isCoolingDown
                          ? t('resendIn', { seconds: countdown })
                          : t('resendCode')}
                </button>
            </div>
            <p className="auth-switch">
                <Link to="/login">{t('backToLogin')}</Link>
            </p>
        </AuthLayout>
    );
}
