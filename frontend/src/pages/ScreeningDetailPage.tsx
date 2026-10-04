import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  Users,
  Briefcase,
  FileCheck2,
  Clock,
  UploadCloud,
  CheckCircle2,
  Loader2,
  Search,
  X,
  FileText,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Sparkles,
  Save,
  RefreshCw,
  Award,
  Maximize2,
  GraduationCap,
  Code2,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
} from 'recharts';
import { toast } from 'sonner';
import { screeningService, taskService } from '../services';
import type {
  ScreeningResponse,
  ScreeningItemResponse,
  ScreeningDecision,
  ResumeResponse,
} from '../types';
import { Skeleton, EmptyState, Portal } from '../common';
import {
  ScoreCircle,
  ScoreBreakdownBars,
  SkillsComparisonColumns,
  AiExplanationCard,
} from '../components/Match';
import { ParsedResumeModal } from '../components/Resume';

const formatExperience = (years?: number | null) => {
  if (years == null) return 'Not specified';
  if (years === 0) return 'Fresher / Entry level';
  if (years < 1) {
    const months = Math.round(years * 12);
    return months <= 1 ? '1 Month' : `${months} Months`;
  }
  const rounded = Math.round(years * 10) / 10;
  return `${rounded} ${rounded === 1 ? 'Year' : 'Years'}`;
};

export const ScreeningDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const screeningId = id ? parseInt(id, 10) : 0;

  // Screening header & results state
  const [screening, setScreening] = useState<ScreeningResponse | null>(null);
  const [items, setItems] = useState<ScreeningItemResponse[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loadingScreening, setLoadingScreening] = useState(true);
  const [loadingItems, setLoadingItems] = useState(true);

  // Pagination & filter state
  const [page, setPage] = useState(1);
  const [pageSize] = useState(15);
  const [searchQuery, setSearchQuery] = useState('');
  const [decisionFilter, setDecisionFilter] = useState<ScreeningDecision | 'ALL'>('ALL');
  const [sortOption, setSortOption] = useState<'score_desc' | 'score_asc' | 'name_asc'>('score_desc');
  const [minScoreFilter, setMinScoreFilter] = useState<number | undefined>(undefined);

  // Batch Upload state
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [activeTaskId, setActiveTaskId] = useState<number | null>(null);
  const [taskStatus, setTaskStatus] = useState<string | null>(null);
  const [showUploadZone, setShowUploadZone] = useState(false);

  // Candidate Detail Drawer state
  const [selectedCandidate, setSelectedCandidate] = useState<ScreeningItemResponse | null>(null);
  const [drawerTab, setDrawerTab] = useState<'match' | 'cv'>('cv');
  const [cvSubTab, setCvSubTab] = useState<'experience' | 'projects' | 'education' | 'skills' | 'raw'>('experience');
  const [candidateNote, setCandidateNote] = useState('');
  const [isSavingNote, setIsSavingNote] = useState(false);

  // Fullscreen Resume Modal state
  const [isResumeModalOpen, setIsResumeModalOpen] = useState(false);

  // Fetch Screening info
  const fetchScreeningInfo = useCallback(async () => {
    if (!screeningId) return;
    try {
      const data = await screeningService.getScreeningById(screeningId);
      setScreening(data);
    } catch {
      toast.error('Failed to load screening campaign details');
    } finally {
      setLoadingScreening(false);
    }
  }, [screeningId]);

  // Fetch Screening results
  const fetchResults = useCallback(async () => {
    if (!screeningId) return;
    setLoadingItems(true);
    try {
      let sort = 'score';
      let direction: 'asc' | 'desc' = 'desc';

      if (sortOption === 'score_asc') {
        sort = 'score';
        direction = 'asc';
      } else if (sortOption === 'name_asc') {
        sort = 'candidateName';
        direction = 'asc';
      }

      const res = await screeningService.getScreeningResults(screeningId, {
        page,
        size: pageSize,
        sort,
        direction,
        decision: decisionFilter !== 'ALL' ? decisionFilter : undefined,
        minScore: minScoreFilter,
      });

      setItems(res.items || []);
      setTotalElements(res.totalElements || 0);
      setTotalPages(res.totalPages || 1);
    } catch {
      toast.error('Failed to load candidate results');
    } finally {
      setLoadingItems(false);
    }
  }, [screeningId, page, pageSize, sortOption, decisionFilter, minScoreFilter]);

  useEffect(() => {
    fetchScreeningInfo();
  }, [fetchScreeningInfo]);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  // Polling active background batch task
  useEffect(() => {
    if (!activeTaskId) return;

    const interval = setInterval(async () => {
      try {
        const task = await taskService.getTaskById(activeTaskId);
        setTaskStatus(task.status);

        if (task.status === 'DONE') {
          clearInterval(interval);
          setActiveTaskId(null);
          setIsUploading(false);
          toast.success('Batch processing and matching completed!');
          fetchScreeningInfo();
          fetchResults();
        } else if (task.status === 'FAILED') {
          clearInterval(interval);
          setActiveTaskId(null);
          setIsUploading(false);
          toast.error(task.errorMessage || 'Batch processing encountered errors');
          fetchScreeningInfo();
          fetchResults();
        }
      } catch {
        // Continue polling
      }
    }, 2500);

    return () => clearInterval(interval);
  }, [activeTaskId, fetchScreeningInfo, fetchResults]);

  // Filter items in memory by candidate name search
  const displayedItems = useMemo(() => {
    if (!searchQuery.trim()) return items;
    const q = searchQuery.toLowerCase().trim();
    return items.filter((item) => {
      const name = item.candidateName?.toLowerCase() || '';
      const email = item.candidateEmail?.toLowerCase() || '';
      const filename = item.originalFilename?.toLowerCase() || '';
      return name.includes(q) || email.includes(q) || filename.includes(q);
    });
  }, [items, searchQuery]);

  // Compute Score Distribution Histogram data
  const histogramData = useMemo(() => {
    const buckets = [
      { range: '0-49', label: 'Low (<50)', count: 0, color: '#f43f5e' },
      { range: '50-69', label: 'Fair (50-69)', count: 0, color: '#f59e0b' },
      { range: '70-79', label: 'Good (70-79)', count: 0, color: '#0ea5e9' },
      { range: '80-89', label: 'Very Good (80-89)', count: 0, color: '#10b981' },
      { range: '90-100', label: 'Top Tier (90+)', count: 0, color: '#1d522e' },
    ];

    items.forEach((item) => {
      if (item.score !== undefined && item.score !== null) {
        const s = item.score;
        if (s < 50) buckets[0].count++;
        else if (s < 70) buckets[1].count++;
        else if (s < 80) buckets[2].count++;
        else if (s < 90) buckets[3].count++;
        else buckets[4].count++;
      }
    });

    return buckets;
  }, [items]);

  // Aggregate score stats
  const scoreStats = useMemo(() => {
    const scores = items
      .map((i) => i.score)
      .filter((s): s is number => s !== undefined && s !== null);

    if (scores.length === 0) return { avg: 0, max: 0, min: 0 };
    const sum = scores.reduce((a, b) => a + b, 0);
    return {
      avg: Math.round(sum / scores.length),
      max: Math.max(...scores),
      min: Math.min(...scores),
    };
  }, [items]);

  // Handle Export CSV
  const handleExportCsv = async () => {
    try {
      toast.info('Generating CSV report...');
      const blob = await screeningService.exportScreeningCsv(screeningId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `screening-${screeningId}-results.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      toast.success('Downloaded CSV report successfully!');
    } catch {
      toast.error('Failed to export CSV report');
    }
  };

  // Handle File Input Selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selected = Array.from(e.target.files);
      if (selected.length + uploadFiles.length > 50) {
        toast.error('Maximum 50 CV files allowed per batch');
        return;
      }
      setUploadFiles((prev) => [...prev, ...selected]);
    }
  };

  // Remove file from staging
  const removeFile = (index: number) => {
    setUploadFiles((prev) => prev.filter((_, i) => i !== index));
  };

  // Submit batch upload
  const handleBatchUpload = async () => {
    if (uploadFiles.length === 0) {
      toast.error('Please select at least one CV file');
      return;
    }

    setIsUploading(true);
    try {
      toast.info(`Uploading ${uploadFiles.length} files...`);
      const res = await screeningService.uploadBatchResumes(screeningId, uploadFiles);

      toast.success(`Accepted ${res.acceptedFiles} files for async screening`);
      setUploadFiles([]);
      setShowUploadZone(false);

      if (res.batchTaskId) {
        setActiveTaskId(res.batchTaskId);
        setTaskStatus('RUNNING');
      } else {
        setIsUploading(false);
        fetchScreeningInfo();
        fetchResults();
      }
    } catch (err: unknown) {
      setIsUploading(false);
      const msg = err instanceof Error ? err.message : 'Batch upload failed';
      toast.error(msg);
    }
  };

  // Update candidate decision directly
  const handleUpdateDecision = async (
    candidateId: number,
    newDecision: ScreeningDecision
  ) => {
    try {
      const updated = await screeningService.updateItemDecision(
        screeningId,
        candidateId,
        { decision: newDecision }
      );

      setItems((prev) =>
        prev.map((item) => (item.id === candidateId ? { ...item, decision: updated.decision } : item))
      );

      if (selectedCandidate && selectedCandidate.id === candidateId) {
        setSelectedCandidate((prev) => (prev ? { ...prev, decision: updated.decision } : null));
      }

      fetchScreeningInfo();
      toast.success(`Candidate marked as ${newDecision}`);
    } catch {
      toast.error('Failed to update decision');
    }
  };

  // Save Recruiter Note
  const handleSaveNote = async () => {
    if (!selectedCandidate) return;
    setIsSavingNote(true);
    try {
      const updated = await screeningService.updateItemDecision(
        screeningId,
        selectedCandidate.id,
        { note: candidateNote }
      );

      setItems((prev) =>
        prev.map((item) => (item.id === selectedCandidate.id ? { ...item, note: updated.note } : item))
      );

      setSelectedCandidate((prev) => (prev ? { ...prev, note: updated.note } : null));
      toast.success('Note saved successfully');
    } catch {
      toast.error('Failed to save recruiter note');
    } finally {
      setIsSavingNote(false);
    }
  };

  // Open Drawer for a Candidate
  const openCandidateDrawer = (
    candidate: ScreeningItemResponse,
    defaultTab: 'match' | 'cv' = 'cv'
  ) => {
    setSelectedCandidate(candidate);
    setDrawerTab(defaultTab);
    setCvSubTab('experience');
    setCandidateNote(candidate.note || '');
  };

  // Modal data adapter for ParsedResumeModal
  const resumeModalData: ResumeResponse | null = useMemo(() => {
    if (!selectedCandidate) return null;
    return {
      id: selectedCandidate.resumeId,
      ownerId: 0,
      screeningId: selectedCandidate.screeningId,
      originalFilename: selectedCandidate.originalFilename || 'Resume.pdf',
      contentType: 'application/pdf',
      sizeBytes: 0,
      rawText: selectedCandidate.rawText,
      parsedData: selectedCandidate.parsedData,
      status: selectedCandidate.resumeStatus || 'READY',
      createdAt: selectedCandidate.createdAt,
    };
  }, [selectedCandidate]);

  const candidateData = selectedCandidate?.parsedData;

  return (
    <div className="space-y-6">
      {/* Top Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <Link
            to="/screenings"
            className="p-2 rounded-xl border border-emerald-100 bg-emerald-50/60 hover:bg-emerald-100/60 text-[#174726] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 truncate">
                {loadingScreening ? <Skeleton className="h-6 w-48 inline-block" /> : screening?.name}
              </h1>

              {screening && (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                    screening.status === 'COMPLETED'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border border-amber-200 animate-pulse'
                  }`}
                >
                  {screening.status === 'COMPLETED' ? (
                    <>
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Completed</span>
                    </>
                  ) : (
                    <>
                      <Clock className="w-3 h-3" />
                      <span>Processing Batch</span>
                    </>
                  )}
                </span>
              )}
            </div>

            <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
              <Briefcase className="w-3.5 h-3.5 text-slate-400" />
              <span>Target JD: <strong>{screening?.jdTitle}</strong></span>
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => {
              fetchScreeningInfo();
              fetchResults();
            }}
            title="Refresh results"
            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <button
            onClick={() => setShowUploadZone(!showUploadZone)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100/80 text-[#174726] border border-emerald-200 text-xs font-bold rounded-full transition-all cursor-pointer"
          >
            <UploadCloud className="w-4 h-4" />
            <span>Upload Batch CVs</span>
          </button>

          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1d522e] hover:bg-[#174726] text-white text-xs font-bold rounded-full shadow-sm hover:shadow transition-all cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Real-time Task Progress Alert */}
      {activeTaskId && (
        <div className="bg-[#c8eac2]/30 border border-[#1d522e]/30 rounded-2xl p-4 flex items-center justify-between gap-4 animate-in fade-in duration-200">
          <div className="flex items-center gap-3">
            <Loader2 className="w-5 h-5 animate-spin text-[#1d522e]" />
            <div>
              <p className="text-xs font-bold text-slate-900">
                Batch CV Analysis & Matching in Progress...
              </p>
              <p className="text-[11px] text-[#174726]">
                Extracting structured JSON, generating Vector embeddings, and computing deterministic scores.
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-white text-[#174726] text-[11px] font-bold border border-emerald-200 shadow-2xs">
            {taskStatus || 'RUNNING'}
          </span>
        </div>
      )}

      {/* Batch Upload Section (Expandable) */}
      {showUploadZone && (
        <div className="bg-white rounded-2xl border border-dashed border-[#1d522e]/40 p-5 md:p-6 shadow-xs space-y-4 animate-in slide-in-from-top-2 duration-150">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <UploadCloud className="w-5 h-5 text-[#1d522e]" />
              <h3 className="text-sm font-bold text-slate-900">
                Upload Batch CVs (20–50 Files)
              </h3>
            </div>
            <button
              onClick={() => setShowUploadZone(false)}
              className="text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            Drag and drop candidate CVs (PDF, DOCX format, up to 5MB each). Once submitted, the system will parse text, structure information, and rank applicants in the background.
          </p>

          {/* Dropzone container */}
          <div className="relative border-2 border-dashed border-slate-200 hover:border-[#1d522e] rounded-2xl p-6 text-center transition-colors bg-slate-50/50">
            <input
              type="file"
              multiple
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={handleFileChange}
              disabled={isUploading}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <UploadCloud className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-xs font-bold text-slate-700">
              Click or drag files here to upload
            </p>
            <p className="text-[11px] text-slate-400 mt-1">
              Supports .pdf, .docx (Max 50 files)
            </p>
          </div>

          {/* Staged files list */}
          {uploadFiles.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>Selected Files ({uploadFiles.length})</span>
                <button
                  type="button"
                  onClick={() => setUploadFiles([])}
                  className="text-rose-600 hover:underline cursor-pointer"
                >
                  Clear all
                </button>
              </div>

              <div className="max-h-36 overflow-y-auto space-y-1.5 p-2 bg-slate-50 rounded-xl border border-slate-200/70">
                {uploadFiles.map((file, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between px-2.5 py-1.5 bg-white rounded-lg border border-slate-200/60 text-xs shadow-2xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="w-3.5 h-3.5 text-[#1d522e] shrink-0" />
                      <span className="truncate text-slate-700 font-medium">
                        {file.name}
                      </span>
                      <span className="text-[10px] text-slate-400 shrink-0">
                        ({(file.size / 1024).toFixed(0)} KB)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFile(idx)}
                      className="text-slate-400 hover:text-rose-600 p-0.5 ml-2 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={handleBatchUpload}
                  disabled={isUploading}
                  className="inline-flex items-center gap-2 px-5 py-2 bg-[#1d522e] hover:bg-[#174726] text-white text-xs font-bold rounded-full shadow-sm hover:shadow transition-all disabled:opacity-50 cursor-pointer"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Submitting Batch...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Start Screening {uploadFiles.length} CVs</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* KPI Overview & Recharts Histogram */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* KPI Cards (Col 1) */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Total Applicants
            </span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-2xl font-black text-slate-900">
                {screening?.totalResumes || totalElements}
              </span>
              <Users className="w-4 h-4 text-slate-400" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Shortlisted
            </span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-2xl font-black text-emerald-700">
                {screening?.shortlistedCount || 0}
              </span>
              <FileCheck2 className="w-4 h-4 text-emerald-600" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Avg Match Score
            </span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-2xl font-black text-[#174726]">
                {scoreStats.avg > 0 ? `${scoreStats.avg}%` : 'N/A'}
              </span>
              <TrendingUp className="w-4 h-4 text-[#174726]" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex flex-col justify-between">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Top Score
            </span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-2xl font-black text-amber-600">
                {scoreStats.max > 0 ? `${scoreStats.max}%` : 'N/A'}
              </span>
              <Award className="w-4 h-4 text-amber-500" />
            </div>
          </div>
        </div>

        {/* Score Distribution Histogram (Cols 2 & 3) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-4 md:p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between pb-1 border-b border-slate-100">
            <div>
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Candidate Score Distribution
              </h3>
              <p className="text-[11px] text-slate-400">
                Aggregated applicant score breakdown across calibrated brackets
              </p>
            </div>
            <span className="text-[11px] font-semibold text-slate-500">
              {items.length} candidates plotted
            </span>
          </div>

          {items.length === 0 ? (
            <div className="h-36 flex items-center justify-center text-xs text-slate-400">
              No score data available yet. Upload CVs to see distribution.
            </div>
          ) : (
            <div className="h-40 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={histogramData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis
                    dataKey="range"
                    tick={{ fontSize: 10, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 10, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-slate-900 text-white px-2.5 py-1.5 rounded-lg text-xs shadow-lg">
                            <p className="font-bold">{data.label}</p>
                            <p className="text-[11px] text-slate-300">
                              Candidates: <strong>{data.count}</strong>
                            </p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="count" radius={[5, 5, 0, 0]}>
                    {histogramData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Candidate Ranking & Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {/* Controls Bar */}
        <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Decision Tabs */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100/80 rounded-xl overflow-x-auto">
            <button
              onClick={() => {
                setDecisionFilter('ALL');
                setPage(1);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer shrink-0 ${
                decisionFilter === 'ALL' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              All Applicants ({totalElements})
            </button>
            <button
              onClick={() => {
                setDecisionFilter('SHORTLISTED');
                setPage(1);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer shrink-0 ${
                decisionFilter === 'SHORTLISTED' ? 'bg-white text-emerald-800 shadow-xs font-bold' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Shortlisted
            </button>
            <button
              onClick={() => {
                setDecisionFilter('REJECTED');
                setPage(1);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer shrink-0 ${
                decisionFilter === 'REJECTED' ? 'bg-white text-rose-800 shadow-xs font-bold' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Rejected
            </button>
            <button
              onClick={() => {
                setDecisionFilter('PENDING');
                setPage(1);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer shrink-0 ${
                decisionFilter === 'PENDING' ? 'bg-white text-slate-800 shadow-xs font-bold' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Pending
            </button>
          </div>

          {/* Search & Sort Controls */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="relative flex-1 sm:w-52">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search candidate name or CV..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#1d522e]/20 focus:border-[#1d522e]"
              />
            </div>

            <select
              value={sortOption}
              onChange={(e) => {
                setSortOption(e.target.value as 'score_desc' | 'score_asc' | 'name_asc');
                setPage(1);
              }}
              className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#1d522e]/20 cursor-pointer"
            >
              <option value="score_desc">Score: High to Low</option>
              <option value="score_asc">Score: Low to High</option>
              <option value="name_asc">Candidate Name</option>
            </select>

            <select
              value={minScoreFilter !== undefined ? String(minScoreFilter) : ''}
              onChange={(e) => {
                setMinScoreFilter(e.target.value ? parseInt(e.target.value, 10) : undefined);
                setPage(1);
              }}
              className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#1d522e]/20 cursor-pointer"
            >
              <option value="">All Scores</option>
              <option value="80">Score &ge; 80 (High)</option>
              <option value="60">Score &ge; 60 (Fair+)</option>
              <option value="40">Score &ge; 40</option>
            </select>
          </div>
        </div>

        {/* Candidate Ranking Table */}
        {loadingItems ? (
          <div className="p-8 space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center justify-between gap-4">
                <Skeleton className="h-6 w-12" />
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-6 w-24" />
                <Skeleton className="h-6 w-32" />
              </div>
            ))}
          </div>
        ) : displayedItems.length === 0 ? (
          <div className="p-10">
            <EmptyState
              icon={<Users className="w-8 h-8 text-[#1d522e]" />}
              title="No Candidates Found"
              description="No candidates match your current filter criteria or none have been uploaded yet."
              actionText="Upload Candidate Batch"
              onAction={() => setShowUploadZone(true)}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs" style={{ minWidth: '780px' }}>
              <thead className="bg-slate-50/75 border-b border-slate-100 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-3 w-12 text-center">Rank</th>
                  <th className="py-3 px-3" style={{ minWidth: '180px' }}>Candidate</th>
                  <th className="py-3 px-3 text-center" style={{ minWidth: '100px' }}>Match Score</th>
                  <th className="py-3 px-3" style={{ minWidth: '160px' }}>Matched Key Skills</th>
                  <th className="py-3 px-3 text-center" style={{ minWidth: '140px' }}>Decision</th>
                  <th className="py-3 px-3 text-right" style={{ minWidth: '160px' }}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayedItems.map((candidate, idx) => {
                  const rank = (page - 1) * pageSize + idx + 1;
                  const score = candidate.score;

                  let scoreBadgeClass = 'bg-slate-100 text-slate-600 border-slate-200';
                  if (score !== undefined && score !== null) {
                    if (score >= 80) {
                      scoreBadgeClass = 'bg-emerald-50 text-emerald-800 border-emerald-200 font-black';
                    } else if (score >= 60) {
                      scoreBadgeClass = 'bg-amber-50 text-amber-800 border-amber-200 font-bold';
                    } else {
                      scoreBadgeClass = 'bg-rose-50 text-rose-800 border-rose-200 font-medium';
                    }
                  }

                  return (
                    <tr
                      key={candidate.id}
                      onClick={() => openCandidateDrawer(candidate, 'cv')}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                    >
                      {/* Rank badge */}
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-bold ${
                            rank === 1
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : rank === 2
                              ? 'bg-slate-200 text-slate-800'
                              : rank === 3
                              ? 'bg-amber-50 text-amber-800'
                              : 'text-slate-500'
                          }`}
                        >
                          {rank}
                        </span>
                      </td>

                      {/* Candidate info */}
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900 truncate max-w-[200px]">
                          {candidate.candidateName || 'Unnamed Candidate'}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate max-w-[200px]">
                          {candidate.candidateEmail || candidate.originalFilename}
                        </div>
                      </td>

                      {/* Match Score */}
                      <td className="py-3 px-3 text-center">
                        {score !== undefined && score !== null ? (
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs border whitespace-nowrap ${scoreBadgeClass}`}
                          >
                            {score} / 100
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">
                            Processing
                          </span>
                        )}
                      </td>

                      {/* Matched skills tags */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1 flex-wrap">
                          {candidate.matchedSkills && candidate.matchedSkills.length > 0 ? (
                            candidate.matchedSkills.slice(0, 3).map((skill, sIdx) => (
                              <span
                                key={sIdx}
                                className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-100 whitespace-nowrap"
                              >
                                {skill}
                              </span>
                            ))
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">
                              None
                            </span>
                          )}
                          {(candidate.matchedSkills?.length || 0) > 3 && (
                            <span className="text-[10px] text-slate-400">
                              +{(candidate.matchedSkills?.length || 0) - 3}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Decision Quick Switcher */}
                      <td
                        className="py-3 px-3 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg">
                          <button
                            type="button"
                            onClick={() => handleUpdateDecision(candidate.id, 'SHORTLISTED')}
                            title="Shortlist applicant"
                            className={`px-2 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                              candidate.decision === 'SHORTLISTED'
                                ? 'bg-emerald-600 text-white shadow-2xs'
                                : 'text-slate-500 hover:text-emerald-700'
                            }`}
                          >
                            Shortlist
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateDecision(candidate.id, 'REJECTED')}
                            title="Reject applicant"
                            className={`px-2 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                              candidate.decision === 'REJECTED'
                                ? 'bg-rose-600 text-white shadow-2xs'
                                : 'text-slate-500 hover:text-rose-700'
                            }`}
                          >
                            Reject
                          </button>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openCandidateDrawer(candidate, 'cv');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#174726] border border-emerald-200 font-bold text-[11px] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            View CV
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openCandidateDrawer(candidate, 'match');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-[#c8eac2]/40 hover:text-[#174726] text-slate-700 font-semibold text-[11px] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            AI Score
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              Showing {displayedItems.length} of {totalElements} applicants
            </span>

            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(p - 1, 1))}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <span className="font-semibold text-slate-800">
                Page {page} of {totalPages}
              </span>

              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Candidate Detail Modal - Horizontal Card (Thẻ chiều ngang, không mờ background) */}
      {selectedCandidate && (
        <Portal>
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 md:p-6 lg:p-8 sm:pl-[240px] md:pl-[270px] lg:pl-[280px] bg-slate-900/35 animate-in fade-in duration-150">
            <div
              className="absolute inset-0"
              onClick={() => setSelectedCandidate(null)}
            />

            <div className="relative w-full max-w-5xl xl:max-w-6xl max-h-[88vh] bg-white rounded-2xl md:rounded-3xl shadow-2xl border border-slate-200/90 z-10 flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
              {/* Modal Header */}
              <div className="p-5 md:px-7 md:py-4.5 border-b border-slate-100 bg-slate-50/80 shrink-0">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  {/* Left: Candidate Info */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h2 className="text-base md:text-lg font-bold text-slate-900 truncate leading-normal">
                        {selectedCandidate.candidateName || selectedCandidate.originalFilename}
                      </h2>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        selectedCandidate.decision === 'SHORTLISTED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : selectedCandidate.decision === 'REJECTED'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {selectedCandidate.decision}
                    </span>
                    {selectedCandidate.score !== undefined && selectedCandidate.score !== null && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#c8eac2] text-[#174726]">
                        {selectedCandidate.score}% Match
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 truncate mt-0.5">
                    {selectedCandidate.candidateEmail || 'No email specified'} • File: {selectedCandidate.originalFilename}
                  </p>
                </div>

                {/* Right: Actions (Fullscreen & Close) */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => setIsResumeModalOpen(true)}
                    title="Open Fullscreen View"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-slate-600 hover:text-[#174726] bg-white hover:bg-emerald-50 border border-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Fullscreen</span>
                  </button>
                  <button
                    onClick={() => setSelectedCandidate(null)}
                    title="Close"
                    className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-200/60 transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Sub-header Bar: Navigation Tabs & Recruiter Decision in one row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-3 pt-3 border-t border-slate-200/60">
                {/* Navigation Tabs */}
                <div className="flex items-center gap-1.5 p-1 bg-slate-200/60 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setDrawerTab('cv')}
                    className={`flex items-center gap-1.5 py-1.5 px-4 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      drawerTab === 'cv'
                        ? 'bg-white text-[#174726] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>CV Content</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDrawerTab('match')}
                    className={`flex items-center gap-1.5 py-1.5 px-4 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      drawerTab === 'match'
                        ? 'bg-white text-[#174726] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>AI Match Analysis</span>
                  </button>
                </div>

                {/* Recruiter Quick Decision */}
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider hidden sm:inline">
                    Decision:
                  </span>
                  <div className="inline-flex items-center p-0.5 bg-slate-200/60 rounded-xl">
                    <button
                      type="button"
                      onClick={() => handleUpdateDecision(selectedCandidate.id, 'SHORTLISTED')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        selectedCandidate.decision === 'SHORTLISTED'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-emerald-700'
                      }`}
                    >
                      Shortlist
                    </button>

                    <button
                      type="button"
                      onClick={() => handleUpdateDecision(selectedCandidate.id, 'REJECTED')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        selectedCandidate.decision === 'REJECTED'
                          ? 'bg-rose-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-rose-700'
                      }`}
                    >
                      Reject
                    </button>

                    <button
                      type="button"
                      onClick={() => handleUpdateDecision(selectedCandidate.id, 'PENDING')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        selectedCandidate.decision === 'PENDING'
                          ? 'bg-slate-700 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Reset
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Drawer Body (Scrollable) */}
            <div className="flex-1 overflow-y-auto p-5 md:p-6 space-y-5">
              {/* TAB 1: CV CONTENT */}
              {drawerTab === 'cv' && (
                <div className="space-y-4 animate-in fade-in duration-150">
                  {/* Profile Summary Card */}
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800">Profile Overview</span>
                      <button
                        onClick={() => setIsResumeModalOpen(true)}
                        className="text-[11px] text-[#174726] font-semibold hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Maximize2 className="w-3 h-3" />
                        <span>View Fullscreen</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-[10px] text-slate-400 font-semibold uppercase">Total Experience</span>
                        <p className="font-bold text-slate-800 mt-0.5">
                          {formatExperience(candidateData?.totalYearsExperience)}
                        </p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-[10px] text-slate-400 font-semibold uppercase">Education Level</span>
                        <p className="font-bold text-slate-800 mt-0.5">
                          {candidateData?.highestEducationLevel || 'Not specified'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* CV Sub Navigation Tabs */}
                  <div className="flex gap-1.5 p-1 bg-slate-100 rounded-xl overflow-x-auto text-xs font-semibold text-slate-600">
                    <button
                      type="button"
                      onClick={() => setCvSubTab('experience')}
                      className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                        cvSubTab === 'experience' ? 'bg-white text-[#174726] shadow-2xs font-bold' : 'hover:text-slate-900'
                      }`}
                    >
                      Experience ({candidateData?.experience?.length || 0})
                    </button>
                    <button
                      type="button"
                      onClick={() => setCvSubTab('projects')}
                      className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                        cvSubTab === 'projects' ? 'bg-white text-[#174726] shadow-2xs font-bold' : 'hover:text-slate-900'
                      }`}
                    >
                      Projects ({candidateData?.projects?.length || 0})
                    </button>
                    <button
                      type="button"
                      onClick={() => setCvSubTab('skills')}
                      className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                        cvSubTab === 'skills' ? 'bg-white text-[#174726] shadow-2xs font-bold' : 'hover:text-slate-900'
                      }`}
                    >
                      Skills
                    </button>
                    <button
                      type="button"
                      onClick={() => setCvSubTab('education')}
                      className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                        cvSubTab === 'education' ? 'bg-white text-[#174726] shadow-2xs font-bold' : 'hover:text-slate-900'
                      }`}
                    >
                      Education ({candidateData?.education?.length || 0})
                    </button>
                    <button
                      type="button"
                      onClick={() => setCvSubTab('raw')}
                      className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                        cvSubTab === 'raw' ? 'bg-white text-[#174726] shadow-2xs font-bold' : 'hover:text-slate-900'
                      }`}
                    >
                      Raw Text
                    </button>
                  </div>

                  {/* Work Experience Tab */}
                  {cvSubTab === 'experience' && (
                    <div className="space-y-3">
                      {!candidateData?.experience || candidateData.experience.length === 0 ? (
                        <p className="text-xs text-slate-400 italic py-4 text-center">No experience records extracted.</p>
                      ) : (
                        candidateData.experience.map((exp, idx) => (
                          <div key={idx} className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h4 className="text-xs font-bold text-slate-900">{exp.title || 'Position'}</h4>
                                <p className="text-[11px] font-semibold text-[#174726]">{exp.company || 'Company'}</p>
                              </div>
                              <span className="text-[10px] text-slate-400 font-medium px-2 py-0.5 rounded-md bg-slate-50 border border-slate-100 shrink-0">
                                {exp.startDate || ''} - {exp.endDate || 'Present'}
                              </span>
                            </div>

                            {exp.description && (
                              <p className="text-xs text-slate-600 leading-relaxed font-normal whitespace-pre-line">
                                {exp.description}
                              </p>
                            )}

                            {exp.technologies && exp.technologies.length > 0 && (
                              <div className="flex flex-wrap gap-1 pt-1">
                                {exp.technologies.map((t, tIdx) => (
                                  <span key={tIdx} className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 text-[#174726] border border-emerald-100">
                                    {t}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {/* Projects Tab */}
                  {cvSubTab === 'projects' && (
                    <div className="space-y-3">
                      {!candidateData?.projects || candidateData.projects.length === 0 ? (
                        <p className="text-xs text-slate-400 italic py-4 text-center">No project records extracted.</p>
                      ) : (
                        candidateData.projects.map((proj, idx) => (
                          <div key={idx} className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-2">
                            <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                              <Code2 className="w-3.5 h-3.5 text-[#174726]" />
                              <span>{proj.name}</span>
                            </h4>

                            {proj.description && (
                              <p className="text-xs text-slate-600 leading-relaxed">
                                {proj.description}
                              </p>
                            )}

                            {proj.technologies && proj.technologies.length > 0 && (
                              <div className="flex flex-wrap gap-1 pt-1">
                                {proj.technologies.map((t, tIdx) => (
                                  <span key={tIdx} className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 text-[#174726] border border-emerald-100">
                                    {t}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {/* Skills Tab */}
                  {cvSubTab === 'skills' && (
                    <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs space-y-3">
                      {candidateData?.skills?.languages && candidateData.skills.languages.length > 0 && (
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Languages</span>
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            {candidateData.skills.languages.map((s, idx) => (
                              <span key={idx} className="px-2 py-0.5 rounded-lg text-xs font-semibold bg-emerald-50 text-[#174726] border border-emerald-200">
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {candidateData?.skills?.frameworks && candidateData.skills.frameworks.length > 0 && (
                        <div className="pt-2 border-t border-slate-100">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Frameworks & Libraries</span>
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            {candidateData.skills.frameworks.map((s, idx) => (
                              <span key={idx} className="px-2 py-0.5 rounded-lg text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200">
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {candidateData?.skills?.databases && candidateData.skills.databases.length > 0 && (
                        <div className="pt-2 border-t border-slate-100">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Databases</span>
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            {candidateData.skills.databases.map((s, idx) => (
                              <span key={idx} className="px-2 py-0.5 rounded-lg text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200">
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {candidateData?.skills?.tools && candidateData.skills.tools.length > 0 && (
                        <div className="pt-2 border-t border-slate-100">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Tools & DevOps</span>
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            {candidateData.skills.tools.map((s, idx) => (
                              <span key={idx} className="px-2 py-0.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Education Tab */}
                  {cvSubTab === 'education' && (
                    <div className="space-y-3">
                      {!candidateData?.education || candidateData.education.length === 0 ? (
                        <p className="text-xs text-slate-400 italic py-4 text-center">No education records extracted.</p>
                      ) : (
                        candidateData.education.map((edu, idx) => (
                          <div key={idx} className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-1">
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                                <GraduationCap className="w-4 h-4 text-[#174726]" />
                                <span>{edu.school || 'University'}</span>
                              </h4>
                              {(edu.startYear || edu.endYear) && (
                                <span className="text-[10px] text-slate-400 px-2 py-0.5 rounded-md bg-slate-50">
                                  {edu.startYear || ''} - {edu.endYear || ''}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-600 font-medium">
                              {edu.degree || ''} {edu.major ? `• ${edu.major}` : ''}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {/* Raw Text Tab */}
                  {cvSubTab === 'raw' && (
                    <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-2">
                      <div className="flex items-center justify-between pb-1 border-b border-slate-100">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Raw Extracted Resume Text</span>
                        <button
                          onClick={() => {
                            if (selectedCandidate.rawText) {
                              navigator.clipboard.writeText(selectedCandidate.rawText);
                              toast.success('Copied raw CV text to clipboard');
                            }
                          }}
                          className="text-[11px] text-[#174726] font-semibold hover:underline"
                        >
                          Copy Text
                        </button>
                      </div>
                      <div className="max-h-80 overflow-y-auto p-3 rounded-xl bg-slate-50 text-[11px] text-slate-700 font-mono whitespace-pre-wrap leading-relaxed border border-slate-200/60">
                        {selectedCandidate.rawText || 'No raw text available.'}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: MATCH ANALYSIS */}
              {drawerTab === 'match' && (
                <div className="space-y-5 animate-in fade-in duration-150">
                  {/* Match Score & 4 Components Breakdown */}
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-5">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                      <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                        Score Breakdown & Calibration
                      </h3>
                      <span className="text-[11px] text-slate-400">
                        Deterministic 4-component calculation
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-6 items-center">
                      <div className="shrink-0 flex justify-center">
                        <ScoreCircle
                          score={selectedCandidate.score || 0}
                          size={120}
                          strokeWidth={8}
                        />
                      </div>

                      <div className="flex-1 w-full">
                        <ScoreBreakdownBars
                          breakdown={selectedCandidate.breakdown?.scoreBreakdown}
                          weightsUsed={selectedCandidate.breakdown?.weightsUsed}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Skills Comparison (Matched, Partial, Missing) */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Technical Skills Alignment
                    </h3>
                    <SkillsComparisonColumns
                      matchedSkills={selectedCandidate.matchedSkills || []}
                      partialSkills={selectedCandidate.partialSkills || []}
                      missingSkills={selectedCandidate.missingSkills || []}
                    />
                  </div>

                  {/* AI Assessment & Summary */}
                  {selectedCandidate.summary && (
                    <div className="space-y-2">
                      <AiExplanationCard
                        explanation={{
                          summary: selectedCandidate.summary,
                          suggestions: [],
                        }}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Recruiter Evaluation Note Card (Always visible at bottom) */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-[#174726]" />
                    <span>Recruiter Evaluation Notes</span>
                  </label>
                  <button
                    type="button"
                    disabled={isSavingNote}
                    onClick={handleSaveNote}
                    className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#1d522e] hover:bg-[#174726] text-white text-[11px] font-bold rounded-lg shadow-2xs transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {isSavingNote ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
                    <span>Save Note</span>
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={candidateNote}
                  onChange={(e) => setCandidateNote(e.target.value)}
                  placeholder="Enter evaluation remarks, interview questions, salary expectations..."
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#1d522e]/20 focus:border-[#1d522e] placeholder:text-slate-400"
                />
              </div>
            </div>
          </div>
        </div>
      </Portal>
      )}

      {/* Fullscreen Parsed Resume Modal */}
      <ParsedResumeModal
        isOpen={isResumeModalOpen}
        resume={resumeModalData}
        onClose={() => setIsResumeModalOpen(false)}
      />
    </div>
  );
};

export default ScreeningDetailPage;
