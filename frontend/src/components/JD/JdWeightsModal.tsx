import React, { useState } from 'react';
import { toast } from 'sonner';
import { jdService } from '../../services';
import type { JdResponse, JdWeights } from '../../types';
import { useLanguageStore } from '../../store';
import { Button, Input, Modal } from '../../ui';

// shortcut: chép từ screenly.matching.weights (application.yml); đổi cấu hình backend thì sửa cả ở đây.
const DEFAULT_WEIGHTS: JdWeights = { skill: 45, semantic: 25, experience: 20, education: 10 };
const KEYS: (keyof JdWeights)[] = ['skill', 'semantic', 'experience', 'education'];

export interface JdWeightsModalProps {
  jd: JdResponse | null;
  onClose: () => void;
  onSaved: (jd: JdResponse) => void;
}

/** N3 (G80): chỉnh trọng số chấm điểm riêng của một tin; tổng phải đúng 100 (backend cũng kiểm tra). */
export const JdWeightsModal: React.FC<JdWeightsModalProps> = ({ jd, onClose, onSaved }) => {
  return jd ? <WeightsForm key={jd.id} jd={jd} onClose={onClose} onSaved={onSaved} /> : null;
};

const WeightsForm: React.FC<{ jd: JdResponse; onClose: () => void; onSaved: (jd: JdResponse) => void }> = ({
  jd,
  onClose,
  onSaved,
}) => {
  const tw = useLanguageStore().t.jdWeights;
  const [values, setValues] = useState<JdWeights>(jd.weights ?? DEFAULT_WEIGHTS);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const total = KEYS.reduce((sum, k) => sum + (Number.isFinite(values[k]) ? values[k] : 0), 0);
  const valid = total === 100 && KEYS.every((k) => Number.isInteger(values[k]) && values[k] >= 0 && values[k] <= 100);

  const save = async (weights: JdWeights | null) => {
    setSaving(true);
    setError(null);
    try {
      const updated = await jdService.updateJdWeights(jd.id, weights);
      onSaved(updated);
      onClose();
      toast.success(tw.saved);
    } catch {
      // Hộp thoại đang mở: báo lỗi tại chỗ, toast sẽ nằm dưới nền mờ
      setError(tw.error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={tw.title}
      description={`${jd.title} · ${tw.description}`}
      footer={
        <>
          <Button variant="ghost" onClick={() => save(null)} disabled={saving}>
            {tw.useDefault}
          </Button>
          <Button onClick={() => save(values)} loading={saving} disabled={!valid}>
            {tw.save}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        {KEYS.map((k) => (
          <Input
            key={k}
            type="number"
            inputMode="numeric"
            min={0}
            max={100}
            step={1}
            label={`${tw[k]} (%)`}
            value={Number.isFinite(values[k]) ? values[k] : ''}
            onChange={(e) => setValues((v) => ({ ...v, [k]: e.target.value === '' ? NaN : Number(e.target.value) }))}
          />
        ))}
      </div>
      <p className={total === 100 ? 'mt-3 text-sm font-semibold text-ink' : 'mt-3 text-sm font-semibold text-danger-600'} aria-live="polite">
        {tw.total.replace('{total}', String(total))}
        {total !== 100 && ` · ${tw.mustBe100}`}
      </p>
      {error && <p className="mt-2 text-sm text-danger-600">{error}</p>}
    </Modal>
  );
};

export default JdWeightsModal;
