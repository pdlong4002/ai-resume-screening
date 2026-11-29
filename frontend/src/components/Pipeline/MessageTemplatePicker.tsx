import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { messageTemplateService } from '../../services';
import type { MessageTemplateKind } from '../../types';
import { useAuthStore, useLanguageStore } from '../../store';
import { Select } from '../../ui';
import { fillTemplate, MESSAGE_TEMPLATES_KEY } from './pipelineUtils';

export interface MessageTemplatePickerProps {
  kind: MessageTemplateKind;
  candidateName?: string | null;
  jobTitle?: string | null;
  onPick: (text: string) => void;
}

/** N38 (G142): chọn mẫu tin nhắn (mẫu có sẵn + mẫu đã lưu) để điền vào ô lời nhắn; người gửi vẫn sửa được. */
export const MessageTemplatePicker: React.FC<MessageTemplatePickerProps> = ({ kind, candidateName, jobTitle, onPick }) => {
  const tm = useLanguageStore().t.messageTemplates;
  const company = useAuthStore().user?.company;
  const query = useQuery({ queryKey: MESSAGE_TEMPLATES_KEY, queryFn: () => messageTemplateService.list(), staleTime: 60_000 });
  const saved = (query.data ?? []).filter((m) => m.kind === kind);
  const bodies = new Map<string, string>([['builtin', tm.defaults[kind]], ...saved.map((m) => [String(m.id), m.body] as [string, string])]);

  return (
    <div className="flex flex-wrap items-end gap-2">
      <Select
        label={tm.pick}
        containerClassName="min-w-52 flex-1"
        placeholder={tm.pickPlaceholder}
        value=""
        onChange={(e) => {
          const body = bodies.get(e.target.value);
          if (body) onPick(fillTemplate(body, { ten: candidateName, vi_tri: jobTitle, cong_ty: company }));
        }}
        options={[
          { value: 'builtin', label: `${tm.builtIn}: ${tm.kinds[kind]}` },
          ...saved.map((m) => ({ value: String(m.id), label: m.name })),
        ]}
      />
      <Link to="/settings?tab=templates" className="pb-2.5 text-sm font-semibold text-brand-700 hover:underline">
        {tm.manage}
      </Link>
    </div>
  );
};

export default MessageTemplatePicker;
