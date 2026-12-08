import React from 'react';
import { useTranslation } from 'react-i18next';
import { Truck } from 'lucide-react';
import DeliveryAreas from './components/DeliveryAreas';
import clsx from 'clsx';
import { useLanguage } from '../../contexts/LanguageContext';

const DeliveryAreasPage = () => {
    const { t } = useTranslation(['stores', 'common']);
    const { isRTL } = useLanguage();

    return (
        <div
            className="workspace-page relative min-h-screen bg-slate-50 dark:bg-slate-950 p-6"
            dir={isRTL ? 'rtl' : 'ltr'}
        >
            <div className="delivery-areas-heading flex flex-col gap-6 mb-10 sm:flex-row sm:items-center">
                <div className="p-5 bg-primary/5 dark:bg-primary/10 rounded-2xl border border-primary/10 animate-float shadow-none shadow-none">
                    <Truck size={40} className="text-primary" />
                </div>
                <div>
                    <h1 className="workspace-page-title text-4xl font-semibold text-slate-900 dark:text-slate-100 tracking-tight ">
                        {t('deliveryAreas')}
                    </h1>
                    <p className="text-slate-500 font-medium mt-1">
                        {t('manageDeliveryPricing')}
                    </p>
                </div>
            </div>

            <section className="workspace-panel bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-none">
                <div className="p-6">
                    <DeliveryAreas />
                </div>
            </section>
        </div>
    );
};

export default DeliveryAreasPage;
