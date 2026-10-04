import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Briefcase,
  Sparkles,
  FileText,
  CheckCircle2,
  Loader2,
  FolderOpen,
} from 'lucide-react';
import { toast } from 'sonner';
import { jdService, screeningService } from '../services';
import type { JdSampleResponse, JdResponse } from '../types';

export const NewScreeningPage: React.FC = () => {
  const navigate = useNavigate();

  const [campaignName, setCampaignName] = useState('');
  const [activeTab, setActiveTab] = useState<'sample' | 'existing' | 'custom'>('sample');

  // Sample JDs state
  const [sampleJds, setSampleJds] = useState<JdSampleResponse[]>([]);
  const [selectedSampleId, setSelectedSampleId] = useState<number | null>(null);

  // Existing JDs state
  const [existingJds, setExistingJds] = useState<JdResponse[]>([]);
  const [selectedExistingId, setSelectedExistingId] = useState<number | null>(null);

  // Custom JD state
  const [customTitle, setCustomTitle] = useState('');
  const [customText, setCustomText] = useState('');

  const [loadingInitial, setLoadingInitial] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoadingInitial(true);
      try {
        const [samples, myJds] = await Promise.all([
          jdService.getSampleJds().catch(() => []),
          jdService.getMyJobDescriptions().catch(() => []),
        ]);
        setSampleJds(samples);
        if (samples.length > 0) {
          setSelectedSampleId(samples[0].id);
        }
        setExistingJds(myJds);
        if (myJds.length > 0) {
          setSelectedExistingId(myJds[0].id);
        }
      } catch {
        toast.error('Failed to load Job Descriptions data');
      } finally {
        setLoadingInitial(false);
      }
    };

    fetchData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!campaignName.trim()) {
      toast.error('Please enter a campaign name');
      return;
    }

    let payload: {
      name: string;
      sampleJdId?: number;
      jdId?: number;
      jdTitle?: string;
      jdRawText?: string;
    } = {
      name: campaignName.trim(),
    };

    if (activeTab === 'sample') {
      if (!selectedSampleId) {
        toast.error('Please select a sample Job Description');
        return;
      }
      payload.sampleJdId = selectedSampleId;
    } else if (activeTab === 'existing') {
      if (!selectedExistingId) {
        toast.error('Please select an existing Job Description');
        return;
      }
      payload.jdId = selectedExistingId;
    } else if (activeTab === 'custom') {
      if (!customTitle.trim()) {
        toast.error('Please enter a job title');
        return;
      }
      if (!customText.trim() || customText.trim().length < 30) {
        toast.error('Job Description text must be at least 30 characters');
        return;
      }
      payload.jdTitle = customTitle.trim();
      payload.jdRawText = customText.trim();
    }

    try {
      setIsSubmitting(true);
      const res = await screeningService.createScreening(payload);
      toast.success('Screening campaign created successfully!');
      navigate(`/screenings/${res.id}`);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to create campaign';
      toast.error(errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Header & Back Button */}
      <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
        <Link
          to="/screenings"
          className="p-2 rounded-xl border border-emerald-100 bg-emerald-50/60 hover:bg-emerald-100/60 text-[#174726] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900">
            Create Screening Campaign
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Define requirements and assign a Job Description for automatic batch candidate ranking
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Step 1: Campaign Details */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 md:p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
            <span className="w-5 h-5 rounded-full bg-[#c8eac2] text-[#174726] flex items-center justify-center text-[11px] font-black">
              1
            </span>
            <span>Campaign Information</span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Campaign Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={campaignName}
              onChange={(e) => setCampaignName(e.target.value)}
              placeholder="e.g. Senior Java Backend Engineer Q4, React Frontend Team..."
              className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#1d522e]/20 focus:border-[#1d522e] transition-all placeholder:text-slate-400"
              required
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Give your campaign a descriptive name to track your recruitment batch.
            </p>
          </div>
        </div>

        {/* Step 2: Job Description Selection */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 md:p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
            <span className="w-5 h-5 rounded-full bg-[#c8eac2] text-[#174726] flex items-center justify-center text-[11px] font-black">
              2
            </span>
            <span>Target Job Description (JD)</span>
          </div>

          {/* Tab buttons */}
          <div className="flex gap-2 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('sample')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'sample'
                  ? 'bg-white text-[#174726] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Sample JDs ({sampleJds.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('existing')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'existing'
                  ? 'bg-white text-[#174726] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>My JDs ({existingJds.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('custom')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'custom'
                  ? 'bg-white text-[#174726] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Paste Custom JD</span>
            </button>
          </div>

          {/* Tab Content: Sample JDs */}
          {activeTab === 'sample' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">
                Choose a pre-configured sample JD with standardized IT skills and requirements:
              </p>

              {loadingInitial ? (
                <div className="flex items-center justify-center py-10 text-slate-400 gap-2 text-xs">
                  <Loader2 className="w-4 h-4 animate-spin text-[#1d522e]" />
                  <span>Loading sample JDs...</span>
                </div>
              ) : sampleJds.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">No sample JDs found.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {sampleJds.map((jd) => {
                    const isSelected = selectedSampleId === jd.id;
                    return (
                      <div
                        key={jd.id}
                        onClick={() => setSelectedSampleId(jd.id)}
                        className={`p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? 'border-[#1d522e] bg-[#c8eac2]/20 ring-1 ring-[#1d522e]'
                            : 'border-slate-200/90 hover:border-slate-300 bg-white hover:bg-slate-50/50'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <div
                              className={`p-1.5 rounded-lg shrink-0 ${
                                isSelected ? 'bg-[#1d522e] text-white' : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              <Briefcase className="w-4 h-4" />
                            </div>
                            <h4 className="text-xs font-bold text-slate-900 truncate">
                              {jd.title}
                            </h4>
                          </div>
                          {isSelected && (
                            <CheckCircle2 className="w-4 h-4 text-[#1d522e] shrink-0" />
                          )}
                        </div>

                        {jd.summary && (
                          <p className="text-[11px] text-slate-500 line-clamp-2 mt-2 leading-relaxed">
                            {jd.summary}
                          </p>
                        )}

                        <div className="flex items-center gap-1.5 flex-wrap mt-2.5 pt-2 border-t border-slate-100">
                          {jd.requiredSkills?.slice(0, 4).map((skill, idx) => (
                            <span
                              key={idx}
                              className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 text-[#174726] border border-emerald-100"
                            >
                              {skill}
                            </span>
                          ))}
                          {(jd.requiredSkills?.length || 0) > 4 && (
                            <span className="text-[10px] text-slate-400 font-medium">
                              +{(jd.requiredSkills?.length || 0) - 4} more
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tab Content: Existing JDs */}
          {activeTab === 'existing' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">
                Select from Job Descriptions previously created or parsed by your team:
              </p>

              {loadingInitial ? (
                <div className="flex items-center justify-center py-10 text-slate-400 gap-2 text-xs">
                  <Loader2 className="w-4 h-4 animate-spin text-[#1d522e]" />
                  <span>Loading existing JDs...</span>
                </div>
              ) : existingJds.length === 0 ? (
                <div className="text-center py-8 px-4 rounded-xl border border-dashed border-slate-200">
                  <p className="text-xs font-semibold text-slate-600 mb-1">
                    No custom JDs found yet
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Switch to &quot;Sample JDs&quot; or &quot;Paste Custom JD&quot; to continue.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {existingJds.map((jd) => {
                    const isSelected = selectedExistingId === jd.id;
                    return (
                      <div
                        key={jd.id}
                        onClick={() => setSelectedExistingId(jd.id)}
                        className={`p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? 'border-[#1d522e] bg-[#c8eac2]/20 ring-1 ring-[#1d522e]'
                            : 'border-slate-200/90 hover:border-slate-300 bg-white hover:bg-slate-50/50'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <div
                              className={`p-1.5 rounded-lg shrink-0 ${
                                isSelected ? 'bg-[#1d522e] text-white' : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              <Briefcase className="w-4 h-4" />
                            </div>
                            <h4 className="text-xs font-bold text-slate-900 truncate">
                              {jd.title}
                            </h4>
                          </div>
                          {isSelected && (
                            <CheckCircle2 className="w-4 h-4 text-[#1d522e] shrink-0" />
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap mt-3 pt-2 border-t border-slate-100">
                          {jd.requiredSkills?.slice(0, 3).map((s, idx) => (
                            <span
                              key={idx}
                              className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 text-[#174726] border border-emerald-100"
                            >
                              {s.canonicalName}
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tab Content: Custom JD */}
          {activeTab === 'custom' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Job Position Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="e.g. Senior DevOps / SRE Engineer"
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#1d522e]/20 focus:border-[#1d522e] transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Job Description Content <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={6}
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  placeholder="Paste complete job description requirements, responsibilities, technical stack, qualifications..."
                  className="w-full p-3 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#1d522e]/20 focus:border-[#1d522e] transition-all leading-relaxed placeholder:text-slate-400"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  AI will automatically extract skills and responsibilities to calibrate matching weights.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Submit Button */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Link
            to="/screenings"
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#1d522e] hover:bg-[#174726] text-white text-xs font-bold rounded-full shadow-sm hover:shadow transition-all disabled:opacity-50 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Creating Campaign...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>Create Campaign & Start Screening</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default NewScreeningPage;
