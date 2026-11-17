import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  UploadCloud,
  Sparkles,
  Trash2,
  Eye,
  CheckCircle2,
  Clock,
  AlertCircle,
  Briefcase,
  GraduationCap,
} from 'lucide-react';
import { toast } from 'sonner';
import { resumeService } from '../services';
import type { ResumeResponse } from '../types';
import { EmptyState, CardSkeleton, ConfirmModal } from '../common';
import { ResumeUploadModal, ParsedResumeModal } from '../components/Resume';
import { TOAST_MESSAGES } from '../constants';
import { useLanguageStore } from '../store';
import { formatYearsExperience } from '../utils';

export const MyResumePage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useLanguageStore();
  const [resumes, setResumes] = useState<ResumeResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modals
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [selectedResume, setSelectedResume] = useState<ResumeResponse | null>(null);
  const [modalDefaultTab, setModalDefaultTab] = useState<'pdf' | 'profile'>('pdf');
  const [deleteResumeId, setDeleteResumeId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchResumes = async () => {
    try {
      const data = await resumeService.getMyResumes();
      setResumes(data);
    } catch (err: any) {
      toast.error(err.message || 'Failed to load resumes');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchResumes();
  }, []);

  const handleDeleteConfirm = async () => {
    if (!deleteResumeId) return;
    setIsDeleting(true);
    try {
      await resumeService.deleteResume(deleteResumeId);
      toast.success(TOAST_MESSAGES.DELETE_SUCCESS);
      setResumes((prev) => prev.filter((r) => r.id !== deleteResumeId));
      setDeleteResumeId(null);
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete resume');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {t.resumes.title}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {t.resumes.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsUploadOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#184e36] hover:bg-[#123e2b] text-white text-xs font-bold rounded-full shadow-sm hover:shadow transition-all cursor-pointer"
          >
            <UploadCloud className="w-4 h-4 text-white" />
            <span>{t.resumes.uploadResume}</span>
          </button>

          <button
            onClick={() => navigate('/new-match')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#184e36] hover:bg-[#123e2b] text-white text-xs font-bold rounded-full shadow-sm hover:shadow transition-all cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#facc15]" />
            <span>{t.resumes.newMatch}</span>
          </button>
        </div>
      </div>

      {/* Loading Skeleton */}
      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      )}

      {/* Resumes Grid (2-column layout matching green.png) */}
      {!isLoading && resumes.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6">
          {resumes.map((resume, index) => {
            const data = resume.parsedData;
            const isReady = resume.status === 'READY';
            const isProcessing = resume.status === 'PROCESSING' || resume.status === 'UPLOADED';
            const isFailed = resume.status === 'FAILED';

            // Gather all skills for a comprehensive preview
            const allSkills = [
              ...(data?.skills?.languages || []),
              ...(data?.skills?.frameworks || []),
              ...(data?.skills?.databases || []),
              ...(data?.skills?.tools || []),
            ];

            return (
              <div
                key={resume.id}
                className={`bg-white rounded-[22px] border p-5 md:p-6 shadow-xs hover:shadow-[0_8px_25px_rgba(20,60,35,0.05)] transition-all flex flex-col justify-between space-y-4 ${
                  index === 1
                    ? 'border-emerald-300 hover:border-emerald-400'
                    : 'border-slate-200/80 hover:border-emerald-300'
                }`}
              >
                {/* Top Info */}
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-2xl bg-[#e8f7ef] border border-[#d1f2e1] text-[#1c9c5d] flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5 text-[#1c9c5d]" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-xs md:text-sm font-bold text-slate-800 uppercase tracking-wide truncate" title={resume.originalFilename}>
                          {data?.fullName || resume.originalFilename.replace(/\.[^/.]+$/, '')}
                        </h3>
                        <p className="text-[10px] text-slate-400 font-medium">
                          {(resume.sizeBytes / 1024).toFixed(1)} KB • {new Date(resume.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    {/* Status Badge */}
                    <span
                      className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1 shrink-0 ${
                        isReady
                          ? 'bg-[#e8f7ef] text-[#1c9c5d] border border-[#b8ecd0]'
                          : isProcessing
                          ? 'bg-amber-50 text-amber-700 border border-amber-200 animate-pulse'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      {isReady && <CheckCircle2 className="w-3 h-3 text-[#1c9c5d]" />}
                      {isProcessing && <Clock className="w-3 h-3" />}
                      {isFailed && <AlertCircle className="w-3 h-3" />}
                      <span>
                        {isReady
                          ? t.resumes.statusReady
                          : isFailed
                          ? t.resumes.statusFailed
                          : t.resumes.statusProcessing}
                      </span>
                    </span>
                  </div>

                  {/* Highlights */}
                  {data && (
                    <div className="space-y-2 pt-1 text-xs text-slate-600">
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 font-medium">
                        <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                        <span>{formatYearsExperience(data.totalYearsExperience)} {t.resumes.yrsExperience}</span>
                        <span>•</span>
                        <GraduationCap className="w-3.5 h-3.5 text-slate-400" />
                        <span>{(data.highestEducationLevel || 'BACHELOR').toUpperCase()}</span>
                      </div>

                      {/* Top Skills Preview */}
                      {allSkills.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {allSkills.slice(0, 4).map((s, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 text-[10px] font-medium"
                            >
                              {s}
                            </span>
                          ))}
                          {allSkills.length > 4 && (
                            <span className="px-1.5 py-0.5 rounded-md text-[10px] text-slate-400 font-medium">
                              +{allSkills.length - 4}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Bottom Actions */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <button
                    onClick={() => {
                      setModalDefaultTab('pdf');
                      setSelectedResume(resume);
                    }}
                    disabled={!isReady}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-[#174726] border border-emerald-200 hover:border-emerald-300 transition-colors cursor-pointer whitespace-nowrap shadow-2xs disabled:opacity-40"
                    title={t.resumes.viewExtractedCv}
                  >
                    <Eye className="w-3.5 h-3.5 text-[#184e36]" />
                    <span>{t.resumes.viewExtractedCv}</span>
                  </button>

                  <div className="flex items-center gap-1">
                    {isReady && (
                      <button
                        onClick={() => navigate('/new-match', { state: { resumeId: resume.id } })}
                        title={t.resumes.matchThisResume}
                        className="p-1.5 text-amber-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4 text-amber-500" />
                      </button>
                    )}

                    <button
                      onClick={() => setDeleteResumeId(resume.id)}
                      title={t.resumes.deleteResume}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && resumes.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-8 shadow-xs">
          <EmptyState
            icon={<FileText className="w-8 h-8 text-[#184e36]" />}
            title={t.resumes.noResumesTitle}
            description={t.resumes.noResumesDesc}
            actionText={t.resumes.uploadFirstResume}
            onAction={() => setIsUploadOpen(true)}
          />
        </div>
      )}

      {/* Upload Modal */}
      <ResumeUploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onSuccess={() => fetchResumes()}
        existingResumes={resumes}
      />

      {/* View Parsed Data Modal */}
      <ParsedResumeModal
        isOpen={!!selectedResume}
        resume={selectedResume}
        onClose={() => setSelectedResume(null)}
        defaultTab={modalDefaultTab}
        onDelete={(id) => setDeleteResumeId(id)}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteResumeId !== null}
        title={t.resumes.deleteModalTitle}
        message={t.resumes.deleteModalMessage}
        confirmText={t.resumes.deleteConfirm}
        isDanger={true}
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteResumeId(null)}
      />
    </div>
  );
};

export default MyResumePage;
