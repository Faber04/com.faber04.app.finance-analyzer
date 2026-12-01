import React, { useState, useEffect } from "react";
import { Check, X } from "lucide-react";
import { Button, Input, Modal, Select } from "@/components/common";
import { useAppStore } from "@/store";
import { useTranslation } from "@/i18n";
import { PortfolioPosition } from "@/types";

const SECTOR_KEYS = [
  "technology",
  "health",
  "financials",
  "energy",
  "consumer",
  "industrials",
  "communication",
  "realestate",
  "utilities",
  "materials",
  "other",
] as const;

interface EditPositionModalProps {
  position: PortfolioPosition | null;
  onClose: () => void;
}

export const EditPositionModal: React.FC<EditPositionModalProps> = ({
  position,
  onClose,
}) => {
  const { updatePosition } = useAppStore();
  const { t } = useTranslation();

  const [form, setForm] = useState({
    shares: "",
    avgCostPerShare: "",
    currentPrice: "",
    sector: "",
    notes: "",
  });
  const [errors, setErrors] = useState<Partial<typeof form>>({});

  // Popola il form quando arriva la position
  useEffect(() => {
    if (position) {
      setForm({
        shares: String(position.shares),
        avgCostPerShare: String(position.avgCostPerShare),
        currentPrice: String(position.currentPrice),
        sector: position.sector ?? "",
        notes: position.notes ?? "",
      });
      setErrors({});
    }
  }, [position]);

  if (!position) return null;

  const handleChange =
    (field: keyof typeof form) =>
    (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >,
    ) => {
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
      if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }));
    };

  const validate = (): boolean => {
    const newErrors: Partial<typeof form> = {};
    if (!form.shares || Number(form.shares) <= 0)
      newErrors.shares = t("portfolio.errSharesShort");
    if (!form.avgCostPerShare || Number(form.avgCostPerShare) <= 0)
      newErrors.avgCostPerShare = t("portfolio.errAvgCostShort");
    if (!form.currentPrice || Number(form.currentPrice) <= 0)
      newErrors.currentPrice = t("portfolio.errPriceShort");
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = () => {
    if (!validate()) return;
    updatePosition(position.id, {
      shares: Number(form.shares),
      avgCostPerShare: Number(form.avgCostPerShare),
      currentPrice: Number(form.currentPrice),
      sector: form.sector || undefined,
      notes: form.notes.trim() || undefined,
    });
    onClose();
  };

  // Modal comune (unico pannello modale): titolo ancorato in alto, pulsanti Salva/Annulla
  // ancorati in basso nel footer, campi nel body scrollabile.
  return (
    <Modal
      open={Boolean(position)}
      onClose={onClose}
      title={t("portfolio.editModalTitle")}
      subtitle={`${position.symbol} — ${position.companyName}`}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} type="button" icon={<X className="w-4 h-4" />} iconOnlyOnMobile>
            {t("portfolio.cancel")}
          </Button>
          <Button onClick={handleSave} type="button" icon={<Check className="w-4 h-4" />} iconOnlyOnMobile>
            {t("portfolio.saveChanges")}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            label={t("portfolio.editShares")}
            type="number"
            min="0.001"
            step="0.001"
            value={form.shares}
            onChange={handleChange("shares")}
            error={errors.shares}
          />
          <Input
            label={t("portfolio.editAvgCost")}
            type="number"
            min="0.01"
            step="0.01"
            value={form.avgCostPerShare}
            onChange={handleChange("avgCostPerShare")}
            error={errors.avgCostPerShare}
          />
          <Input
            label={t("portfolio.editCurrentPrice")}
            type="number"
            min="0.01"
            step="0.01"
            value={form.currentPrice}
            onChange={handleChange("currentPrice")}
            error={errors.currentPrice}
            helperText={t("portfolio.editPriceHelper")}
          />
        </div>

        <Select
          label={t("portfolio.sectorLabel")}
          value={form.sector}
          onChange={handleChange("sector")}
        >
          <option value="">{t("portfolio.sectorSelect")}</option>
          {SECTOR_KEYS.map((key) => (
            <option key={key} value={key}>
              {t(`sector.${key}`)}
            </option>
          ))}
        </Select>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            {t("portfolio.notes")}
          </label>
          <textarea
            value={form.notes}
            onChange={handleChange("notes")}
            rows={3}
            className="w-full min-w-0 px-4 py-2 border border-gray-500 dark:border-gray-500 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
          />
        </div>
      </div>
    </Modal>
  );
};
