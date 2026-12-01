import type { IJournalEntry } from '@/types';
import React, { useState } from 'react';
import { Button } from '@/components/common';
import { 
  JournalList, 
  JournalEntryForm 
} from '@/components/modules/journal';
import { useAppStore } from '@/store';
import { useTranslation } from '@/i18n';
import { Plus } from 'lucide-react';

export const JournalPage: React.FC = () => {
  const [showAddForm, setShowAddForm] = useState(false);
  const { addJournalEntry } = useAppStore();
  const { t } = useTranslation();

  const handleAddEntry = (data: Omit<IJournalEntry, 'id'>) => {
    addJournalEntry(data);
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">{t('journal.title')}</h1>
          <p className="text-gray-600 dark:text-gray-400">
            {t('journal.subtitle')}
          </p>
        </div>
        <Button
          onClick={() => setShowAddForm(!showAddForm)}
          icon={<Plus className="w-4 h-4" />}
          iconOnlyOnMobile
          aria-label={showAddForm ? t('journal.hideForm') : t('journal.newEntry')}
        >
          {showAddForm ? t('journal.hideForm') : t('journal.newEntry')}
        </Button>
      </div>

      {showAddForm && (
        <div className="mb-8">
          <JournalEntryForm 
            onSubmit={handleAddEntry} 
            onCancel={() => setShowAddForm(false)} 
          />
        </div>
      )}

      <JournalList onAddEntry={() => setShowAddForm(true)} />
    </div>
  );
};

