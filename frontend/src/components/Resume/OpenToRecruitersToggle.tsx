import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { resumeService } from '../../services';
import type { ResumeResponse } from '../../types';
import { useLanguageStore } from '../../store';

/** N28: công tắc "Công khai cho nhà tuyển dụng" trên thẻ CV (checkbox gốc: dùng được bằng bàn phím, trình đọc màn hình). */
export const OpenToRecruitersToggle: React.FC<{ resume: ResumeResponse }> = ({ resume }) => {
  const to = useLanguageStore().t.openToRecruiters;
  const queryClient = useQueryClient();
  const [checked, setChecked] = useState(!!resume.openToRecruiters);
  const update = useMutation({
    mutationFn: (open: boolean) => resumeService.setOpenToRecruiters(resume.id, open),
    onSuccess: (r) => {
      setChecked(!!r.openToRecruiters);
      queryClient.invalidateQueries({ queryKey: ['resumes', 'me'] });
    },
    onError: () => setChecked(!!resume.openToRecruiters),
  });
  const id = `open-to-recruiters-${resume.id}`;

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-ink">
        <input
          id={id}
          type="checkbox"
          className="size-4 accent-brand-700"
          checked={checked}
          disabled={update.isPending}
          aria-describedby={`${id}-hint`}
          onChange={(e) => {
            setChecked(e.target.checked);
            update.mutate(e.target.checked);
          }}
        />
        {to.label}
      </label>
      <p id={`${id}-hint`} className="text-xs text-muted">
        {update.isError ? <span className="text-danger-600">{to.error}</span> : to.hint}
      </p>
    </div>
  );
};

export default OpenToRecruitersToggle;
