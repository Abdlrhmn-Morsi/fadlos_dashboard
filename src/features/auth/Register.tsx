import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import authApi from './api/auth.api';
import toolsApi from '../../services/tools.api';
import { useCache } from '../../contexts/CacheContext';
import AuthLayout from './AuthLayout';
import { AuthField, AuthMessage, AuthSubmit } from './AuthUI';
import { authError } from './auth.utils';

export default function Register() {
    const { t } = useTranslation('auth');
    const navigate = useNavigate();
    const { clearAllCache } = useCache();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [formData, setFormData] = useState({
        name: '',
        username: '',
        email: '',
        password: '',
        phone: '',
        storeNameAr: '',
        storeName: '',
    });
    const update = (key: keyof typeof formData, value: string) =>
        setFormData((previous) => ({ ...previous, [key]: value }));
    const handleTranslate = async (value: string) => {
        if (!value || formData.storeName) return;
        try {
            const response = await toolsApi.transliterate(value, 'ar');
            const translated =
                typeof response === 'string'
                    ? response
                    : response.translatedText;
            if (translated)
                setFormData((previous) =>
                    previous.storeName || previous.storeNameAr !== value
                        ? previous
                        : { ...previous, storeName: translated },
                );
        } catch {
            /* Transliteration is optional; both names remain editable. */
        }
    };
    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault();
        setLoading(true);
        setError(null);
        try {
            const response = await authApi.registerStoreOwner(formData);
            clearAllCache();
            navigate(
                response.requiresVerification ? '/verify-email' : '/login',
                response.requiresVerification
                    ? { state: { token: response.verificationToken } }
                    : undefined,
            );
        } catch (error: unknown) {
            setError(authError(error, t('modern.registrationError')));
        } finally {
            setLoading(false);
        }
    };
    return (
        <AuthLayout
            wide
            title={t('modern.createYourStore')}
            description={t('modern.registerIntro')}
        >
            {error && <AuthMessage>{error}</AuthMessage>}
            <form className="auth-form" onSubmit={handleSubmit}>
                <fieldset className="auth-form-section">
                    <legend>
                        <span>01</span>
                        {t('modern.yourDetails')}
                    </legend>
                    <div className="auth-field-grid">
                        <div className="span-all">
                            <AuthField
                                id="name"
                                name="name"
                                label={t('fullName')}
                                placeholder={t('fullNamePlaceholder')}
                                autoComplete="name"
                                value={formData.name}
                                onChange={(event) =>
                                    update('name', event.target.value)
                                }
                                required
                            />
                        </div>
                        <AuthField
                            id="username"
                            name="username"
                            label={t('username')}
                            placeholder={t('usernamePlaceholder')}
                            autoComplete="username"
                            autoCapitalize="none"
                            dir="ltr"
                            value={formData.username}
                            onChange={(event) =>
                                update('username', event.target.value)
                            }
                            required
                        />
                        <AuthField
                            id="phone"
                            name="phone"
                            type="tel"
                            label={t('phone')}
                            placeholder={t('modern.phonePlaceholder')}
                            autoComplete="tel"
                            dir="ltr"
                            value={formData.phone}
                            onChange={(event) =>
                                update('phone', event.target.value)
                            }
                            required
                        />
                        <div className="span-all">
                            <AuthField
                                id="email"
                                name="email"
                                type="email"
                                label={t('emailAddress')}
                                placeholder={t('emailPlaceholder')}
                                autoComplete="email"
                                dir="ltr"
                                value={formData.email}
                                onChange={(event) =>
                                    update('email', event.target.value)
                                }
                                required
                            />
                        </div>
                        <div className="span-all">
                            <AuthField
                                id="password"
                                name="password"
                                type="password"
                                label={t('password')}
                                placeholder={t('passwordPlaceholder')}
                                autoComplete="new-password"
                                minLength={8}
                                hint={t('modern.passwordHint')}
                                value={formData.password}
                                onChange={(event) =>
                                    update('password', event.target.value)
                                }
                                required
                            />
                        </div>
                    </div>
                </fieldset>
                <fieldset className="auth-form-section">
                    <legend>
                        <span>02</span>
                        {t('modern.yourStore')}
                    </legend>
                    <div className="auth-field-grid">
                        <AuthField
                            id="store-name-ar"
                            name="storeNameAr"
                            label={t('storeNameAr')}
                            placeholder={t('storeNameArPlaceholder')}
                            dir="rtl"
                            value={formData.storeNameAr}
                            onChange={(event) =>
                                update('storeNameAr', event.target.value)
                            }
                            onBlur={(event) =>
                                handleTranslate(event.target.value)
                            }
                            required
                        />
                        <AuthField
                            id="store-name"
                            name="storeName"
                            label={t('storeNameEn')}
                            placeholder={t('storeNameEnPlaceholder')}
                            dir="ltr"
                            value={formData.storeName}
                            onChange={(event) =>
                                update('storeName', event.target.value)
                            }
                            required
                        />
                    </div>
                    <div className="auth-store-note">
                        <Info size={16} />
                        <p>{t('configLaterDesc')}</p>
                    </div>
                </fieldset>
                <AuthSubmit loading={loading}>
                    {t('modern.createYourStore')}
                </AuthSubmit>
            </form>
            <p className="auth-switch">
                {t('alreadyHaveAccount')} <Link to="/login">{t('signIn')}</Link>
            </p>
        </AuthLayout>
    );
}
