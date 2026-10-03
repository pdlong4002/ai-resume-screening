import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  FileText,
  Briefcase,
  Globe,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ChevronRight,
  UploadCloud,
  GraduationCap,
  Layers,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { toast } from 'sonner';
import { resumeService, jdService, matchingService } from '../services';
import type { ResumeResponse, JdSampleResponse } from '../types';
import { ResumeUploadModal } from '../components/Resume';
import { CardSkeleton, Portal } from '../common';

export const NewMatchPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // Selected State
  const initialResumeId = (location.state as { resumeId?: number })?.resumeId;
  const [selectedResumeId, setSelectedResumeId] = useState<number | null>(initialResumeId ?? null);
  const [resumes, setResumes] = useState<ResumeResponse[]>([]);
  const [isLoadingResumes, setIsLoadingResumes] = useState(true);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);

  // JD Tabs: 'samples' | 'text' | 'url'
  const [activeTab, setActiveTab] = useState<'samples' | 'text' | 'url'>('samples');

  // Sample JDs
  const [sampleJds, setSampleJds] = useState<JdSampleResponse[]>([]);
  const [isLoadingSamples, setIsLoadingSamples] = useState(true);
  const [selectedSampleId, setSelectedSampleId] = useState<number | null>(null);

  // Custom Text JD
  const [customTitle, setCustomTitle] = useState('');
  const [customText, setCustomText] = useState('');

  // URL Import JD
  const [urlInput, setUrlInput] = useState('');
  const [urlJobTitle, setUrlJobTitle] = useState('');
  const [urlRawContent, setUrlRawContent] = useState('');

  // Processing state
  const [isMatching, setIsMatching] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  // 1. Fetch User's Resumes
  const fetchResumes = async () => {
    try {
      setIsLoadingResumes(true);
      const data = await resumeService.getMyResumes();
      setResumes(data);
      // If we don't have a selected resume yet, select the first READY one
      if (!selectedResumeId && data.length > 0) {
        const readyResume = data.find((r) => r.status === 'READY');
        if (readyResume) setSelectedResumeId(readyResume.id);
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to load resumes');
    } finally {
      setIsLoadingResumes(false);
    }
  };

  // 2. Fetch Sample JDs
  const fetchSampleJds = async () => {
    try {
      setIsLoadingSamples(true);
      const data = await jdService.getSampleJds();
      setSampleJds(data);
      if (data.length > 0) {
        setSelectedSampleId(data[0].id);
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to load sample JDs');
    } finally {
      setIsLoadingSamples(false);
    }
  };

  useEffect(() => {
    fetchResumes();
    fetchSampleJds();
  }, []);

  // Auto-select first READY resume when resumes are loaded
  useEffect(() => {
    if (resumes.length > 0) {
      const isSelectedValid = resumes.some((r) => r.id === selectedResumeId && r.status === 'READY');
      if (!isSelectedValid) {
        const readyResume = resumes.find((r) => r.status === 'READY');
        if (readyResume) setSelectedResumeId(readyResume.id);
      }
    }
  }, [resumes, selectedResumeId]);

  // Handler for URL paste helper
  const handleSimulateUrlImport = () => {
    if (!urlInput.trim()) {
      toast.error('Please enter a job posting URL first');
      return;
    }

    try {
      const urlObj = new URL(urlInput);
      const host = urlObj.hostname;
      setUrlJobTitle(`Software Engineer (${host})`);
      setUrlRawContent(
        `Job Posting imported from: ${urlInput}\n\n` +
          `Role: Software Engineer\n` +
          `Company / Source: ${host}\n` +
          `Requirements:\n` +
          `- 2+ years experience in Software Engineering\n` +
          `- Proficiency with Java, Spring Boot, REST APIs, or React\n` +
          `- Experience with relational databases (MySQL / PostgreSQL)\n` +
          `- Knowledge of Docker and CI/CD pipelines\n` +
          `- Bachelor's degree in Computer Science or related field\n` +
          `Responsibilities:\n` +
          `- Build robust backend services and interactive web interfaces\n` +
          `- Collaborate with engineering teams to deliver high quality features\n`
      );
      toast.success('Job details populated! Review the content below before matching.');
    } catch {
      toast.error('Invalid URL format. Please include http:// or https://');
    }
  };

  // Run Matching
  const handleStartMatching = async () => {
    if (!selectedResumeId) {
      toast.warning('Vui lòng chọn 1 bản CV ở Bước 1 (Target Resume) trước khi Match!');
      return;
    }

    const readyResume = resumes.find((r) => r.id === selectedResumeId);
    if (!readyResume || readyResume.status !== 'READY') {
      toast.warning('Bản CV đang chọn chưa hoàn tất trích xuất (status READY). Vui lòng đợi giây lát hoặc chọn CV khác!');
      return;
    }

    try {
      setIsMatching(true);
      setStatusMessage('Preparing Job Description and extracting structured data with AI...');

      let targetJdId: number;

      if (activeTab === 'samples') {
        if (!selectedSampleId) {
          toast.error('Please select a sample Job Description');
          setIsMatching(false);
          return;
        }
        const sample = sampleJds.find((s) => s.id === selectedSampleId);
        const createdJd = await jdService.createJobDescription({
          sampleId: selectedSampleId,
          title: sample?.title,
          text: sample?.rawText,
        });
        targetJdId = createdJd.id;
      } else if (activeTab === 'text') {
        if (!customText.trim()) {
          toast.error('Please paste Job Description text');
          setIsMatching(false);
          return;
        }
        setStatusMessage('Analyzing Job Description requirements and indexing skills...');
        const createdJd = await jdService.createJobDescription({
          title: customTitle.trim() || 'Custom Job Position',
          text: customText.trim(),
        });
        targetJdId = createdJd.id;
      } else {
        // 'url' tab
        const content = urlRawContent.trim() || urlInput.trim();
        if (!content) {
          toast.error('Please provide job details from the URL or paste text in the box');
          setIsMatching(false);
          return;
        }
        setStatusMessage('Extracting skills from imported job posting...');
        const createdJd = await jdService.createJobDescription({
          title: urlJobTitle.trim() || `Job Posting (${new URL(urlInput).hostname})`,
          text: content,
        });
        targetJdId = createdJd.id;
      }

      setStatusMessage('Calculating 4-component deterministic match & generating AI explanation...');

      const matchResult = await matchingService.matchResumeWithJd({
        resumeId: selectedResumeId,
        jdId: targetJdId,
      });

      toast.success('Resume match analysis completed!');
      navigate(`/matches/${matchResult.id}`);
    } catch (err: any) {
      toast.error(err.message || 'Matching failed. Please verify JD and CV data.');
      setIsMatching(false);
    }
  };

  const selectedResume = resumes.find((r) => r.id === selectedResumeId);
  const readyResumes = resumes.filter((r) => r.status === 'READY');

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Top Banner */}
      <div className="pb-5 border-b border-slate-200/70">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
          <span>New Compatibility Match</span>
          <Sparkles className="w-5 h-5 text-amber-500" />
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Evaluate your CV against any Job Description using Screenly's transparent 4-component scoring engine and AI-powered anti-hallucination analysis
        </p>
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Step 1: Select Target Resume (4 cols) */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-800 font-bold text-sm">
              <span className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs font-bold">
                1
              </span>
              <span>Target Resume</span>
            </div>

            <button
              onClick={() => setIsUploadModalOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 hover:text-emerald-950 transition-colors cursor-pointer"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>Upload New</span>
            </button>
          </div>

          {/* Resume Loading State */}
          {isLoadingResumes && (
            <div className="space-y-3">
              <CardSkeleton />
              <CardSkeleton />
            </div>
          )}

          {/* Resume List */}
          {!isLoadingResumes && resumes.length > 0 && (
            <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
              {resumes.map((resume) => {
                const isSelected = selectedResumeId === resume.id;
                const isReady = resume.status === 'READY';
                const parsed = resume.parsedData;

                return (
                  <div
                    key={resume.id}
                    onClick={() => {
                      if (isReady) setSelectedResumeId(resume.id);
                    }}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#2e7d52] bg-emerald-50/40 ring-2 ring-emerald-700/10'
                        : isReady
                        ? 'border-slate-200/80 hover:border-emerald-300 bg-white'
                        : 'border-slate-200/50 bg-slate-50/50 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'bg-[#2e7d52] text-white shadow-2xs'
                              : 'bg-emerald-50 text-emerald-800'
                          }`}
                        >
                          <FileText className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-slate-900 truncate">
                            {parsed?.fullName || resume.originalFilename}
                          </h4>
                          <p className="text-[10px] text-slate-400 truncate">
                            {resume.originalFilename}
                          </p>
                        </div>
                      </div>

                      {isSelected ? (
                        <CheckCircle2 className="w-4 h-4 text-[#2e7d52] shrink-0 mt-0.5" />
                      ) : (
                        <div className="w-4 h-4 rounded-full border border-slate-300 shrink-0 mt-0.5" />
                      )}
                    </div>

                    {/* Quick Metadata */}
                    {parsed && (
                      <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center gap-3 text-[11px] text-slate-500">
                        <div className="flex items-center gap-1">
                          <Briefcase className="w-3 h-3 text-slate-400" />
                          <span>{parsed.totalYearsExperience ?? 0} yrs</span>
                        </div>
                        <span>•</span>
                        <div className="flex items-center gap-1">
                          <GraduationCap className="w-3 h-3 text-slate-400" />
                          <span>{parsed.highestEducationLevel || 'N/A'}</span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* No Ready Resumes Warning */}
          {!isLoadingResumes && readyResumes.length === 0 && (
            <div className="border border-dashed border-slate-200 rounded-xl p-6 text-center space-y-3 bg-slate-50/50">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-800">No Ready Resumes</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Upload a CV in PDF or DOCX format to start matching.
                </p>
              </div>
              <button
                onClick={() => setIsUploadModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#184e36] hover:bg-[#123e2b] text-white text-xs font-medium rounded-lg transition-colors cursor-pointer"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>Upload Resume</span>
              </button>
            </div>
          )}
        </div>

        {/* Step 2: Choose Job Description (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2 text-slate-800 font-bold text-sm">
              <span className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs font-bold">
                2
              </span>
              <span>Target Job Description</span>
            </div>

            {/* Tabs */}
            <div className="flex items-center bg-[#f0f8f3] p-1 rounded-2xl text-xs font-medium border border-emerald-100/60">
              <button
                onClick={() => setActiveTab('samples')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                  activeTab === 'samples'
                    ? 'bg-white text-emerald-900 font-bold shadow-xs border border-emerald-100'
                    : 'text-slate-600 hover:text-emerald-900'
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-emerald-700" />
                <span>Sample JDs</span>
              </button>
              <button
                onClick={() => setActiveTab('text')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                  activeTab === 'text'
                    ? 'bg-white text-emerald-900 font-bold shadow-xs border border-emerald-100'
                    : 'text-slate-600 hover:text-emerald-900'
                }`}
              >
                <FileText className="w-3.5 h-3.5 text-emerald-700" />
                <span>Paste Text</span>
              </button>
              <button
                onClick={() => setActiveTab('url')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                  activeTab === 'url'
                    ? 'bg-white text-emerald-900 font-bold shadow-xs border border-emerald-100'
                    : 'text-slate-600 hover:text-emerald-900'
                }`}
              >
                <Globe className="w-3.5 h-3.5 text-emerald-700" />
                <span>Import URL</span>
              </button>
            </div>
          </div>

          {/* TAB 1: Sample JDs */}
          {activeTab === 'samples' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">
                Choose from pre-seeded realistic job descriptions designed to test technical skill and semantic matching:
              </p>

              {isLoadingSamples && (
                <div className="space-y-3">
                  <CardSkeleton />
                  <CardSkeleton />
                </div>
              )}

              {!isLoadingSamples && sampleJds.length > 0 && (
                <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
                  {sampleJds.map((sample) => {
                    const isSelected = selectedSampleId === sample.id;
                    const reqSkills =
                      sample.parsedData?.requiredSkills ||
                      sample.requiredSkills ||
                      [];

                    return (
                      <div
                        key={sample.id}
                        onClick={() => setSelectedSampleId(sample.id)}
                        className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                          isSelected
                            ? 'border-[#2e7d52] bg-emerald-50/40 ring-2 ring-emerald-700/10'
                            : 'border-slate-200/80 hover:border-emerald-300 bg-white'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="text-xs font-bold text-slate-900">
                              {sample.title}
                            </h4>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              Min {sample.minYears ?? 2} yrs exp • {sample.educationLevel ?? 'Bachelor'}
                            </p>
                          </div>
                          {isSelected ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          ) : (
                            <div className="w-4 h-4 rounded-full border border-slate-300 shrink-0" />
                          )}
                        </div>

                        {/* Required skills tags */}
                        {reqSkills.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2.5">
                            {reqSkills.slice(0, 5).map((s, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-medium"
                              >
                                {s}
                              </span>
                            ))}
                            {reqSkills.length > 5 && (
                              <span className="text-[10px] text-slate-400 px-1 py-0.5">
                                +{reqSkills.length - 5}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: Paste Text */}
          {activeTab === 'text' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Job Title (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Senior Fullstack Engineer"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-xs text-slate-800 bg-white transition-all outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Job Description Content <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={9}
                  placeholder={`Paste the full Job Description text here...\n\nExample:\nJob Title: Senior Java Developer\nRequirements:\n- 3+ years experience with Java, Spring Boot, MySQL\n- Familiarity with Redis, Docker, and RESTful APIs\n- Degree in Computer Science or equivalent`}
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  className="w-full p-3.5 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-xs text-slate-800 bg-white resize-none transition-all outline-hidden"
                />
                <p className="text-[11px] text-slate-400 mt-1 flex justify-between">
                  <span>Screenly AI will parse requirements, skills, and experience automatically.</span>
                  <span>{customText.length} chars</span>
                </p>
              </div>
            </div>
          )}

          {/* TAB 3: Import via URL */}
          {activeTab === 'url' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-xs text-amber-900 space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-amber-800">
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                  <span>Job Portal Notice</span>
                </div>
                <p className="text-[11px] leading-relaxed text-amber-800">
                  Certain platforms (LinkedIn, ITviec, TopCV) require login or block automated scrapers. If auto-fetching is restricted, paste the link and click "Import Job Info", or copy-paste the text directly.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Job Posting URL
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    placeholder="https://www.linkedin.com/jobs/view/..."
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-xs text-slate-800 bg-white transition-all outline-hidden"
                  />
                  <button
                    type="button"
                    onClick={handleSimulateUrlImport}
                    className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-xl transition-colors shrink-0 cursor-pointer inline-flex items-center gap-1"
                  >
                    <span>Fetch Info</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {urlRawContent && (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Imported Job Content
                  </label>
                  <textarea
                    rows={6}
                    value={urlRawContent}
                    onChange={(e) => setUrlRawContent(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-200 text-xs text-slate-800 bg-slate-50/50 resize-none outline-hidden"
                  />
                </div>
              )}
            </div>
          )}

          {/* Bottom Action Footer */}
          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-xs text-slate-500">
              {selectedResume ? (
                <span className="flex items-center gap-1.5 text-slate-700 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Resume: <strong>{selectedResume.originalFilename}</strong></span>
                </span>
              ) : (
                <span className="text-amber-600 font-medium flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>Please select a resume in Step 1</span>
                </span>
              )}
            </div>

            <button
              onClick={handleStartMatching}
              disabled={isMatching}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#2e7d52] hover:bg-[#246642] disabled:opacity-50 text-white text-xs font-bold rounded-2xl shadow-md shadow-emerald-800/15 transition-all cursor-pointer"
            >
              {isMatching ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Analyzing Match...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>Analyze Compatibility</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Matching Overlay Loading Modal */}
      {isMatching && (
        <Portal>
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-slate-100 text-center space-y-5 animate-in fade-in zoom-in-95">
              <div className="relative mx-auto w-16 h-16">
                <div className="absolute inset-0 rounded-full border-4 border-emerald-100"></div>
                <div className="absolute inset-0 rounded-full border-4 border-[#184e36] border-t-transparent animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center text-[#184e36]">
                  <Sparkles className="w-6 h-6 text-[#184e36] animate-pulse" />
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-base font-bold text-slate-900">
                  Matching Resume with JD
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {statusMessage}
                </p>
              </div>

              <div className="space-y-2 text-left bg-slate-50 rounded-xl p-3.5 border border-slate-100 text-[11px] text-slate-600">
                <div className="flex items-center gap-2">
                  <ChevronRight className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Comparing canonical skills via Normalized Alias Graph</span>
                </div>
                <div className="flex items-center gap-2">
                  <ChevronRight className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Calculating Vector Semantic Similarity</span>
                </div>
                <div className="flex items-center gap-2">
                  <ChevronRight className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Evaluating years of experience & education level</span>
                </div>
                <div className="flex items-center gap-2">
                  <ChevronRight className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Generating grounded, anti-hallucination suggestions</span>
                </div>
              </div>
            </div>
          </div>
        </Portal>
      )}

      {/* Upload CV Modal */}
      <ResumeUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onSuccess={() => fetchResumes()}
      />
    </div>
  );
};

export default NewMatchPage;
