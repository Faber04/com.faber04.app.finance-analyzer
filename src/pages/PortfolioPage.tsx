import React, { useState } from "react";
import { Briefcase, PlusCircle } from "lucide-react";
import { useAppStore } from "@/store";
import { useTranslation } from "@/i18n";
import { Button, EmptyState } from "@/components/common";
import { AddPositionForm } from "@/components/modules/portfolio/AddPositionForm";
import { PortfolioList } from "@/components/modules/portfolio/PortfolioList";
import { SectorAllocationChart } from "@/components/modules/portfolio/SectorAllocationChart";

export const PortfolioPage: React.FC = () => {
  const { portfolio } = useAppStore();
  const { t } = useTranslation();
  const [showAddForm, setShowAddForm] = useState(false);
  const hasPositions = portfolio.positions.length > 0;

  return (
    <div className="space-y-6">
      {/* Header come in Journal: titolo a sinistra, pulsante "Add Position" a destra */}
      <div className="flex justify-between items-start gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-1">{t("portfolio.title")}</h1>
          <p className="text-gray-600 dark:text-gray-400">
            {t("portfolio.subtitle")}
          </p>
        </div>
        {hasPositions && (
          <Button
            onClick={() => setShowAddForm((v) => !v)}
            icon={<PlusCircle size={18} />}
            iconOnlyOnMobile
            aria-label={t("portfolio.addButton")}
          >
            {t("portfolio.addButton")}
          </Button>
        )}
      </div>

      {/* Pannello "aggiungi strumento" SEMPRE sotto il titolo, mai di fianco (desktop incluso) */}
      {hasPositions && showAddForm && (
        <AddPositionForm isOpen onOpenChange={setShowAddForm} />
      )}

      {hasPositions ? (
        <>
          {/* Summary + Posizioni */}
          <PortfolioList />
          {/* Chart allocazione */}
          <SectorAllocationChart positions={portfolio.positions} />
        </>
      ) : (
        // PR5: empty state con CTA (mai un'area bianca)
        <EmptyState
          icon={Briefcase}
          title={t("portfolio.emptyTitle")}
          text={t("portfolio.emptyText")}
          tip={`${t("portfolio.emptyTipStrong")} ${t("portfolio.emptyTip")}`}
          action={<AddPositionForm />}
        />
      )}
    </div>
  );
};
