import GoogleIdentityButton from './GoogleIdentityButton';
import { useBusinessGoogle } from './useBusinessGoogle';
import { useState, type FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import authApi from './api/auth.api';
import { useAuth } from '../../contexts/AuthContext';
import AuthLayout from './AuthLayout';
import { AuthField, AuthMessage, AuthSubmit } from './AuthUI';
import { authError } from './auth.utils';
import {
    getPortal,
    portalAllowsRegistration,
    portalAllowsRole,
} from '../../portal';

export default function Login() {
    const { t } = useTranslation('auth');
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [formData, setFormData] = useState({ identifier: '', password: '' });
    const { login } = useAuth();
    const portal = getPortal();
    const google = useBusinessGoogle();
    const isAdmin = portal === 'admin';
    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault();
        if (loading || google.loading) return;
        setLoading(true);
        setError(null);
        try {
            const response = await authApi.login(formData);
            if (!portalAllowsRole(portal, response.user?.role)) {
                setError(t('invalidCredentials'));
            } else if (response.requiresVerification) {
                navigate('/verify-email', {
                    state: { token: response.verificationToken },
                });
            } else if (response.user) {
                await login(response.user);
                navigate('/', { replace: true });
            } else setError(t('modern.signInError'));
        } catch (error: unknown) {
            setError(authError(error, t('invalidCredentials')));
        } finally {
            setLoading(false);
        }
    };
    return (
        <AuthLayout
            signIn
            title={t(isAdmin ? 'admin.signInTitle' : 'modern.welcomeBack')}
            description={t(
                isAdmin ? 'admin.signInIntro' : 'modern.signInIntro',
            )}
        >
            {portal === 'unconfigured' && (
                <AuthMessage>{t('portalNotConfigured')}</AuthMessage>
            )}
            {error && <AuthMessage>{error}</AuthMessage>}
            {google.error && <AuthMessage>{google.error}</AuthMessage>}
            <form className="auth-form" onSubmit={handleSubmit}>
                <AuthField
                    id="identifier"
                    name="identifier"
                    label={t('identifier')}
                    placeholder={t('modern.identifierPlaceholder')}
                    autoComplete="username"
                    autoCapitalize="none"
                    value={formData.identifier}
                    onChange={(event) =>
                        setFormData({
                            ...formData,
                            identifier: event.target.value,
                        })
                    }
                    required
                />
                <AuthField
                    id="password"
                    name="password"
                    type="password"
                    label={t('password')}
                    placeholder={t('passwordPlaceholder')}
                    autoComplete="current-password"
                    value={formData.password}
                    onChange={(event) =>
                        setFormData({
                            ...formData,
                            password: event.target.value,
                        })
                    }
                    required
                    action={
                        <Link to="/forgot-password" className="auth-text-link">
                            {t('forgotPassword')}
                        </Link>
                    }
                />
                <AuthSubmit loading={loading || google.loading}>
                    {t('signIn')}
                </AuthSubmit>
            </form>
            {portal === 'business' && (
                <div className="auth-social-sign-in">
                    <div className="auth-divider">{t('or')}</div>
                    <GoogleIdentityButton
                        onCredential={google.signIn}
                        disabled={loading || google.loading}
                        fullWidth
                    />
                </div>
            )}
            {portalAllowsRegistration(portal) && (
                <p className="auth-switch">
                    {t('noAccount')}{' '}
                    <Link to="/register">{t('modern.createYourStore')}</Link>
                </p>
            )}
        </AuthLayout>
    );
}
