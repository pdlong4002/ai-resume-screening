import React, { useState } from 'react';
import { Download, ExternalLink, Trash2 } from 'lucide-react';
import type { ResumeResponse } from '../../types';
import { useLanguageStore } from '../../store';
import { Avatar, Badge, Button, Modal, TabPanel, Tabs } from '../../ui';
import { ResumePdfPane } from './ResumeFileViewer';
import { useResumeFile } from './useResumeFile';
import {
  ResumeEducationList,
  ResumeExperienceList,
  ResumeProjectList,
  ResumeSkillGroups,
  ResumeStats,
} from './ResumeSections';

type ParsedTab = 'pdf' | 'profile' | 'skills' | 'experience' | 'projects';

export interface ParsedResumeModalProps {
  isOpen: boolean;
  resume: ResumeResponse | null;
  onClose: () => void;
  /**
   * Bấm "Xóa CV": modal chỉ báo lên trang gọi. Trang tự đóng modal và hỏi xác nhận
   * (trong hộp thoại đang mở không toast được, xem quy ước Modal).
   */
  onDelete?: (resumeId: number) => void;
  defaultTab?: ParsedTab;
}

const TAB_PREFIX = 'parsed-resume';

/** Modal CV đã phân tích (U6b): tệp PDF + dữ liệu AI bóc tách, chia theo tab. */
export const ParsedResumeModal: React.FC<ParsedResumeModalProps> = ({
  isOpen,
  resume,
  onClose,
  onDelete,
  defaultTab = 'pdf',
}) => {
  const { t } = useLanguageStore();
  const data = resume?.parsedData;
  const name = data?.fullName || resume?.originalFilename || t.resumeView.candidateFallback;

  return (
    <Modal
      open={isOpen && resume !== null}
      onClose={onClose}
      size="xl"
      title={
        <span className="flex min-w-0 items-center gap-3">
          <Avatar name={data?.fullName} />
          <span className="truncate">{name}</span>
        </span>
      }
      description={
        resume && (
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>{data?.email || t.resumeView.noEmail}</span>
            <Badge tone="neutral" className="max-w-56 truncate font-semibold">
              {resume.originalFilename}
            </Badge>
          </span>
        )
      }
    >
      {/* Mount lại theo CV: mở CV khác là tab và file mới */}
      {resume && <ParsedResumeBody key={resume.id} resume={resume} defaultTab={defaultTab} onDelete={onDelete} />}
    </Modal>
  );
};

function ParsedResumeBody({ resume, defaultTab, onDelete }: {
  resume: ResumeResponse;
  defaultTab: ParsedTab;
  onDelete?: (resumeId: number) => void;
}) {
  const { t } = useLanguageStore();
  const [tab, setTab] = useState<ParsedTab>(defaultTab);
  const file = useResumeFile(resume.id);
  const data = resume.parsedData;
  const filename = resume.originalFilename || 'CV.pdf';

  const tabs = [
    { id: 'pdf' as const, label: t.resumeView.tabPdf },
    { id: 'profile' as const, label: t.resumeView.tabOverview },
    { id: 'skills' as const, label: t.resumeView.tabSkills },
    { id: 'experience' as const, label: t.resumeView.tabExperience, count: data?.experience?.length ?? 0 },
    { id: 'projects' as const, label: t.resumeView.tabProjects, count: data?.projects?.length ?? 0 },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs items={tabs} value={tab} onChange={setTab} ariaLabel={t.resumeView.sectionsLabel} idPrefix={TAB_PREFIX} />
        <div className="flex flex-wrap items-center gap-2">
          {onDelete && (
            <Button
              variant="ghost"
              size="sm"
              className="text-danger-700 hover:bg-danger-50"
              leftIcon={<Trash2 className="size-4" aria-hidden="true" />}
              onClick={() => onDelete(resume.id)}
            >
              {t.resumeView.deleteCv}
            </Button>
          )}
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<ExternalLink className="size-4" aria-hidden="true" />}
            onClick={file.openInNewTab}
          >
            {t.resumeView.openInNewTab}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Download className="size-4" aria-hidden="true" />}
            onClick={() => file.download(filename)}
          >
            {t.resumeView.download}
          </Button>
        </div>
      </div>

      <TabPanel tab={tab} idPrefix={TAB_PREFIX} className="flex flex-col gap-6">
        {tab === 'pdf' && (
          <ResumePdfPane
            file={file}
            filename={filename}
            title={t.resumeView.pdfFrameTitle.replace('{name}', data?.fullName || filename)}
          />
        )}
        {tab === 'profile' && (
          <>
            <ResumeStats data={data} />
            <ResumeEducationList items={data?.education} />
          </>
        )}
        {tab === 'skills' && <ResumeSkillGroups skills={data?.skills} />}
        {tab === 'experience' && <ResumeExperienceList items={data?.experience} />}
        {tab === 'projects' && <ResumeProjectList items={data?.projects} />}
      </TabPanel>
    </div>
  );
}

export default ParsedResumeModal;
