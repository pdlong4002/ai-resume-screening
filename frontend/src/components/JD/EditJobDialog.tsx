import React, { useState } from 'react';
import { toast } from 'sonner';
import { jdService } from '../../services';
import type { JdPostingDetails, JdResponse } from '../../types';
import { useLanguageStore } from '../../store';
import { Button, Input, Modal } from '../../ui';
import { JobPostingFields } from './JobPostingFields';
import { salaryRangeInvalid } from './jobPosting';

const apiMessage = (err: unknown) => (err as { response?: { data?: { message?: string } } }).response?.data?.message;

export interface EditJobDialogProps {
  jd: JdResponse | null;
  /** Vừa tạo xong: hiện dòng "Đã tạo" trong hộp thoại (toast sẽ nằm dưới nền mờ). */
  justCreated?: boolean;
  onClose: () => void;
  onSaved: (jd: JdResponse) => void;
}

/** N36 (G137): sửa tiêu đề + thông tin tin; nội dung JD giữ nguyên. Gợi ý AI lấy từ parsedData. */
export const EditJobDialog: React.FC<EditJobDialogProps> = ({ jd, ...rest }) =>
  jd ? <EditForm key={jd.id} jd={jd} {...rest} /> : null;

const EditForm: React.FC<Omit<EditJobDialogProps, 'jd'> & { jd: JdResponse }> = ({ jd, justCreated, onClose, onSaved }) => {
  const { t } = useLanguageStore();
  const tp = t.jobPosting;
  const [title, setTitle] = useState(jd.title);
  const [posting, setPosting] = useState<JdPostingDetails>({ ...jd.posting, headcount: jd.posting?.headcount ?? jd.headcount });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (salaryRangeInvalid(posting)) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await jdService.updateJobDescription(jd.id, { title: title.trim(), posting });
      onSaved(updated);
      onClose();
      toast.success(tp.saved);
    } catch (err: unknown) {
      setError(apiMessage(err) || tp.saveFailed);
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={() => !saving && onClose()}
      size="lg"
      title={tp.editTitle}
      description={tp.editLead}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            {t.ui.cancel}
          </Button>
          <Button type="submit" form="edit-jd-form" loading={saving} disabled={salaryRangeInvalid(posting)}>
            {tp.save}
          </Button>
        </>
      }
    >
      <form id="edit-jd-form" onSubmit={submit} className="flex flex-col gap-4">
        {justCreated && (
          <p role="status" className="rounded-control bg-brand-50 px-3 py-2.5 text-sm text-ink-soft">
            {t.jobOpenings.created}
          </p>
        )}
        <fieldset disabled={saving} className="flex flex-col gap-4">
          <Input label={tp.titleLabel} required maxLength={255} value={title} onChange={(e) => setTitle(e.target.value)} />
          <JobPostingFields
            value={posting}
            onChange={setPosting}
            savedDeadline={jd.posting?.applicationDeadline}
            suggestions={{ location: jd.parsedData?.location, workMode: jd.parsedData?.workMode }}
          />
        </fieldset>
        {error && (
          <p role="alert" className="rounded-control bg-danger-50 px-3 py-2.5 text-sm text-danger-700">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
};

export default EditJobDialog;
