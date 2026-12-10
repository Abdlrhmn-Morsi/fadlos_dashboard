import { useId, useState } from 'react';
import {
    Area,
    AreaChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { ChartNoAxesCombined } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../../contexts/LanguageContext';
import { useTheme } from '../../../contexts/ThemeContext';
import type { ChartDataItem } from '../models/dashboard.model';
import { PanelHeading } from './DashboardUI';

export default function RevenueChart({ data }: { data: ChartDataItem[] }) {
    const { t, i18n } = useTranslation(['dashboard', 'common']);
    const { isRTL } = useLanguage();
    const { isDark } = useTheme();
    const [period, setPeriod] = useState(30);
    const gradientId = `revenue-${useId().replace(/:/g, '')}`;
    // Keep the API's calendar dates independent of the browser's UTC offset.
    const cutoff = new Date();
    cutoff.setHours(0, 0, 0, 0);
    cutoff.setDate(cutoff.getDate() - period + 1);
    const visible = data.filter((item) => {
        const date = new Date(`${item.label}T00:00:00`);
        return Number.isNaN(date.getTime()) || date >= cutoff;
    });
    const total = visible.reduce((sum, item) => sum + item.revenue, 0);
    return (
        <section className="dashboard-panel dashboard-revenue">
            <PanelHeading
                title={t('revenuePerformance')}
                description={t('workspace.revenueIntro')}
                action={
                    <select
                        className="dashboard-period"
                        aria-label={t('workspace.chartPeriod')}
                        value={period}
                        onChange={(e) => setPeriod(Number(e.target.value))}
                    >
                        <option value={7}>{t('workspace.last7Days')}</option>
                        <option value={30}>{t('last30Days')}</option>
                    </select>
                }
            />
            <div className="dashboard-chart-total">
                {total.toLocaleString(i18n.language, { numberingSystem: 'latn' })}{' '}
                <span>{t('common:currencySymbol')}</span>
                <small>{t('workspace.selectedPeriod')}</small>
            </div>
            {visible.length && visible.some((item) => item.revenue > 0) ? (
                <div
                    className="dashboard-chart"
                    role="img"
                    aria-label={t('workspace.revenueChartLabel', {
                        total: total.toLocaleString(i18n.language, { numberingSystem: 'latn' }),
                        days: period,
                    })}
                >
                    <ResponsiveContainer initialDimension={{ width: 320, height: 240 }}
                        width="100%"
                        height="100%"
                        minWidth={0}
                    >
                        <AreaChart
                            data={visible}
                            margin={{ top: 16, right: 8, bottom: 4, left: 0 }}
                        >
                            <defs>
                                <linearGradient
                                    id={gradientId}
                                    x1="0"
                                    y1="0"
                                    x2="0"
                                    y2="1"
                                >
                                    <stop
                                        offset="0%"
                                        stopColor="#3155d9"
                                        stopOpacity={0.22}
                                    />
                                    <stop
                                        offset="100%"
                                        stopColor="#3155d9"
                                        stopOpacity={0.01}
                                    />
                                </linearGradient>
                            </defs>
                            <CartesianGrid
                                vertical={false}
                                stroke={isDark ? '#34415a' : '#e5eaf0'}
                                strokeDasharray="4 4"
                            />
                            <XAxis
                                dataKey="label"
                                axisLine={false}
                                tickLine={false}
                                minTickGap={35}
                                reversed={isRTL}
                                tick={{
                                    fill: isDark ? '#b3c0d5' : '#65738a',
                                    fontSize: 11,
                                }}
                                tickMargin={14}
                                tickFormatter={(label) => {
                                    const d = new Date(`${label}T00:00:00`);
                                    return Number.isNaN(d.getTime())
                                        ? label
                                        : d.toLocaleDateString(i18n.language, {
                                              numberingSystem: 'latn',
                                              month: 'short',
                                              day: 'numeric',
                                          });
                                }}
                            />
                            <YAxis
                                width={48}
                                orientation={isRTL ? 'right' : 'left'}
                                axisLine={false}
                                tickLine={false}
                                tick={{
                                    fill: isDark ? '#b3c0d5' : '#65738a',
                                    fontSize: 11,
                                }}
                                tickFormatter={(value) =>
                                    Intl.NumberFormat(i18n.language, {
                                        numberingSystem: 'latn',
                                        notation: 'compact',
                                    }).format(value)
                                }
                            />
                            <Tooltip
                                contentStyle={{
                                    background: isDark ? '#1b263d' : '#fff',
                                    border: `1px solid ${isDark ? '#34415a' : '#dfe5e7'}`,
                                    color: isDark ? '#f1f5ff' : '#202a44',
                                    borderRadius: 0,
                                }}
                                formatter={(value) => [
                                    `${Number(value).toLocaleString(i18n.language, { numberingSystem: 'latn' })} ${t('common:currencySymbol')}`,
                                    t('revenue'),
                                ]}
                            />
                            <Area
                                type="monotone"
                                dataKey="revenue"
                                stroke={isDark ? "#8fa8ff" : "#3155d9"}
                                strokeWidth={2.5}
                                fill={`url(#${gradientId})`}
                                isAnimationActive={false}
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            ) : (
                <div className="dashboard-empty dashboard-chart">
                    <ChartNoAxesCombined size={30} strokeWidth={1.4} />
                    <h3>{t('workspace.noRevenue')}</h3>
                    <p>{t('workspace.noRevenueIntro')}</p>
                </div>
            )}
        </section>
    );
}
