import { useState } from 'react';
import { App, Button, Modal, Table } from 'antd';
import { HardDrive, Play } from 'lucide-react';
import { deletePastMealPlans, loadPastMealPlans, toDateKey } from '../../services/mealPlans';
import { useToast } from '../common/toast/ToastProvider';
import { useI18n } from '../../i18n';

type ArchiveRow = {
  key: string;
  label: string;
  count: number;
};

export default function StorageCard() {
  const { t } = useI18n();
  const { modal, message } = App.useApp();
  const { toast } = useToast();
  const [reviewOpen, setReviewOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<ArchiveRow[]>([]);

  const openReview = async () => {
    try {
      setLoading(true);
      const todayKey = toDateKey(new Date());
      const past = await loadPastMealPlans(todayKey);
      setRows([
        {
          key: 'past-meal-plans',
          label: t('settings.storage.optimize.pastMealPlans'),
          count: past.length,
        },
      ]);
      setReviewOpen(true);
    } catch (err) {
      message.error(err instanceof Error ? err.message : t('settings.storage.optimize.loadFailed'));
    } finally {
      setLoading(false);
    }
  };

  const handleStart = () => {
    modal.confirm({
      title: t('settings.storage.optimize.confirmTitle'),
      content: t('settings.storage.optimize.confirmContent'),
      okText: t('common.proceed'),
      cancelText: t('common.cancel'),
      centered: true,
      onOk: async () => {
        await openReview();
      },
    });
  };

  const handleProceed = async () => {
    try {
      setLoading(true);
      const todayKey = toDateKey(new Date());
      const deleted = await deletePastMealPlans(todayKey);
      setReviewOpen(false);
      toast.success(deleted > 0 ? t('settings.storage.optimize.cleared').replace('{count}', String(deleted)) : t('settings.storage.optimize.nothingToClear'));
    } catch (err) {
      message.error(err instanceof Error ? err.message : t('settings.storage.optimize.failed'));
    } finally {
      setLoading(false);
    }
  };

  const total = rows.reduce((sum, r) => sum + r.count, 0);

  return (
    <div className="divide-y divide-rasoi-ink/10 dark:divide-white/[0.07]">
      <div className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <HardDrive size={16} className="shrink-0 text-rasoi-ink/55 dark:text-white/55" />
            <label className="block text-sm font-medium text-rasoi-ink/85 dark:text-white/85">{t('settings.storage.optimize.title')}</label>
          </div>
          <p className="mt-0.5 pl-6 text-xs leading-5 text-rasoi-ink/55 dark:text-white/50">{t('settings.storage.optimize.description')}</p>
        </div>
        <Button icon={<Play size={14} />} onClick={handleStart} loading={loading && !reviewOpen}>
          {t('settings.storage.optimize.start')}
        </Button>
      </div>

      <Modal
        open={reviewOpen}
        title={t('settings.storage.optimize.reviewTitle')}
        onCancel={() => setReviewOpen(false)}
        footer={[
          <Button key="cancel" onClick={() => setReviewOpen(false)}>{t('common.cancel')}</Button>,
          <Button key="proceed" type="primary" onClick={() => void handleProceed()} loading={loading} disabled={total === 0}>
            {t('common.proceed')}
          </Button>,
        ]}
        centered
        destroyOnClose
      >
        <div className="py-2">
          <Table<ArchiveRow>
            pagination={false}
            size="small"
            dataSource={rows}
            columns={[
              {
                title: t('settings.storage.optimize.data'),
                dataIndex: 'label',
                key: 'label',
              },
              {
                title: t('settings.storage.optimize.count'),
                key: 'count',
                render: (_, row) => t('settings.storage.optimize.days').replace('{count}', String(row.count)),
                align: 'right',
              },
            ]}
          />
          <p className="mt-3 text-xs text-rasoi-ink/55 dark:text-white/50">
            {t('settings.storage.optimize.reviewNote')}
          </p>
        </div>
      </Modal>
    </div>
  );
}
