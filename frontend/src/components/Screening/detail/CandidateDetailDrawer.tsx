import React from 'react';
import { Loader2, X, FileText, Sparkles, Save, Maximize2, GraduationCap, Code2 } from 'lucide-react';
import type { ScreeningItemResponse, ScreeningDecision } from '../../../types';
import { Portal } from '../../../common';
import { ScoreCircle, ScoreBreakdownBars, SkillsComparisonColumns, AiExplanationCard } from '../../Match';
import { toast } from 'sonner';
import { formatExperience } from './formatExperience';
import { useLanguageStore } from '../../../store';

export type CandidateDrawerTab = 'match' | 'cv';
export type CandidateCvSubTab = 'experience' | 'projects' | 'education' | 'skills' | 'raw';

export interface CandidateDetailDrawerProps {
  selectedCandidate: ScreeningItemResponse;
  setSelectedCandidate: React.Dispatch<React.SetStateAction<ScreeningItemResponse | null>>;
  drawerTab: CandidateDrawerTab;
  setDrawerTab: React.Dispatch<React.SetStateAction<CandidateDrawerTab>>;
  cvSubTab: CandidateCvSubTab;
  setCvSubTab: React.Dispatch<React.SetStateAction<CandidateCvSubTab>>;
  candidateNote: string;
  setCandidateNote: React.Dispatch<React.SetStateAction<string>>;
  isSavingNote: boolean;
  handleSaveNote: () => void;
  handleUpdateDecision: (candidateId: number, newDecision: ScreeningDecision) => void;
  setIsResumeModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

/** Modal chi tiết ứng viên: tab CV (kinh nghiệm, dự án, kỹ năng, học vấn, text gốc), tab phân tích match, quyết định và ghi chú của recruiter. Tách từ ScreeningDetailPage (G47). */
export const CandidateDetailDrawer: React.FC<CandidateDetailDrawerProps> = ({
  selectedCandidate,
  setSelectedCandidate,
  drawerTab,
  setDrawerTab,
  cvSubTab,
  setCvSubTab,
  candidateNote,
  setCandidateNote,
  isSavingNote,
  handleSaveNote,
  handleUpdateDecision,
  setIsResumeModalOpen,
}) => {
  const { t, lang } = useLanguageStore();
  const candidateData = selectedCandidate.parsedData;

  return (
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
                    {selectedCandidate.blinded
                      ? t.blindMode.candidateAlias.replace('{id}', String(selectedCandidate.id))
                      : selectedCandidate.candidateName || selectedCandidate.originalFilename}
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
                  {selectedCandidate.decision === 'SHORTLISTED'
                    ? t.screeningDetail.shortlistedStatus
                    : selectedCandidate.decision === 'REJECTED'
                    ? t.screeningDetail.rejectedStatus
                    : t.screeningDetail.pendingStatus}
                </span>
                {selectedCandidate.score !== undefined && selectedCandidate.score !== null && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#c8eac2] text-[#174726]">
                    {selectedCandidate.score}% {t.screening.matchScore}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 truncate mt-0.5">
                {selectedCandidate.blinded
                  ? t.blindMode.hiddenInfo
                  : `${selectedCandidate.candidateEmail || t.common.notSpecified} • File: ${selectedCandidate.originalFilename}`}
              </p>
            </div>

            {/* Right: Actions (Fullscreen & Close) */}
            <div className="flex items-center gap-2 shrink-0">
              {/* N11: modal toàn màn hình hiện file CV gốc, nên ẩn khi đang ẩn danh */}
              {!selectedCandidate.blinded && (
                <button
                  onClick={() => setIsResumeModalOpen(true)}
                  title="Open Fullscreen View"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-slate-600 hover:text-[#174726] bg-white hover:bg-emerald-50 border border-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>{t.common.fullscreen}</span>
                </button>
              )}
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
                <span>{t.screening.cvContent}</span>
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
                <span>{t.screening.aiMatchAnalysis}</span>
              </button>
            </div>

            {/* Recruiter Quick Decision */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider hidden sm:inline">
                {t.screening.decision}:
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
                  {t.screening.shortlistBtn}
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
                  {t.screening.rejectBtn}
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
                  {t.screening.resetBtn}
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
                  <span className="font-bold text-slate-800">{t.screening.profileOverview}</span>
                  {!selectedCandidate.blinded && (
                    <button
                      onClick={() => setIsResumeModalOpen(true)}
                      className="text-[11px] text-[#174726] font-semibold hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Maximize2 className="w-3 h-3" />
                      <span>{t.common.viewFullscreen}</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] text-slate-400 font-semibold uppercase">{t.screening.totalExperience}</span>
                    <p className="font-bold text-slate-800 mt-0.5">
                      {formatExperience(candidateData?.totalYearsExperience, lang, t)}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] text-slate-400 font-semibold uppercase">{t.screening.educationLevel}</span>
                    <p className="font-bold text-slate-800 mt-0.5">
                      {candidateData?.highestEducationLevel || t.common.notSpecified}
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
                  {t.screening.experienceTab} ({candidateData?.experience?.length || 0})
                </button>
                <button
                  type="button"
                  onClick={() => setCvSubTab('projects')}
                  className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                    cvSubTab === 'projects' ? 'bg-white text-[#174726] shadow-2xs font-bold' : 'hover:text-slate-900'
                  }`}
                >
                  {t.screening.projectsTab} ({candidateData?.projects?.length || 0})
                </button>
                <button
                  type="button"
                  onClick={() => setCvSubTab('skills')}
                  className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                    cvSubTab === 'skills' ? 'bg-white text-[#174726] shadow-2xs font-bold' : 'hover:text-slate-900'
                  }`}
                >
                  {t.screening.skillsTab}
                </button>
                <button
                  type="button"
                  onClick={() => setCvSubTab('education')}
                  className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                    cvSubTab === 'education' ? 'bg-white text-[#174726] shadow-2xs font-bold' : 'hover:text-slate-900'
                  }`}
                >
                  {t.screening.educationTab} ({candidateData?.education?.length || 0})
                </button>
                <button
                  type="button"
                  onClick={() => setCvSubTab('raw')}
                  className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                    cvSubTab === 'raw' ? 'bg-white text-[#174726] shadow-2xs font-bold' : 'hover:text-slate-900'
                  }`}
                >
                  {t.screening.rawTextTab}
                </button>
              </div>

              {/* Work Experience Tab */}
              {cvSubTab === 'experience' && (
                <div className="space-y-3">
                  {!candidateData?.experience || candidateData.experience.length === 0 ? (
                    <p className="text-xs text-slate-400 italic py-4 text-center">{t.screening.noExperience}</p>
                  ) : (
                    candidateData.experience.map((exp, idx) => (
                      <div key={idx} className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="text-xs font-bold text-slate-900">{exp.title || t.common.position}</h4>
                            <p className="text-[11px] font-semibold text-[#174726]">{exp.company || t.common.company}</p>
                          </div>
                          <span className="text-[10px] text-slate-400 font-medium px-2 py-0.5 rounded-md bg-slate-50 border border-slate-100 shrink-0">
                            {exp.startDate || ''} - {exp.endDate || t.common.present}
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
                    <p className="text-xs text-slate-400 italic py-4 text-center">{t.screening.noProjects}</p>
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
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t.screening.languages}</span>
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
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t.screening.frameworks}</span>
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
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t.screening.databases}</span>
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
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t.screening.tools}</span>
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
                    <p className="text-xs text-slate-400 italic py-4 text-center">{t.screening.noEducation}</p>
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
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t.screening.rawTextTab}</span>
                    <button
                      onClick={() => {
                        if (selectedCandidate.rawText) {
                          navigator.clipboard.writeText(selectedCandidate.rawText);
                          toast.success(t.common.copied);
                        }
                      }}
                      className="text-[11px] text-[#174726] font-semibold hover:underline"
                    >
                      {t.common.copyText}
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto p-3 rounded-xl bg-slate-50 text-[11px] text-slate-700 font-mono whitespace-pre-wrap leading-relaxed border border-slate-200/60">
                    {selectedCandidate.rawText || t.screening.noRawText}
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
                    {t.screening.scoreBreakdown}
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    {t.screening.scoreBreakdownDesc}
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
                  {t.screening.skillsAlignment}
                </h3>
                <SkillsComparisonColumns
                  matchedSkills={selectedCandidate.matchedSkills || []}
                  partialSkills={selectedCandidate.partialSkills || []}
                  missingSkills={selectedCandidate.missingSkills || []}
                  skillEvidence={selectedCandidate.breakdown?.evidence}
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
                <span>{t.screening.evaluationNotes}</span>
              </label>
              <button
                type="button"
                disabled={isSavingNote}
                onClick={handleSaveNote}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#1d522e] hover:bg-[#174726] text-white text-[11px] font-bold rounded-lg shadow-2xs transition-all disabled:opacity-50 cursor-pointer"
              >
                {isSavingNote ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
                <span>{t.screening.saveNote}</span>
              </button>
            </div>
            <textarea
              rows={2}
              value={candidateNote}
              onChange={(e) => setCandidateNote(e.target.value)}
              placeholder={t.screening.notePlaceholder}
              className="w-full p-2.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#1d522e]/20 focus:border-[#1d522e] placeholder:text-slate-400"
            />
          </div>
        </div>
      </div>
    </div>
    </Portal>
  );
};

export default CandidateDetailDrawer;
