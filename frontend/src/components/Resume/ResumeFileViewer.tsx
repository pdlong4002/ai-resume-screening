import { AlertCircle, Download, ExternalLink, Loader2 } from 'lucide-react';
import type { ResumeFile } from './useResumeFile';
import { useLanguageStore } from '../../store';
import { Button, EmptyState } from '../../ui';

/** Khung xem PDF trong modal: đang tải / lỗi (kèm nút mở tab mới, tải xuống) / iframe. */
export function ResumePdfPane({ file, title, filename }: { file: ResumeFile; title: string; filename: string }) {
  const { t } = useLanguageStore();

  if (file.loading) {
    return (
      <div role="status" className="flex h-[65vh] flex-col items-center justify-center gap-3 text-sm text-muted">
        <Loader2 className="size-6 animate-spin text-brand-700" aria-hidden="true" />
        {t.resumeView.loadingPdf}
      </div>
    );
  }

  if (file.failed || !file.url) {
    return (
      <EmptyState
        className="h-[65vh]"
        icon={<AlertCircle className="size-6" />}
        title={t.resumeView.pdfErrorTitle}
        description={t.resumeView.pdfErrorMessage}
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="secondary" leftIcon={<ExternalLink className="size-4" aria-hidden="true" />} onClick={file.openInNewTab}>
              {t.resumeView.openInNewTab}
            </Button>
            <Button leftIcon={<Download className="size-4" aria-hidden="true" />} onClick={() => file.download(filename)}>
              {t.resumeView.download}
            </Button>
          </div>
        }
      />
    );
  }

  return (
    <iframe
      src={`${file.url}#toolbar=1&navpanes=0`}
      title={title}
      className="h-[65vh] w-full rounded-control border border-line bg-surface-muted"
    />
  );
}
