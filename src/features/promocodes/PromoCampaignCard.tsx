import { Edit, Power, PowerOff, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLanguage } from "../../contexts/LanguageContext";

export interface PromoCampaign {
    id: string;
    code: string;
    description?: string;
    descriptionAr?: string;
    descriptionEn?: string;
    isAutoApply?: boolean;
    ruleType?: string;
    type: string;
    value: number | string;
    minOrderAmount?: number | string | null;
    startsAt?: string;
    expiresAt?: string;
    currentUses: number;
    maxUses?: number | null;
    isActive: boolean;
}

interface Props {
    promo: PromoCampaign;
    canUpdate: boolean;
    canDelete: boolean;
    onToggle: () => void;
    onEdit: () => void;
    onDelete: () => void;
}

export default function PromoCampaignCard({
    promo,
    canUpdate,
    canDelete,
    onToggle,
    onEdit,
    onDelete,
}: Props) {
    const { t } = useTranslation(["promocodes", "common"]);
    const { language } = useLanguage();
    const description =
        language === "ar"
            ? promo.descriptionAr || promo.description
            : promo.descriptionEn || promo.description;
    const expired = !!promo.expiresAt && new Date(promo.expiresAt) < new Date();
    const status = expired ? "expired" : promo.isActive ? "active" : "inactive";
    const date = (value?: string) =>
        value
            ? new Date(value).toLocaleDateString(language, {
                  numberingSystem: 'latn',
                  day: "numeric",
                  month: "short",
                  year: "numeric",
              })
            : null;
    const ruleKey = promo.ruleType?.replace(/_([a-z])/g, (_, letter: string) =>
        letter.toUpperCase(),
    );
    const uses = Number(promo.currentUses) || 0;
    const maxUses = Number(promo.maxUses) || 0;

    return (
        <article
            className="workspace-panel promo-campaign"
            aria-labelledby={`campaign-${promo.id}`}
        >
            <div className="promo-campaign-offer">
                <span>{t("discount")}</span>
                <strong>
                    <bdi>
                        {promo.type === "percentage"
                            ? `${promo.value}%`
                            : Number(promo.value).toFixed(2)}
                    </bdi>
                    {promo.type !== "percentage" && (
                        <span className="promo-campaign-currency">
                            {" "}
                            {t("common:currencySymbol")}
                        </span>
                    )}
                </strong>
                <p>
                    {Number(promo.minOrderAmount) > 0
                        ? `${t("minOrder")}: ${promo.minOrderAmount} ${t("common:currencySymbol")}`
                        : t("noMinimumOrder")}
                </p>
            </div>
            <div className="promo-campaign-content">
                <div className="promo-campaign-heading">
                    <div className="min-w-0">
                        <h2 id={`campaign-${promo.id}`}>
                            <bdi>{promo.code}</bdi>
                        </h2>
                        {description && description !== promo.code && (
                            <p className="promo-campaign-description">
                                {description}
                            </p>
                        )}
                    </div>
                    <span className={`promo-campaign-status is-${status}`}>
                        {t(status)}
                    </span>
                </div>
                {(promo.isAutoApply || (ruleKey && ruleKey !== "none")) && (
                    <div className="promo-campaign-rules">
                        {promo.isAutoApply && <span>{t("autoApply")}</span>}
                        {ruleKey && ruleKey !== "none" && (
                            <span>{t(ruleKey)}</span>
                        )}
                    </div>
                )}
                <dl className="promo-campaign-facts">
                    <div>
                        <dt>{t("startsOn")}</dt>
                        <dd>{date(promo.startsAt) || t("immediate")}</dd>
                    </div>
                    <div>
                        <dt>{t("expiresOn")}</dt>
                        <dd>{date(promo.expiresAt) || t("never")}</dd>
                    </div>
                    <div className="promo-campaign-usage">
                        <dt>{t("usage")}</dt>
                        <dd>
                            <bdi>
                                {uses} / {maxUses > 0 ? maxUses : "∞"}
                            </bdi>
                            {maxUses > 0 && (
                                <progress
                                    value={Math.min(uses, maxUses)}
                                    max={maxUses}
                                    aria-label={`${t("usage")}: ${promo.code}`}
                                />
                            )}
                        </dd>
                    </div>
                </dl>
                {(canUpdate || canDelete) && (
                    <div className="promo-campaign-actions">
                        {canUpdate && (
                            <>
                                <button
                                    type="button"
                                    className="workspace-button"
                                    onClick={onEdit}
                                >
                                    <Edit size={16} aria-hidden="true" />
                                    {t("edit")}
                                </button>
                                <button
                                    type="button"
                                    className="workspace-button"
                                    onClick={onToggle}
                                >
                                    {promo.isActive ? (
                                        <PowerOff
                                            size={16}
                                            aria-hidden="true"
                                        />
                                    ) : (
                                        <Power size={16} aria-hidden="true" />
                                    )}
                                    {t(
                                        promo.isActive
                                            ? "deactivate"
                                            : "activate",
                                    )}
                                </button>
                            </>
                        )}
                        {canDelete && (
                            <button
                                type="button"
                                className="workspace-button promo-campaign-delete"
                                onClick={onDelete}
                            >
                                <Trash2 size={16} aria-hidden="true" />
                                {t("delete")}
                            </button>
                        )}
                    </div>
                )}
            </div>
        </article>
    );
}
