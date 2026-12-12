import authApi from '../auth/api/auth.api';
import GoogleIdentityButton from '../auth/GoogleIdentityButton';
import WorkspaceIconButton from '../../components/ui/WorkspaceIconButton';
import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import {
    User,
    Mail,
    Lock,
    Save,
    Loader2,
    Eye,
    EyeOff,
    CheckCircle,
    Camera,
    Phone,
} from 'lucide-react';
import ResetPasswordModal from './components/ResetPasswordModal';
import { updateProfile, updatePassword } from '../users/api/users.api';
import { toast } from '../../utils/toast';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAuth } from '../../contexts/AuthContext';
import clsx from 'clsx';
import GooglePasswordConfirmation from './components/GooglePasswordConfirmation';
import { passwordUpdatePayload } from './password-settings';

const ProfileSettings = () => {
    const { t } = useTranslation(['dashboard', 'common']);
    const { isRTL } = useLanguage();
    const [searchParams, setSearchParams] = useSearchParams();
    const activeTab = searchParams.get('tab') || 'profile';

    const [savingProfile, setSavingProfile] = useState(false);
    const [savingPassword, setSavingPassword] = useState(false);
    const [showPasswords, setShowPasswords] = useState({
        old: false,
        new: false,
        confirm: false,
    });

    const fileInputRef = useRef<HTMLInputElement>(null);
    const { user, refreshProfile } = useAuth();
    const addingPassword =
        user?.role === 'store_owner' &&
        user.hasPassword === false &&
        user.googleConnected === true;
    const passwordReady = user?.hasPassword === true || addingPassword;
    const [googleIdToken, setGoogleIdToken] = useState<string>();
    const [passwordError, setPasswordError] = useState('');
    const [savedAction, setSavedAction] = useState<'password' | 'google'>();
    const signInAgain = useRef<HTMLAnchorElement>(null);
    useEffect(() => {
        if (savedAction) signInAgain.current?.focus();
    }, [savedAction]);
    useEffect(() => {
        setGoogleIdToken(undefined);
    }, [user?.id]);
    const passwordBusy = useRef(false);
    useEffect(() => {
        if (!googleIdToken) return;
        const timeout = window.setTimeout(
            () => setGoogleIdToken(undefined),
            240_000,
        );
        return () => window.clearTimeout(timeout);
    }, [googleIdToken]);
    const [isResetModalOpen, setIsResetModalOpen] = useState(false);
    const [imagePreview, setImagePreview] = useState<string | null>(
        user?.profileImage || null,
    );
    const [selectedFile, setSelectedFile] = useState<File | null>(null);

    const [profileData, setProfileData] = useState({
        name: user?.name || '',
        username: user?.username || '',
        phone: user?.phone || '',
        email: user?.email || '', // Read only
    });

    useEffect(() => {
        if (user) {
            setProfileData({
                name: user.name || '',
                username: user.username || '',
                phone: user.phone || '',
                email: user.email || '',
            });
            setImagePreview(user.profileImage || null);
        }
    }, [user]);

    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
    });

    const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setProfileData((prev) => ({ ...prev, [name]: value }));
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setSelectedFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setPasswordData((prev) => ({ ...prev, [name]: value }));
    };

    const handleProfileSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSavingProfile(true);
        try {
            const formData = new FormData();
            formData.append('name', profileData.name);
            formData.append('username', profileData.username);
            formData.append('phone', profileData.phone);

            if (selectedFile) {
                formData.append('profileImage', selectedFile);
            }

            await updateProfile(formData);
            await refreshProfile(); // Refresh global auth state

            toast.success(t('common:success'));
        } catch (error: any) {
            console.error('Failed to update profile:', error);
            const message = error.response?.data?.message;
            toast.error(
                Array.isArray(message)
                    ? message[0]
                    : message || t('common:errorUpdatingData'),
            );
        } finally {
            setSavingProfile(false);
        }
    };

    const handlePasswordSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (passwordBusy.current || savedAction || !passwordReady) return;
        setPasswordError('');
        if (passwordData.newPassword !== passwordData.confirmPassword) {
            toast.error(t('common:passwordsDontMatch'));
            return;
        }
        if (addingPassword && !googleIdToken) {
            setPasswordError(t('common:confirmGoogleForPassword'));
            return;
        }
        passwordBusy.current = true;
        setSavingPassword(true);
        try {
            await updatePassword(
                passwordUpdatePayload(
                    !addingPassword,
                    passwordData.currentPassword,
                    passwordData.newPassword,
                    googleIdToken,
                ),
            );
            setGoogleIdToken(undefined);
            setSavedAction('password');
            setPasswordData({
                currentPassword: '',
                newPassword: '',
                confirmPassword: '',
            });
        } catch (error: any) {
            setGoogleIdToken(undefined);
            const message = error.response?.data?.message;
            setPasswordError(
                typeof message === 'string'
                    ? message
                    : t('common:errorUpdatingData'),
            );
        } finally {
            passwordBusy.current = false;
            setSavingPassword(false);
        }
    };

    const connectGoogle = async (idToken: string) => {
        if (passwordBusy.current) return;
        passwordBusy.current = true;
        setSavingPassword(true);
        setPasswordError('');
        try {
            await authApi.linkGoogle(idToken);
            setSavedAction('google');
        } catch (error: unknown) {
            setPasswordError(t('common:googleLinkFailed'));
        } finally {
            passwordBusy.current = false;
            setSavingPassword(false);
        }
    };

    const togglePasswordVisibility = (key: keyof typeof showPasswords) => {
        setShowPasswords((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    return (
        <div
            className="workspace-page p-6 space-y-8 animate-in animate-fade"
            dir={isRTL ? 'rtl' : 'ltr'}
        >
            <div className="max-w-4xl mx-auto flex items-center gap-4 mb-12">
                <div className="p-4 bg-primary-light dark:bg-primary/20 rounded-lg shadow-inner">
                    <User size={32} className="text-primary" />
                </div>
                <div>
                    <h1 className="workspace-page-title text-4xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
                        {activeTab === 'profile'
                            ? t('common:accountSettings')
                            : t(
                                  addingPassword
                                      ? 'common:addPassword'
                                      : 'common:updatePassword',
                              )}
                    </h1>
                    <p className="text-slate-500 font-medium">
                        {activeTab === 'profile'
                            ? t('common:manageProfileDesc')
                            : t('common:managePasswordDesc')}
                    </p>
                </div>
            </div>

            {/* Personal Information Section */}
            {activeTab === 'profile' && (
                <section className="workspace-panel max-w-4xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-none overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3">
                        <User size={20} className="text-primary" />
                        <h2 className="workspace-card-title font-semibold text-slate-900 dark:text-slate-100   text-sm">
                            {t('common:personalInformation')}
                        </h2>
                    </div>

                    <form
                        onSubmit={handleProfileSubmit}
                        className="workspace-form p-8 space-y-8"
                    >
                        {/* Profile Image Upload */}
                        <div className="flex flex-col items-center gap-4 mb-8">
                            <div className="relative group">
                                <div className="w-32 h-32 rounded-full overflow-hidden bg-slate-100 dark:bg-slate-800 border-4 border-white dark:border-slate-900 shadow-none relative">
                                    {imagePreview ? (
                                        <img
                                            src={imagePreview}
                                            alt="Profile"
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-slate-500">
                                            <User size={64} />
                                        </div>
                                    )}
                                </div>
                                <WorkspaceIconButton
                                    type="button"
                                    onClick={() =>
                                        fileInputRef.current?.click()
                                    }
                                    className="workspace-icon-button absolute bottom-0 end-0 p-3 bg-primary text-white rounded-full shadow-none hover:bg-primary-dark transition-all transform  active:scale-95 z-10"
                                    action="upload"
                                >
                                    <Camera size={20} />
                                </WorkspaceIconButton>
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    onChange={handleImageChange}
                                    className="workspace-file hidden"
                                    accept="image/*"
                                />
                            </div>
                            <p className="text-xs font-semibold text-slate-500  ">
                                {t('common:changeProfilePicture')}
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <label
                                    className="workspace-label text-xs font-semibold text-slate-600 dark:text-slate-300   flex items-center gap-2"
                                    htmlFor="field-profilesettings-1"
                                >
                                    <User size={14} /> {t('common:fullName')}
                                </label>
                                <input
                                    type="text"
                                    name="name"
                                    value={profileData.name}
                                    onChange={handleProfileChange}
                                    required
                                    className="workspace-input w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-4 focus:ring-primary/10 focus:border-primary outline-none transition-all font-semibold text-slate-900 dark:text-slate-100"
                                    id="field-profilesettings-1"
                                    aria-label={String(t('common:fullName'))}
                                />
                            </div>

                            <div className="space-y-2">
                                <label
                                    className="workspace-label text-xs font-semibold text-slate-600 dark:text-slate-300   flex items-center gap-2"
                                    htmlFor="field-profilesettings-2"
                                >
                                    <User size={14} /> {t('common:username')}
                                </label>
                                <input
                                    type="text"
                                    name="username"
                                    value={profileData.username}
                                    onChange={handleProfileChange}
                                    required
                                    className="workspace-input w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-4 focus:ring-primary/10 focus:border-primary outline-none transition-all font-semibold text-slate-900 dark:text-slate-100"
                                    id="field-profilesettings-2"
                                    aria-label={String(t('common:username'))}
                                />
                            </div>

                            <div className="space-y-2">
                                <label
                                    className="workspace-label text-xs font-semibold text-slate-600 dark:text-slate-300   flex items-center gap-2"
                                    htmlFor="field-profilesettings-3"
                                >
                                    <Mail size={14} /> {t('common:email')}
                                </label>
                                <input
                                    type="email"
                                    value={profileData.email}
                                    readOnly
                                    className="workspace-input w-full px-5 py-4 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-500 cursor-not-allowed font-semibold"
                                    id="field-profilesettings-3"
                                    aria-label={String(t('common:email'))}
                                />
                            </div>

                            <div className="space-y-2">
                                <label
                                    className="workspace-label text-xs font-semibold text-slate-600 dark:text-slate-300   flex items-center gap-2"
                                    htmlFor="field-profilesettings-4"
                                >
                                    <Phone size={14} /> {t('common:phone')}
                                </label>
                                <input
                                    type="text"
                                    name="phone"
                                    value={profileData.phone}
                                    onChange={handleProfileChange}
                                    className="workspace-input w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-4 focus:ring-primary/10 focus:border-primary outline-none transition-all font-semibold text-slate-900 dark:text-slate-100"
                                    id="field-profilesettings-4"
                                    aria-label={String(t('common:phone'))}
                                />
                            </div>
                        </div>

                        <div className="flex justify-end pt-4">
                            <button
                                type="submit"
                                disabled={savingProfile}
                                className="workspace-button flex items-center gap-3 px-8 py-4 bg-primary text-white font-semibold   text-xs rounded-lg shadow-none shadow-none  transition-all disabled:opacity-50"
                                aria-label={String(t('common:save'))}
                            >
                                {savingProfile ? (
                                    <Loader2
                                        size={16}
                                        className="animate-spin"
                                    />
                                ) : (
                                    <Save size={16} />
                                )}
                                {t('common:save')}
                            </button>
                        </div>
                    </form>
                </section>
            )}

            {/* Security Section */}
            {activeTab === 'security' && (
                <section className="workspace-panel max-w-4xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-none overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500 delay-100">
                    <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3">
                        <Lock size={20} className="text-primary" />
                        <h2 className="workspace-card-title font-semibold text-slate-900 dark:text-slate-100   text-sm">
                            {t(
                                addingPassword
                                    ? 'common:addPassword'
                                    : 'common:updatePassword',
                            )}
                        </h2>
                    </div>

                    <form
                        onSubmit={handlePasswordSubmit}
                        className="workspace-form p-8 space-y-6"
                    >
                        {passwordError && <p role="alert">{passwordError}</p>}
                        {savedAction ? (
                            <div role="status" className="space-y-4">
                                <p>
                                    {t(
                                        savedAction === 'google'
                                            ? 'common:googleLinkedSignInAgain'
                                            : 'common:passwordSavedSignInAgain',
                                    )}
                                </p>
                                <a
                                    className="workspace-button inline-flex px-5 py-3"
                                    ref={signInAgain}
                                    href="/login"
                                >
                                    {t('common:signInAgain')}
                                </a>
                            </div>
                        ) : (
                            <>
                                {user?.role === 'store_owner' &&
                                    user.hasPassword === true &&
                                    user.googleConnected === false && (
                                        <div className="space-y-3">
                                            <p>
                                                {t(
                                                    'common:connectGoogleDescription',
                                                )}
                                            </p>
                                            <GoogleIdentityButton
                                                onCredential={connectGoogle}
                                                disabled={savingPassword}
                                            />
                                        </div>
                                    )}
                                {addingPassword && (
                                    <>
                                        <p>
                                            {t(
                                                'common:optionalPasswordDescription',
                                            )}
                                        </p>
                                        <GooglePasswordConfirmation
                                            onConfirm={setGoogleIdToken}
                                            disabled={savingPassword}
                                        />
                                        {googleIdToken && (
                                            <p role="status">
                                                {t('common:googleConfirmed')}
                                            </p>
                                        )}
                                    </>
                                )}
                                {!passwordReady && (
                                    <p role="status">
                                        {t('common:passwordStatusUnavailable')}
                                    </p>
                                )}
                                {!addingPassword && (
                                    <div className="space-y-2">
                                        <label
                                            className="workspace-label text-xs font-semibold text-slate-600 dark:text-slate-300   flex items-center gap-2"
                                            htmlFor="field-profilesettings-5"
                                        >
                                            <Lock size={14} />{' '}
                                            {t('common:oldPassword')}
                                        </label>
                                        <div className="relative">
                                            <input
                                                type={
                                                    showPasswords.old
                                                        ? 'text'
                                                        : 'password'
                                                }
                                                name="currentPassword"
                                                autoComplete="current-password"
                                                required
                                                disabled={savingPassword}
                                                value={
                                                    passwordData.currentPassword
                                                }
                                                onChange={handlePasswordChange}
                                                className="workspace-input w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-4 focus:ring-primary/10 focus:border-primary outline-none transition-all font-semibold text-slate-900 dark:text-slate-100 pe-12"
                                                id="field-profilesettings-5"
                                                aria-label={String(
                                                    t('common:oldPassword'),
                                                )}
                                            />
                                            <WorkspaceIconButton
                                                type="button"
                                                onClick={() =>
                                                    togglePasswordVisibility(
                                                        'old',
                                                    )
                                                }
                                                className="workspace-button absolute top-1/2 -translate-y-1/2 text-slate-500 hover:text-primary transition-colors end-4"
                                                action="togglePassword"
                                            >
                                                {showPasswords.old ? (
                                                    <EyeOff size={18} />
                                                ) : (
                                                    <Eye size={18} />
                                                )}
                                            </WorkspaceIconButton>
                                        </div>
                                        <div
                                            className={clsx(
                                                'flex pt-1',
                                                isRTL
                                                    ? 'justify-start'
                                                    : 'justify-end',
                                            )}
                                        >
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setIsResetModalOpen(true)
                                                }
                                                className="workspace-button text-xs font-semibold text-primary hover:text-primary-dark transition-colors underline decoration-2 decoration-primary/20 underline-offset-4"
                                                aria-label={String(
                                                    t(
                                                        'common:forgotPasswordBtn',
                                                    ),
                                                )}
                                            >
                                                {t('common:forgotPasswordBtn')}
                                            </button>
                                        </div>
                                    </div>
                                )}

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label
                                            className="workspace-label text-xs font-semibold text-slate-600 dark:text-slate-300   flex items-center gap-2"
                                            htmlFor="field-profilesettings-6"
                                        >
                                            <Lock size={14} />{' '}
                                            {t('common:newPassword')}
                                        </label>
                                        <div className="relative">
                                            <input
                                                type={
                                                    showPasswords.new
                                                        ? 'text'
                                                        : 'password'
                                                }
                                                name="newPassword"
                                                autoComplete="new-password"
                                                minLength={8}
                                                disabled={savingPassword}
                                                value={passwordData.newPassword}
                                                onChange={handlePasswordChange}
                                                required
                                                className="workspace-input w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-4 focus:ring-primary/10 focus:border-primary outline-none transition-all font-semibold text-slate-900 dark:text-slate-100 pe-12"
                                                id="field-profilesettings-6"
                                                aria-label={String(
                                                    t('common:newPassword'),
                                                )}
                                            />
                                            <WorkspaceIconButton
                                                type="button"
                                                onClick={() =>
                                                    togglePasswordVisibility(
                                                        'new',
                                                    )
                                                }
                                                className="workspace-button absolute top-1/2 -translate-y-1/2 text-slate-500 hover:text-primary transition-colors end-4"
                                                action="togglePassword"
                                            >
                                                {showPasswords.new ? (
                                                    <EyeOff size={18} />
                                                ) : (
                                                    <Eye size={18} />
                                                )}
                                            </WorkspaceIconButton>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label
                                            className="workspace-label text-xs font-semibold text-slate-600 dark:text-slate-300   flex items-center gap-2"
                                            htmlFor="field-profilesettings-7"
                                        >
                                            <Lock size={14} />{' '}
                                            {t('common:confirmPassword')}
                                        </label>
                                        <div className="relative">
                                            <input
                                                type={
                                                    showPasswords.confirm
                                                        ? 'text'
                                                        : 'password'
                                                }
                                                name="confirmPassword"
                                                autoComplete="new-password"
                                                minLength={8}
                                                disabled={savingPassword}
                                                value={
                                                    passwordData.confirmPassword
                                                }
                                                onChange={handlePasswordChange}
                                                required
                                                className="workspace-input w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-4 focus:ring-primary/10 focus:border-primary outline-none transition-all font-semibold text-slate-900 dark:text-slate-100 pe-12"
                                                id="field-profilesettings-7"
                                                aria-label={String(
                                                    t('common:confirmPassword'),
                                                )}
                                            />
                                            <WorkspaceIconButton
                                                type="button"
                                                onClick={() =>
                                                    togglePasswordVisibility(
                                                        'confirm',
                                                    )
                                                }
                                                className="workspace-button absolute top-1/2 -translate-y-1/2 text-slate-500 hover:text-primary transition-colors end-4"
                                                action="togglePassword"
                                            >
                                                {showPasswords.confirm ? (
                                                    <EyeOff size={18} />
                                                ) : (
                                                    <Eye size={18} />
                                                )}
                                            </WorkspaceIconButton>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex justify-end pt-4">
                                    <button
                                        type="submit"
                                        disabled={
                                            savingPassword ||
                                            !passwordReady ||
                                            (addingPassword && !googleIdToken)
                                        }
                                        aria-busy={savingPassword}
                                        className="workspace-button flex items-center gap-3 px-8 py-4 bg-slate-900 dark:bg-primary text-white font-semibold   text-xs rounded-lg shadow-none  transition-all disabled:opacity-50"
                                        aria-label={String(
                                            t(
                                                addingPassword
                                                    ? 'common:addPassword'
                                                    : 'common:updatePassword',
                                            ),
                                        )}
                                    >
                                        {savingPassword ? (
                                            <Loader2
                                                size={16}
                                                className="animate-spin"
                                            />
                                        ) : (
                                            <Save size={16} />
                                        )}
                                        {t(
                                            addingPassword
                                                ? 'common:addPassword'
                                                : 'common:updatePassword',
                                        )}
                                    </button>
                                </div>
                            </>
                        )}
                    </form>
                </section>
            )}

            <ResetPasswordModal
                isOpen={isResetModalOpen}
                onClose={() => setIsResetModalOpen(false)}
                userEmail={user?.email || ''}
                userRole={user?.role}
            />
        </div>
    );
};

export default ProfileSettings;
