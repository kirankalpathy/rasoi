import { useState } from 'react';
import { App, Button, Modal, Table } from 'antd';
import { HardDrive, Play } from 'lucide-react';
import { deletePastMealPlans, loadPastMealPlans, toDateKey } from '../../services/mealPlans';
import { useToast } from '../common/toast/ToastProvider';

type ArchiveRow = {
  key: string;
  label: string;
  count: number;
};

export default function StorageCard() {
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
          label: 'Past Meal Plans',
          count: past.length,
        },
      ]);
      setReviewOpen(true);
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Could not load archive data.');
    } finally {
      setLoading(false);
    }
  };

  const handleStart = () => {
    modal.confirm({
      title: 'Optimize storage?',
      content: 'Are you sure you want to optimize storage of Rasoi by clearing archive data?',
      okText: 'Proceed',
      cancelText: 'Cancel',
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
      toast.success(deleted > 0 ? `Cleared ${deleted} past meal plan day(s).` : 'No past meal plans to clear.');
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Could not optimize storage.');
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
            <label className="block text-sm font-medium text-rasoi-ink/85 dark:text-white/85">Optimize Storage</label>
          </div>
          <p className="mt-0.5 pl-6 text-xs leading-5 text-rasoi-ink/55 dark:text-white/50">Clearing archive data</p>
        </div>
        <Button icon={<Play size={14} />} onClick={handleStart} loading={loading && !reviewOpen}>
          Start
        </Button>
      </div>

      <Modal
        open={reviewOpen}
        title="Optimize Storage"
        onCancel={() => setReviewOpen(false)}
        footer={[
          <Button key="cancel" onClick={() => setReviewOpen(false)}>Cancel</Button>,
          <Button key="proceed" type="primary" onClick={() => void handleProceed()} loading={loading} disabled={total === 0}>
            Proceed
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
                title: 'Data',
                dataIndex: 'label',
                key: 'label',
              },
              {
                title: 'Count',
                key: 'count',
                render: (_, row) => `${row.count} day(s)`,
                align: 'right',
              },
            ]}
          />
          <p className="mt-3 text-xs text-rasoi-ink/55 dark:text-white/50">
            This will remove past meal plan records from storage.
          </p>
        </div>
      </Modal>
    </div>
  );
}
