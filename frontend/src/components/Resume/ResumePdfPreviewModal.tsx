import React, { useEffect, useState } from 'react';
import { Download, ExternalLink, Loader2, Sparkles } from 'lucide-react';
import { resumeService } from '../../services';
import { useLanguageStore } from '../../store';
import type { ResumeResponse } from '../../types';
import { Avatar, Badge, Button, EmptyState, Modal, TabPanel, Tabs } from '../../ui';
import { ResumePdfPane } from './ResumeFileViewer';
import { useResumeFile } from './useResumeFile';
import { ResumeEducationList, ResumeProjectList, ResumeSkillGroups, ResumeStats } from './ResumeSections';

export interface ResumePdfPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  resumeId: number;
  candidateName?: string;
  candidateEmail?: string;
  initialResumeData?: ResumeResponse | null;
}

type PreviewTab = 'pdf' | 'ai';
const TAB_PREFIX = 'resume-preview';

/**
 * Xem CV của ứng viên (U6b), mở từ danh sách ứng viên của JD: tệp PDF + tóm tắt AI.
 * Dữ liệu AI tự tải theo resumeId nếu trang gọi không truyền sẵn.
 */
export const ResumePdfPreviewModal: React.FC<ResumePdfPreviewModalProps> = ({
  isOpen,
  onClose,
  resumeId,
  candidateName,
  candidateEmail,
  initialResumeData,
}) => {
  const { t } = useLanguageStore();
  const [fetched, setFetched] = useState<{ id: number; data: ResumeResponse | null } | null>(null);

  useEffect(() => {
    if (!isOpen || initialResumeData) return;
    let active = true;
    resumeService
      .getResumeById(resumeId)
      .then((res) => active && setFetched({ id: resumeId, data: res }))
      // Không bắt buộc: thiếu dữ liệu AI thì tab AI báo trống
      .catch(() => active && setFetched({ id: resumeId, data: null }));
    return () => {
      active = false;
    };
  }, [isOpen, resumeId, initialResumeData]);

  const resumeData = initialResumeData ?? (fetched?.id === resumeId ? fetched.data : null);
  const loadingData = !initialResumeData && fetched?.id !== resumeId;
  const name = candidateName || resumeData?.parsedData?.fullName || t.resumeView.candidateFallback;
  const email = candidateEmail || resumeData?.parsedData?.email;

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      size="xl"
      title={
        <span className="flex min-w-0 items-center gap-3">
          <Avatar name={name} />
          <span className="truncate">{name}</span>
        </span>
      }
      description={
        (email || resumeData?.originalFilename) && (
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {email && <span>{email}</span>}
            {resumeData?.originalFilename && (
              <Badge tone="neutral" className="max-w-56 truncate font-semibold">
                {resumeData.originalFilename}
              </Badge>
            )}
          </span>
        )
      }
    >
      <PreviewBody
        key={resumeId}
        resumeId={resumeId}
        name={name}
        resumeData={resumeData}
        loadingData={loadingData}
      />
    </Modal>
  );
};

function PreviewBody({ resumeId, name, resumeData, loadingData }: {
  resumeId: number;
  name: string;
  resumeData: ResumeResponse | null;
  loadingData: boolean;
}) {
  const { t } = useLanguageStore();
  const [tab, setTab] = useState<PreviewTab>('pdf');
  const file = useResumeFile(resumeId);
  const filename = resumeData?.originalFilename || `CV_${name}.pdf`;
  const parsed = resumeData?.parsedData;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          items={[
            { id: 'pdf', label: t.resumeView.tabPdf },
            { id: 'ai', label: t.resumeView.tabAi },
          ]}
          value={tab}
          onChange={setTab}
          ariaLabel={t.resumeView.sectionsLabel}
          idPrefix={TAB_PREFIX}
        />
        <div className="flex flex-wrap items-center gap-2">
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
          <ResumePdfPane file={file} filename={filename} title={t.resumeView.pdfFrameTitle.replace('{name}', name)} />
        )}
        {tab === 'ai' &&
          (loadingData ? (
            <div role="status" className="flex items-center justify-center gap-2 py-16 text-sm text-muted">
              <Loader2 className="size-5 animate-spin text-brand-700" aria-hidden="true" />
              {t.resumeView.loadingData}
            </div>
          ) : !parsed ? (
            <EmptyState
              icon={<Sparkles className="size-6" />}
              title={t.resumeView.noParsedData}
              description={t.resumeView.noParsedDataHint}
            />
          ) : (
            <>
              <ResumeStats data={parsed} showRoles />
              <ResumeSkillGroups skills={parsed.skills} withTitle />
              <ResumeProjectList items={parsed.projects} withTitle />
              <ResumeEducationList items={parsed.education} />
            </>
          ))}
      </TabPanel>
    </div>
  );
}

export default ResumePdfPreviewModal;
