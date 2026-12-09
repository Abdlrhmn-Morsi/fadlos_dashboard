import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Save,
    AlertTriangle,
    History as HistoryIcon,
    ChevronRight,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../contexts/LanguageContext';
import clsx from 'clsx';
import api from '../../services/api';
import { toast } from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';
import { AdminPermissions } from '../../types/admin-permissions';

enum PlatformType {
    ANDROID = 'android',
    IOS = 'ios',
}

enum AppType {
    CUSTOMER = 'customer',
    DRIVER = 'driver',
}

interface AppVersionConfig {
    exact_blocked_version: string;
    store_url: string;
    latest_version: string;
    min_supported_version: string;
    maintenance_mode: boolean;
    maintenance_message: string;
    is_force_update: boolean;
}

interface AppVersionResponse {
    meta: any;
    android: AppVersionConfig;
    ios: AppVersionConfig;
}

const AppUpdateSettings: React.FC = () => {
    const { t } = useTranslation('dashboard');
    const { isRTL } = useLanguage();
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState<PlatformType>(
        PlatformType.ANDROID,
    );
    const [activeApp, setActiveApp] = useState<AppType>(AppType.CUSTOMER);
    const [loading, setLoading] = useState(false);
    const [config, setConfig] = useState<AppVersionResponse | null>(null);
    const { hasAdminPermission } = useAuth();

    const canManageAppUpdates = hasAdminPermission(
        AdminPermissions.APP_UPDATES_MANAGE,
    );

    // Local state for editing form
    const [formData, setFormData] = useState<AppVersionConfig>({
        exact_blocked_version: '',
        store_url: '',
        latest_version: '',
        min_supported_version: '',
        maintenance_mode: false,
        maintenance_message: '',
        is_force_update: false,
    });

    const fetchConfig = async () => {
        try {
            setLoading(true);
            const response = await api.get('/app-version', {
                params: { appType: activeApp },
            });
            // Handle wrapped response from TransformInterceptor
            const data = response.data.data || response.data;
            setConfig(data);
            if (data) {
                // Initialize form data based on active tab
                const platformData =
                    activeTab === PlatformType.ANDROID
                        ? data.android
                        : data.ios;
                // Map API response to local state structure if needed (handling any key mismatches)
                setFormData({
                    ...platformData,
                    latest_version:
                        (platformData as any).last_version ||
                        platformData.latest_version ||
                        '',
                });
            }
        } catch (error) {
            console.error('Error fetching app version config:', error);
            toast.error('Failed to load settings');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchConfig();
    }, [activeApp]);

    useEffect(() => {
        // update form data when tab changes or config loads
        if (config) {
            const platformData =
                activeTab === PlatformType.ANDROID
                    ? config.android
                    : config.ios;
            setFormData({
                ...platformData,
                latest_version:
                    (platformData as any).last_version ||
                    platformData.latest_version ||
                    '',
            });
        }
    }, [activeTab, config]);

    const handleInputChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    ) => {
        const { name, value, type } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]:
                type === 'checkbox'
                    ? (e.target as HTMLInputElement).checked
                    : value,
        }));
    };

    const handleSave = async () => {
        try {
            setLoading(true);

            const payload = {
                appType: activeApp,
                platform: activeTab,
                storeUrl: formData.store_url,
                latestVersion: formData.latest_version,
                minSupportedVersion: formData.min_supported_version,
                exactBlockedVersion: formData.exact_blocked_version,
                maintenanceMode: formData.maintenance_mode,
                maintenanceMessage: formData.maintenance_message,
                isForceUpdate: formData.is_force_update,
            };

            await api.post('/app-version', payload);

            toast.success('App settings updated successfully');
            // Refresh config
            fetchConfig();
        } catch (error) {
            console.error('Error updating settings:', error);
            toast.error('Failed to update settings');
        } finally {
            setLoading(false);
        }
    };

    if (!config && loading) {
        return <LoadingSkeleton />;
    }

    if (!canManageAppUpdates) {
        return (
            <div className="p-6 flex flex-col items-center justify-center min-h-[60vh]">
                <AlertTriangle className="w-16 h-16 text-yellow-500 mb-4" />
                <h2 className="workspace-section-title text-2xl font-semibold text-gray-900 dark:text-white mb-2">
                    {t('accessDenied', { defaultValue: 'Access Denied' })}
                </h2>
                <p className="text-gray-600 dark:text-slate-500 text-center max-w-md">
                    {t('noPermissionToManageAppUpdates', {
                        defaultValue:
                            'You do not have permission to manage app updates and version controls.',
                    })}
                </p>
            </div>
        );
    }

    return (
        <div className="workspace-page p-6" dir={isRTL ? 'rtl' : 'ltr'}>
            <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                    <h1 className="workspace-page-title text-2xl font-semibold text-gray-900 dark:text-white">
                        {t('appUpdates', {
                            defaultValue: 'App Update Controls',
                        })}
                    </h1>
                    <div className="flex gap-2 mt-2">
                        <button
                            onClick={() => setActiveApp(AppType.CUSTOMER)}
                            className={
                                'workspace-button ' +
                                (clsx(
                                    'px-4 py-1.5 text-sm font-semibold transition-all',
                                    activeApp === AppType.CUSTOMER
                                        ? 'bg-primary text-white shadow-none shadow-none'
                                        : 'bg-white dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700 hover:bg-slate-50',
                                ) || '')
                            }
                            aria-label={String(
                                t('customerApp', {
                                    defaultValue: 'Customer App',
                                }),
                            )}
                        >
                            {t('customerApp', { defaultValue: 'Customer App' })}
                        </button>
                        <button
                            onClick={() => setActiveApp(AppType.DRIVER)}
                            className={
                                'workspace-button ' +
                                (clsx(
                                    'px-4 py-1.5 text-sm font-semibold transition-all',
                                    activeApp === AppType.DRIVER
                                        ? 'bg-primary text-white shadow-none shadow-none'
                                        : 'bg-white dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700 hover:bg-slate-50',
                                ) || '')
                            }
                            aria-label={String(
                                t('driverApp', { defaultValue: 'Driver App' }),
                            )}
                        >
                            {t('driverApp', { defaultValue: 'Driver App' })}
                        </button>
                    </div>
                </div>
                <button
                    onClick={() => navigate('/app-version-history')}
                    className="workspace-button flex items-center px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors shadow-none"
                    aria-label={String(
                        t('viewVersionHistory', {
                            defaultValue: 'View Version History',
                        }),
                    )}
                >
                    <HistoryIcon className="w-4 h-4 me-2" />
                    {t('viewVersionHistory', {
                        defaultValue: 'View Version History',
                    })}
                </button>
            </div>

            <div className="workspace-panel bg-white dark:bg-gray-800 rounded-lg shadow-none border border-gray-200 dark:border-gray-700">
                <div className="border-b border-gray-200 dark:border-gray-700">
                    <nav
                        className="flex px-6 space-x-8 rtl:space-x-reverse"
                        aria-label="Tabs"
                    >
                        <button
                            onClick={() => setActiveTab(PlatformType.ANDROID)}
                            className={
                                'workspace-button ' +
                                (`${
                                    activeTab === PlatformType.ANDROID
                                        ? 'border-primary/20 text-primary dark:text-primary'
                                        : 'border-transparent text-slate-500 hover:text-gray-700 hover:border-gray-300 dark:text-slate-500 dark:hover:text-slate-500'
                                } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors` ||
                                    '')
                            }
                            aria-label={String('Android')}
                        >
                            Android
                        </button>
                        <button
                            onClick={() => setActiveTab(PlatformType.IOS)}
                            className={
                                'workspace-button ' +
                                (`${
                                    activeTab === PlatformType.IOS
                                        ? 'border-primary/20 text-primary dark:text-primary'
                                        : 'border-transparent text-slate-500 hover:text-gray-700 hover:border-gray-300 dark:text-slate-500 dark:hover:text-slate-500'
                                } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors` ||
                                    '')
                            }
                            aria-label={String('iOS')}
                        >
                            iOS
                        </button>
                    </nav>
                </div>

                <div className="p-6 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="md:col-span-2">
                            <label
                                className="workspace-label block text-sm font-medium text-gray-700 dark:text-slate-500 mb-1"
                                htmlFor="field-appupdatesettings-1"
                            >
                                {t('storeUrl', { defaultValue: 'Store URL' })}
                            </label>
                            <input
                                type="text"
                                name="store_url"
                                value={formData.store_url || ''}
                                onChange={handleInputChange}
                                className="workspace-input w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:ring-primary/20 focus:border-primary/20"
                                placeholder={
                                    activeTab === PlatformType.ANDROID
                                        ? 'https://play.google.com/...'
                                        : 'https://apps.apple.com/...'
                                }
                                id="field-appupdatesettings-1"
                                aria-label={String(
                                    t('storeUrl', {
                                        defaultValue: 'Store URL',
                                    }),
                                )}
                            />
                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-500">
                                {t('storeUrlDesc', {
                                    defaultValue: 'Link to the app updates.',
                                })}
                            </p>
                        </div>

                        <div>
                            <label
                                className="workspace-label block text-sm font-medium text-gray-700 dark:text-slate-500 mb-1"
                                htmlFor="field-appupdatesettings-2"
                            >
                                {t('latestVersion', {
                                    defaultValue: 'Latest Version',
                                })}
                            </label>
                            <input
                                type="text"
                                name="latest_version"
                                value={formData.latest_version || ''}
                                onChange={handleInputChange}
                                className="workspace-input w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:ring-primary/20 focus:border-primary/20"
                                placeholder="e.g. 1.5.0"
                                id="field-appupdatesettings-2"
                                aria-label={String(
                                    t('latestVersion', {
                                        defaultValue: 'Latest Version',
                                    }),
                                )}
                            />
                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-500">
                                {t('latestVersionDesc', {
                                    defaultValue: 'Current semantic version.',
                                })}
                            </p>
                        </div>

                        <div>
                            <label
                                className="workspace-label block text-sm font-medium text-gray-700 dark:text-slate-500 mb-1"
                                htmlFor="field-appupdatesettings-3"
                            >
                                {t('minSupportedVersion', {
                                    defaultValue: 'Minimum Supported Version',
                                })}
                            </label>
                            <input
                                type="text"
                                name="min_supported_version"
                                value={formData.min_supported_version}
                                onChange={handleInputChange}
                                className="workspace-input w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:ring-primary/20 focus:border-primary/20"
                                placeholder="e.g. 5.3.0"
                                id="field-appupdatesettings-3"
                                aria-label={String(
                                    t('minSupportedVersion', {
                                        defaultValue:
                                            'Minimum Supported Version',
                                    }),
                                )}
                            />
                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-500">
                                {t('minSupportedVersionDesc', {
                                    defaultValue:
                                        'Versions lower than this will be forced to update.',
                                })}
                            </p>
                        </div>

                        <div>
                            <label
                                className="workspace-label block text-sm font-medium text-gray-700 dark:text-slate-500 mb-1"
                                htmlFor="field-appupdatesettings-4"
                            >
                                {t('exactBlockedVersion', {
                                    defaultValue: 'Exact Blocked Version',
                                })}
                            </label>
                            <input
                                type="text"
                                name="exact_blocked_version"
                                value={formData.exact_blocked_version}
                                onChange={handleInputChange}
                                className="workspace-input w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:ring-primary/20 focus:border-primary/20"
                                placeholder="e.g. 5.2.7"
                                id="field-appupdatesettings-4"
                                aria-label={String(
                                    t('exactBlockedVersion', {
                                        defaultValue: 'Exact Blocked Version',
                                    }),
                                )}
                            />
                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-500">
                                {t('exactBlockedVersionDesc', {
                                    defaultValue:
                                        'Block a specific buggy version from accessing the API.',
                                })}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg space-x-4 rtl:space-x-reverse">
                        <div className="flex items-center">
                            <input
                                type="checkbox"
                                id="is_force_update"
                                name="is_force_update"
                                checked={formData.is_force_update}
                                onChange={handleInputChange}
                                className="workspace-choice h-4 w-4 text-primary focus:ring-primary/20 border-gray-300 rounded"
                                aria-label={String(
                                    t('forceUpdate', {
                                        defaultValue:
                                            'Force Update (Recommended for critical updates)',
                                    }),
                                )}
                            />
                            <label
                                htmlFor="is_force_update"
                                className="workspace-label block text-sm text-gray-900 dark:text-white ms-2"
                            >
                                {t('forceUpdate', {
                                    defaultValue:
                                        'Force Update (Recommended for critical updates)',
                                })}
                            </label>
                        </div>
                    </div>

                    <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="workspace-card-title text-lg font-medium text-gray-900 dark:text-white flex items-center">
                                <AlertTriangle className="h-5 w-5 text-yellow-500 me-2" />
                                {t('maintenanceMode', {
                                    defaultValue: 'Maintenance Mode',
                                })}
                            </h3>
                            <div className="relative inline-block w-12 mr-2 align-middle select-none transition duration-200 ease-in">
                                <input
                                    type="checkbox"
                                    name="maintenance_mode"
                                    id="maintenance_mode_toggle"
                                    checked={formData.maintenance_mode}
                                    onChange={handleInputChange}
                                    className="workspace-choice toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer"
                                    aria-label={String(
                                        t('maintenanceMode', {
                                            defaultValue: 'Maintenance Mode',
                                        }),
                                    )}
                                />
                                <label
                                    htmlFor="maintenance_mode_toggle"
                                    className="workspace-label toggle-label block overflow-hidden h-6 rounded-full bg-gray-300 cursor-pointer"
                                ></label>
                            </div>
                        </div>

                        {formData.maintenance_mode && (
                            <div>
                                <label
                                    className="workspace-label block text-sm font-medium text-gray-700 dark:text-slate-500 mb-1"
                                    htmlFor="field-appupdatesettings-5"
                                >
                                    {t('maintenanceMessage', {
                                        defaultValue: 'Maintenance Message',
                                    })}
                                </label>
                                <textarea
                                    name="maintenance_message"
                                    value={formData.maintenance_message}
                                    onChange={handleInputChange}
                                    rows={3}
                                    className="workspace-textarea w-full rounded-lg border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white focus:ring-primary/20 focus:border-primary/20"
                                    placeholder="We'll be back soon..."
                                    id="field-appupdatesettings-5"
                                    aria-label={String(
                                        t('maintenanceMessage', {
                                            defaultValue: 'Maintenance Message',
                                        }),
                                    )}
                                />
                            </div>
                        )}
                    </div>

                    <div className="flex pt-4 justify-end">
                        <button
                            onClick={handleSave}
                            disabled={loading}
                            className="workspace-button flex items-center px-4 py-2 border border-transparent rounded-lg shadow-none text-sm font-medium text-white bg-primary hover:bg-primary focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary/20 disabled:opacity-50"
                        >
                            <Save className="h-4 w-4 me-2" />
                            {loading
                                ? t('common:saving')
                                : t('savePlatformSettings', {
                                      platform:
                                          activeTab === PlatformType.ANDROID
                                              ? 'Android'
                                              : 'iOS',
                                      defaultValue: `Save ${activeTab === PlatformType.ANDROID ? 'Android' : 'iOS'} Settings`,
                                  })}
                        </button>
                    </div>
                </div>
            </div>

            <style>{`
        .toggle-checkbox:checked {
          right: 0;
          border-color: #68D391;
        }
        .toggle-checkbox:checked + .toggle-label {
          background-color: #68D391;
        }
        .toggle-checkbox {
          right: auto;
          left: 0;
          transition: all 0.3s;
        }
      `}</style>
        </div>
    );
};

export default AppUpdateSettings;
