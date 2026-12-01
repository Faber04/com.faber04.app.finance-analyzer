import type { IPortfolioPosition } from '@/types';
import React, { useState } from "react";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  RefreshCw,
} from "lucide-react";
import { Card, Button, ConfirmDialog, ErrorState, translateError } from "@/components/common";
import { useAppStore } from "@/store";
import { useTranslation } from "@/i18n";
import {
  formatCurrency,
  formatPercentage,
} from "@/utils/financial-calculations";
import { getBulkQuotes } from "@/services";
import { PositionCard } from "./PositionCard";
import { EditPositionModal } from "./EditPositionModal";

export const PortfolioList: React.FC = () => {
  const { portfolio, removePosition, updatePortfolioPrice } = useAppStore();
  const { t } = useTranslation();
  const [positionToEdit, setPositionToEdit] =
    useState<IPortfolioPosition | null>(null);
  // Modale custom di conferma eliminazione (niente window.confirm)
  const [positionToDelete, setPositionToDelete] =
    useState<IPortfolioPosition | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);

  const handleRefreshPrices = async () => {
    if (portfolio.positions.length === 0) return;
    setIsRefreshing(true);
    setRefreshError(null);
    try {
      const symbols = portfolio.positions.map((p) => p.symbol);
      const newPrices = await getBulkQuotes(symbols);
      Object.entries(newPrices).forEach(([sym, price]) => {
        updatePortfolioPrice(sym, price);
      });
    } catch (err) {
      // PR5: error state distinto con retry invece di un alert
      setRefreshError(translateError(t, err));
    } finally {
      setIsRefreshing(false);
    }
  };

  const {
    positions,
    totalValue,
    totalCost,
    totalGainLoss,
    totalGainLossPercent,
  } = portfolio;
  const isPositive = totalGainLoss >= 0;

  // PositionCard passa l'id: qui si risale alla posizione per la modale
  const handleDeleteRequest = (id: string) => {
    setPositionToDelete(positions.find((p) => p.id === id) ?? null);
  };

  const handleDeleteConfirm = () => {
    if (positionToDelete) removePosition(positionToDelete.id);
    setPositionToDelete(null);
  };

  // Nota: lo stato vuoto è gestito da PortfolioPage con EmptyState + CTA (PR5)

  return (
    <div className="space-y-6">

      {refreshError && (
        <ErrorState
          compact
          title={t("portfolio.refreshErrorTitle")}
          message={refreshError}
          onRetry={handleRefreshPrices}
          retryLabel={t("common.retry")}
          onClose={() => setRefreshError(null)}
          closeLabel={t("common.close")}
        />
      )}

      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">{t("portfolio.listTitle")}</h2>
        <Button
          variant="secondary"
          onClick={handleRefreshPrices}
          disabled={isRefreshing || positions.length === 0}
          icon={<RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />}
          iconOnlyOnMobile
          aria-label={isRefreshing ? t("portfolio.refreshing") : t("portfolio.refresh")}
        >
          {isRefreshing ? t("portfolio.refreshing") : t("portfolio.refresh")}
        </Button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="!p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary-50 dark:bg-primary-900/40 rounded-lg">
              <DollarSign size={20} className="text-primary-600 dark:text-primary-400" />
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                {t("portfolio.totalValue")}
              </p>
              <p className="text-lg font-bold text-gray-900 dark:text-gray-100">
                {formatCurrency(totalValue)}
              </p>
            </div>
          </div>
        </Card>

        <Card className="!p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gray-50 dark:bg-gray-800/60 rounded-lg">
              <DollarSign size={20} className="text-gray-500 dark:text-gray-400" />
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                {t("portfolio.totalCost")}
              </p>
              <p className="text-lg font-bold text-gray-900 dark:text-gray-100">
                {formatCurrency(totalCost)}
              </p>
            </div>
          </div>
        </Card>

        <Card
          className={`!p-4 ${isPositive ? "border-l-4 border-success-500" : "border-l-4 border-danger-500"}`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`p-2 rounded-lg ${isPositive ? "bg-success-50 dark:bg-success-500/10" : "bg-danger-50 dark:bg-danger-500/10"}`}
            >
              {isPositive ? (
                <TrendingUp size={20} className="text-success-600" />
              ) : (
                <TrendingDown size={20} className="text-danger-600" />
              )}
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                {t("portfolio.gainLoss")}
              </p>
              <p
                className={`text-lg font-bold ${isPositive ? "text-success-700 dark:text-success-400" : "text-danger-700 dark:text-danger-400"}`}
              >
                {formatCurrency(totalGainLoss, 2, true)}
              </p>
            </div>
          </div>
        </Card>

        <Card
          className={`!p-4 ${isPositive ? "border-l-4 border-success-500" : "border-l-4 border-danger-500"}`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`p-2 rounded-lg ${isPositive ? "bg-success-50 dark:bg-success-500/10" : "bg-danger-50 dark:bg-danger-500/10"}`}
            >
              {isPositive ? (
                <TrendingUp size={20} className="text-success-600" />
              ) : (
                <TrendingDown size={20} className="text-danger-600" />
              )}
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                {t("portfolio.returnPct")}
              </p>
              <p
                className={`text-lg font-bold ${isPositive ? "text-success-700 dark:text-success-400" : "text-danger-700 dark:text-danger-400"}`}
              >
                {formatPercentage(totalGainLossPercent)}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Lista posizioni */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
          {t("portfolio.positionsCount", { count: positions.length })}
        </h2>
        {positions.map((position) => (
          <PositionCard
            key={position.id}
            position={position}
            onEdit={setPositionToEdit}
            onDelete={handleDeleteRequest}
          />
        ))}
      </div>

      {/* Edit Modal */}
      <EditPositionModal
        position={positionToEdit}
        onClose={() => setPositionToEdit(null)}
      />

      {/* Conferma eliminazione (modale custom, niente window.confirm) */}
      {positionToDelete && (
        <ConfirmDialog
          title={t("portfolio.deleteTitle")}
          message={t("portfolio.deleteText", {
            symbol: positionToDelete.symbol,
            company: positionToDelete.companyName,
          })}
          confirmLabel={t("common.delete")}
          cancelLabel={t("portfolio.cancel")}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setPositionToDelete(null)}
        />
      )}
    </div>
  );
};
