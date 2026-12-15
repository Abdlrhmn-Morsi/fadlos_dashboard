import React from 'react';
import { useTranslation } from 'react-i18next';
import {
    Settings as SettingsIcon,
    Store,
    User,
    ChevronRight,
    ShieldCheck,
    Briefcase,
    Smartphone,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { UserRole } from '../../types/user-role';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAuth } from '../../contexts/AuthContext';
import { AdminPermissions } from '../../types/admin-permissions';
import clsx from 'clsx';

const Settings = () => {
    const { t } = useTranslation(['common', 'stores', 'delivery']);
    const { isRTL } = useLanguage();
    const navigate = useNavigate();
    const { user, hasAdminPermission } = useAuth();
    const isSeller =
        user?.role === UserRole.STORE_OWNER || user?.role === UserRole.EMPLOYEE;

    const navItems = [
        {
            id: 'driver-work', title: t('delivery:workflow.settingsTitle'), description: t('delivery:workflow.settingsIntro'), icon: Briefcase, path: '/driver-work-settings', color: 'text-primary', bgColor: 'bg-primary/5', visible: !isSeller && hasAdminPermission(AdminPermissions.DRIVER_WORK_POLICY_MANAGE),
        },
        {
            id: 'store',
            title: t('stores:title', { defaultValue: 'Store Data' }),
            description: t('stores:updateStoreSettings', {
                defaultValue:
                    'Manage your store operational details, images, and locations',
            }),
            icon: Store,
            path: '/store-settings',
            color: 'text-primary',
            bgColor: 'bg-primary-light',
            visible:
                isSeller &&
                (user?.role === UserRole.STORE_OWNER ||
                    (user?.role === UserRole.EMPLOYEE &&
                        user?.employeeRole?.permissions?.includes(
                            'store.view',
                        ))),
        },
        {
            id: 'profile',
            title: t('personalInformation', { defaultValue: 'Account Info' }),
            description: t('manageAccountDetails', {
                defaultValue:
                    'Update your personal profile information and email',
            }),
            icon: User,
            path: '/profile-settings?tab=profile',
            color: 'text-primary',
            bgColor: 'bg-primary/5',
            visible: true,
        },
        {
            id: 'security',
            title: t('changePassword', { defaultValue: 'Security & Password' }),
            description: t('managePasswordDesc', {
                defaultValue:
                    'Keep your account secure by updating your password',
            }),
            icon: ShieldCheck,
            path: '/profile-settings?tab=security',
            color: 'text-rose-500',
            bgColor: 'bg-rose-50',
            visible: true,
        },
        {
            id: 'app-updates',
            title: t('appUpdates', { defaultValue: 'App Updates' }),
            description: t('manageAppUpdatesDesc', {
                defaultValue:
                    'Manage minimum versions, blocked updates, and maintenance mode',
            }),
            icon: Smartphone,
            path: '/app-updates',
            color: 'text-primary',
            bgColor: 'bg-primary/5',
            visible:
                !isSeller &&
                hasAdminPermission(AdminPermissions.APP_UPDATES_MANAGE),
        },
    ];

    return (
        <div className="workspace-page p-6" dir={isRTL ? 'rtl' : 'ltr'}>
            {/* Header Area */}
            <div className="flex flex-col gap-4 mb-12">
                <div className="flex items-center gap-4">
                    <div className="p-4 bg-primary-light dark:bg-primary/20 rounded-lg shadow-inner">
                        <SettingsIcon
                            size={32}
                            className="text-primary animate-spin-slow"
                        />
                    </div>
                    <div>
                        <h1 className="workspace-page-title text-4xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
                            {t('settings')}
                        </h1>
                        <p className="text-slate-500 font-medium">
                            {t('settingsHubDesc', {
                                defaultValue:
                                    'Choose a section to manage your preferences and account',
                            })}
                        </p>
                    </div>
                </div>
            </div>

            {/* Hub Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {navItems
                    .filter((item) => item.visible)
                    .map((item) => (
                        <button
                            key={item.id}
                            onClick={() => navigate(item.path)}
                            className="workspace-button group flex flex-col p-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg transition-all duration-300 hover:shadow-none hover:shadow-none hover:border-primary/50 relative overflow-hidden active:scale-95 text-start"
                            aria-label={String(item.title)}
                        >
                            {/* Decorative Background Icon */}
                            <item.icon className="absolute -bottom-4 -end-4 w-32 h-32 text-slate-50 dark:text-slate-800 opacity-0 group-hover:opacity-100 transition-all duration-500 " />

                            <div
                                className={`p-4 ${item.bgColor} dark:bg-slate-800 rounded-lg w-fit mb-6 shadow-inner  transition-transform`}
                            >
                                <item.icon
                                    className={`${item.color} w-8 h-8`}
                                />
                            </div>

                            <h3 className="workspace-card-title text-2xl font-semibold text-slate-900 dark:text-slate-100  tracking-tight mb-2 group-hover:text-primary transition-colors">
                                {item.title}
                            </h3>

                            <p className="text-slate-500 font-medium text-sm leading-relaxed mb-8 flex-grow">
                                {item.description}
                            </p>

                            <div className="flex items-center gap-2 text-primary font-semibold text-sm   group-hover:gap-4 transition-all mt-auto">
                                <span>{t('manage')}</span>
                                {isRTL ? (
                                    <ChevronRight
                                        size={18}
                                        className="rotate-180"
                                    />
                                ) : (
                                    <ChevronRight size={18} />
                                )}
                            </div>
                        </button>
                    ))}
            </div>

            {/* Visual Guide / Illustration section (Optional) */}
            <div className="mt-20 p-12 bg-slate-100 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-lg flex flex-col md:flex-row items-center gap-12">
                <div className="flex-1">
                    <h4 className="text-3xl font-semibold text-slate-900 dark:text-slate-100 mb-4 tracking-tight">
                        {t('needHelpTitle', {
                            defaultValue: 'System Configuration',
                        })}
                    </h4>
                    <p className="text-slate-500 font-medium mb-6">
                        {t('needHelpDesc', {
                            defaultValue:
                                'Manage your entire presence from one place. Ensure your store data is accurate to improve customer trust and visibility.',
                        })}
                    </p>
                    <div className="flex items-center gap-6">
                        <div className="flex items-center gap-2 text-primary">
                            <Briefcase size={18} />
                            <span className="font-semibold text-xs ">
                                {t('businessReady', {
                                    defaultValue: 'Business Ready',
                                })}
                            </span>
                        </div>
                        <div className="flex items-center gap-2 text-green-500">
                            <ShieldCheck size={18} />
                            <span className="font-semibold text-xs ">
                                {t('secureAccount', {
                                    defaultValue: 'Secure Account',
                                })}
                            </span>
                        </div>
                    </div>
                </div>
                <div className="relative">
                    <div className="w-24 h-24 bg-primary rounded-lg absolute -top-4 -end-4 animate-pulse opacity-20" />
                    <div className="w-24 h-24 bg-primary rounded-lg absolute -bottom-4 -start-4 animate-pulse opacity-20 delay-75" />
                    <div className="workspace-panel p-12 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg relative z-10 shadow-none">
                        <SettingsIcon
                            size={48}
                            className="text-primary animate-spin-slow"
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Settings;
