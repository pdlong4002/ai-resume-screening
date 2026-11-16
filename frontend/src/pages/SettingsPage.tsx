import React, { useState, useEffect } from 'react';
import {
  User as UserIcon,
  Mail,
  Phone,
  Briefcase,
  Building2,
  FileText,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  CheckCircle2,
  Save,
  Loader2,
  Sparkles,
  HelpCircle,
  ExternalLink,
  KeyRound,
  LogOut,
  Calendar,
  Globe,
  Bell,
  Laptop,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore, useLanguageStore } from '../store';
import { authService, jdService, resumeService, screeningService } from '../services';

type TabType = 'profile' | 'security' | 'preferences';

export const SettingsPage: React.FC = () => {
  const { user, setUser, logout } = useAuthStore();
  const { t, lang, setLang } = useLanguageStore();

  const [activeTab, setActiveTab] = useState<TabType>('profile');

  // Profile form state
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber || '');
  const [title, setTitle] = useState(user?.title || '');
  const [company, setCompany] = useState(user?.company || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [isChangingPass, setIsChangingPass] = useState(false);

  // Preference notifications state
  const [notifyApplications, setNotifyApplications] = useState(true);
  const [notifyScreenings, setNotifyScreenings] = useState(true);

  // Stats for the side widget
  const [stats, setStats] = useState<{
    count1: number;
    count2: number;
    count3: number;
  }>({ count1: 0, count2: 0, count3: 0 });

  const isRecruiter = user?.role === 'RECRUITER' || user?.role === 'ADMIN';

  // Sync user info into form on mount
  useEffect(() => {
    if (user) {
      setFullName(user.fullName || '');
      setPhoneNumber(user.phoneNumber || '');
      setTitle(user.title || '');
      setCompany(user.company || '');
      setBio(user.bio || '');
    }
  }, [user]);

  // Load account metrics for overview widget
  useEffect(() => {
    let active = true;
    const loadStats = async () => {
      try {
        if (isRecruiter) {
          const [jdsRes, poolRes, screeningsRes] = await Promise.allSettled([
            jdService.getMyJobDescriptions(),
            resumeService.getTalentPool({ page: 1, size: 1 }),
            screeningService.getMyScreenings(1, 100),
          ]);
          if (active) {
            const jdsCount = jdsRes.status === 'fulfilled' ? jdsRes.value.length : 0;
            const poolCount = poolRes.status === 'fulfilled' ? poolRes.value.totalElements : 0;
            const scrCount =
              screeningsRes.status === 'fulfilled'
                ? screeningsRes.value.totalElements || screeningsRes.value.items?.length || 0
                : 0;
            setStats({ count1: jdsCount, count2: poolCount, count3: scrCount });
          }
        } else {
          const [resumesRes, appsRes] = await Promise.allSettled([
            resumeService.getMyResumes(),
            jdService.getMyApplications(),
          ]);
          if (active) {
            const resumesCount = resumesRes.status === 'fulfilled' ? resumesRes.value.length : 0;
            const appsCount = appsRes.status === 'fulfilled' ? appsRes.value.length : 0;
            setStats({ count1: resumesCount, count2: appsCount, count3: 1 });
          }
        }
      } catch {
        // Ignore stats fetch errors
      }
    };
    loadStats();
    return () => {
      active = false;
    };
  }, [isRecruiter]);

  // Handle Profile Update
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      toast.error(lang === 'vi' ? 'Họ và tên không được để trống!' : 'Full name cannot be blank!');
      return;
    }

    setIsSavingProfile(true);
    try {
      const updatedUser = await authService.updateProfile({
        fullName: fullName.trim(),
        phoneNumber: phoneNumber.trim() || undefined,
        title: title.trim() || undefined,
        company: company.trim() || undefined,
        bio: bio.trim() || undefined,
      });
      setUser(updatedUser);
      toast.success(t.settingsPage.profileUpdatedSuccess);
    } catch (err: unknown) {
      console.error('Failed to update profile:', err);
      toast.error(lang === 'vi' ? 'Cập nhật thất bại. Vui lòng thử lại!' : 'Update failed. Please try again!');
    } finally {
      setIsSavingProfile(false);
    }
  };

  // Handle Password Change
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      toast.error(lang === 'vi' ? 'Vui lòng nhập mật khẩu hiện tại!' : 'Please enter current password!');
      return;
    }
    if (newPassword.length < 6) {
      toast.error(t.settingsPage.passwordTooShort);
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error(t.settingsPage.passwordMismatch);
      return;
    }

    setIsChangingPass(true);
    try {
      await authService.changePassword({
        currentPassword,
        newPassword,
      });
      toast.success(t.settingsPage.passwordChangedSuccess);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: unknown) {
      console.error('Failed to change password:', err);
      toast.error(
        lang === 'vi'
          ? 'Mật khẩu hiện tại không chính xác!'
          : 'Current password is incorrect!'
      );
    } finally {
      setIsChangingPass(false);
    }
  };

  // Handle Logout All Sessions
  const handleLogoutAll = async () => {
    try {
      await authService.logout();
      logout();
      toast.info(t.settingsPage.logoutAllSuccess);
    } catch {
      logout();
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-8">
      {/* Page Header (Matching Dashboard Reference green.png) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {t.settingsPage.pageTitle}
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-100 text-[#174726] border border-emerald-200">
              {user?.role || 'USER'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {t.settingsPage.pageSubtitle}
          </p>
        </div>

        {/* Top Quick Action */}
        {activeTab === 'profile' && (
          <button
            type="button"
            onClick={handleSaveProfile}
            disabled={isSavingProfile}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold bg-[#1d522e] hover:bg-[#174726] text-white shadow-sm hover:shadow transition-all cursor-pointer disabled:opacity-50 shrink-0"
          >
            {isSavingProfile ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5 text-emerald-200" />
            )}
            <span>{isSavingProfile ? t.settingsPage.saving : t.settingsPage.saveChanges}</span>
          </button>
        )}
      </div>

      {/* Navigation Pills Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'profile'
              ? 'bg-[#c8eac2] text-[#174726] shadow-2xs font-extrabold'
              : 'bg-slate-100 hover:bg-slate-200/80 text-slate-600'
          }`}
        >
          <UserIcon className="w-3.5 h-3.5" />
          <span>{t.settingsPage.profileTab}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('security')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'security'
              ? 'bg-[#c8eac2] text-[#174726] shadow-2xs font-extrabold'
              : 'bg-slate-100 hover:bg-slate-200/80 text-slate-600'
          }`}
        >
          <Lock className="w-3.5 h-3.5" />
          <span>{t.settingsPage.securityTab}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('preferences')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'preferences'
              ? 'bg-[#c8eac2] text-[#174726] shadow-2xs font-extrabold'
              : 'bg-slate-100 hover:bg-slate-200/80 text-slate-600'
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          <span>{t.settingsPage.preferencesTab}</span>
        </button>
      </div>

      {/* Main Two-Column Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT MAIN AREA (8 Cols) */}
        <div className="lg:col-span-8 space-y-6">

          {/* ================= TAB 1: PROFILE ================= */}
          {activeTab === 'profile' && (
            <div className="space-y-6">
              {/* Profile Hero Card */}
              <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row items-center sm:items-start gap-5">
                <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-[#1d522e] to-[#123e2b] text-white flex items-center justify-center font-black text-3xl shrink-0 shadow-md">
                  {user?.fullName ? user.fullName.charAt(0).toUpperCase() : <UserIcon className="w-10 h-10" />}
                </div>

                <div className="flex-1 text-center sm:text-left space-y-1">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <h2 className="text-xl font-bold text-slate-900">
                      {user?.fullName || 'Screenly User'}
                    </h2>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-[#174726] border border-emerald-200">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      <span>{t.settingsPage.emailVerified}</span>
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 font-medium">
                    {user?.email}
                  </p>

                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-2 text-[11px] text-slate-600">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-50 rounded-xl border border-slate-100 font-medium">
                      <Briefcase className="w-3 h-3 text-[#1d522e]" />
                      <span>{title || (isRecruiter ? 'Talent Acquisition' : 'Candidate')}</span>
                    </span>

                    {company && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-50 rounded-xl border border-slate-100 font-medium">
                        <Building2 className="w-3 h-3 text-indigo-600" />
                        <span>{company}</span>
                      </span>
                    )}

                    <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-50 rounded-xl border border-slate-100 text-slate-400">
                      <Calendar className="w-3 h-3" />
                      <span>{t.settingsPage.memberSince}: {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '2026'}</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Profile Details Edit Form */}
              <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-7 shadow-2xs space-y-5">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <UserIcon className="w-4 h-4 text-[#1d522e]" />
                    <span>{t.settingsPage.personalInfo}</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {t.settingsPage.personalInfoDesc}
                  </p>
                </div>

                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Full Name */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700">
                        {t.settingsPage.fullName} <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder={t.settingsPage.fullNamePlaceholder}
                          required
                          className="w-full pl-10 pr-3.5 py-2.5 text-xs rounded-2xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#1d522e]/20 focus:border-[#1d522e] transition-all"
                        />
                      </div>
                    </div>

                    {/* Email (Readonly) */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700">
                        {t.settingsPage.email}
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="email"
                          value={user?.email || ''}
                          disabled
                          className="w-full pl-10 pr-3.5 py-2.5 text-xs rounded-2xl border border-slate-200 bg-slate-50 text-slate-500 cursor-not-allowed"
                        />
                      </div>
                    </div>

                    {/* Phone Number */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700">
                        {t.settingsPage.phone}
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          placeholder={t.settingsPage.phonePlaceholder}
                          className="w-full pl-10 pr-3.5 py-2.5 text-xs rounded-2xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#1d522e]/20 focus:border-[#1d522e] transition-all"
                        />
                      </div>
                    </div>

                    {/* Professional Title */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700">
                        {t.settingsPage.jobTitle}
                      </label>
                      <div className="relative">
                        <Briefcase className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                          placeholder={t.settingsPage.jobTitlePlaceholder}
                          className="w-full pl-10 pr-3.5 py-2.5 text-xs rounded-2xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#1d522e]/20 focus:border-[#1d522e] transition-all"
                        />
                      </div>
                    </div>

                    {/* Company / Organization */}
                    <div className="space-y-1.5 sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700">
                        {t.settingsPage.company}
                      </label>
                      <div className="relative">
                        <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={company}
                          onChange={(e) => setCompany(e.target.value)}
                          placeholder={t.settingsPage.companyPlaceholder}
                          className="w-full pl-10 pr-3.5 py-2.5 text-xs rounded-2xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#1d522e]/20 focus:border-[#1d522e] transition-all"
                        />
                      </div>
                    </div>

                    {/* Short Bio */}
                    <div className="space-y-1.5 sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700">
                        {t.settingsPage.bio}
                      </label>
                      <div className="relative">
                        <FileText className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                        <textarea
                          rows={3}
                          value={bio}
                          onChange={(e) => setBio(e.target.value)}
                          placeholder={t.settingsPage.bioPlaceholder}
                          className="w-full pl-10 pr-3.5 py-2.5 text-xs rounded-2xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#1d522e]/20 focus:border-[#1d522e] transition-all resize-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={isSavingProfile}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold bg-[#1d522e] hover:bg-[#174726] text-white shadow-sm hover:shadow transition-all cursor-pointer disabled:opacity-50"
                    >
                      {isSavingProfile ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Save className="w-3.5 h-3.5 text-emerald-200" />
                      )}
                      <span>{isSavingProfile ? t.settingsPage.saving : t.settingsPage.saveChanges}</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* ================= TAB 2: SECURITY ================= */}
          {activeTab === 'security' && (
            <div className="space-y-6">
              {/* Change Password Card */}
              <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-7 shadow-2xs space-y-5">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-[#1d522e]" />
                    <span>{t.settingsPage.securityTitle}</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {t.settingsPage.securityDesc}
                  </p>
                </div>

                <form onSubmit={handleChangePassword} className="space-y-4 max-w-lg">
                  {/* Current Password */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">
                      {t.settingsPage.currentPassword} <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showCurrentPass ? 'text' : 'password'}
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder={t.settingsPage.currentPasswordPlaceholder}
                        required
                        className="w-full pl-10 pr-10 py-2.5 text-xs rounded-2xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#1d522e]/20 focus:border-[#1d522e] transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPass(!showCurrentPass)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showCurrentPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* New Password */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">
                      {t.settingsPage.newPassword} <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showNewPass ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder={t.settingsPage.newPasswordPlaceholder}
                        required
                        className="w-full pl-10 pr-10 py-2.5 text-xs rounded-2xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#1d522e]/20 focus:border-[#1d522e] transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPass(!showNewPass)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Confirm Password */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">
                      {t.settingsPage.confirmPassword} <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showConfirmPass ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder={t.settingsPage.confirmPasswordPlaceholder}
                        required
                        className="w-full pl-10 pr-10 py-2.5 text-xs rounded-2xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#1d522e]/20 focus:border-[#1d522e] transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPass(!showConfirmPass)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={isChangingPass}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold bg-[#1d522e] hover:bg-[#174726] text-white shadow-sm hover:shadow transition-all cursor-pointer disabled:opacity-50"
                    >
                      {isChangingPass ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <KeyRound className="w-3.5 h-3.5 text-emerald-200" />
                      )}
                      <span>{isChangingPass ? t.settingsPage.saving : t.settingsPage.changePasswordBtn}</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Session Management Card */}
              <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-7 shadow-2xs space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#1d522e]" />
                    <span>{t.settingsPage.activeSessions}</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {t.settingsPage.activeSessionsDesc}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/60 flex items-center justify-between">
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-[#174726] border border-emerald-200/60 flex items-center justify-center shrink-0 shadow-2xs">
                      <Laptop className="w-5 h-5 text-[#1d522e]" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-800">
                        {t.settingsPage.currentDevice}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        IP: 127.0.0.1 • SHA-256 JWT Rotation Active
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-[#174726] border border-emerald-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span>Active Now</span>
                  </span>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleLogoutAll}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{t.settingsPage.logoutAllDevices}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 3: PREFERENCES ================= */}
          {activeTab === 'preferences' && (
            <div className="space-y-6">
              {/* Language Selection Card */}
              <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-7 shadow-2xs space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Globe className="w-4 h-4 text-[#1d522e]" />
                    <span>{t.settingsPage.languageSetting}</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {t.settingsPage.preferencesDesc}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setLang('vi')}
                    className={`p-4 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                      lang === 'vi'
                        ? 'border-[#1d522e] bg-emerald-50/60 shadow-2xs ring-2 ring-[#1d522e]/10'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-emerald-100/70 text-[#174726] border border-emerald-200/60 flex items-center justify-center font-black text-xs shrink-0 shadow-2xs">
                        VN
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-900">Tiếng Việt</p>
                        <p className="text-[11px] text-slate-500">Mặc định hệ thống</p>
                      </div>
                    </div>
                    {lang === 'vi' && <CheckCircle2 className="w-4 h-4 text-[#1d522e]" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => setLang('en')}
                    className={`p-4 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                      lang === 'en'
                        ? 'border-[#1d522e] bg-emerald-50/60 shadow-2xs ring-2 ring-[#1d522e]/10'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-slate-100 text-slate-700 border border-slate-200/60 flex items-center justify-center font-black text-xs shrink-0 shadow-2xs">
                        EN
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-900">English</p>
                        <p className="text-[11px] text-slate-500">US International</p>
                      </div>
                    </div>
                    {lang === 'en' && <CheckCircle2 className="w-4 h-4 text-[#1d522e]" />}
                  </button>
                </div>
              </div>

              {/* Notification Toggles Card */}
              <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-7 shadow-2xs space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Bell className="w-4 h-4 text-[#1d522e]" />
                    <span>{t.settingsPage.notifications}</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {t.settingsPage.preferencesDesc}
                  </p>
                </div>

                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200/60">
                    <div>
                      <p className="text-xs font-bold text-slate-800">
                        {t.settingsPage.notifyNewApplicant}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Gửi email tức thì khi có ứng viên nộp hồ sơ vào vị trí đang mở
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNotifyApplications(!notifyApplications)}
                      className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                        notifyApplications ? 'bg-[#1d522e]' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`block w-4 h-4 rounded-full bg-white transition-transform absolute top-1 ${
                          notifyApplications ? 'left-6' : 'left-1'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200/60">
                    <div>
                      <p className="text-xs font-bold text-slate-800">
                        {t.settingsPage.notifyScreeningComplete}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Thông báo khi chiến dịch bóc tách và xếp hạng ứng viên hoàn tất
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNotifyScreenings(!notifyScreenings)}
                      className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                        notifyScreenings ? 'bg-[#1d522e]' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`block w-4 h-4 rounded-full bg-white transition-transform absolute top-1 ${
                          notifyScreenings ? 'left-6' : 'left-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT SIDEBAR WIDGETS (4 Cols - Matching Reference Image) */}
        <div className="lg:col-span-4 space-y-5">
          {/* Widget 1: Account Overview Gradient Card */}
          <div className="bg-gradient-to-br from-emerald-50 via-teal-50/50 to-emerald-100/40 border border-emerald-200/80 rounded-3xl p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                <span>{t.settingsPage.accountOverview}</span>
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-[#1d522e] text-white">
                PRO AI
              </span>
            </div>

            <div className="space-y-2">
              <p className="text-base font-bold text-slate-900 leading-tight">
                {user?.fullName || 'Screenly Member'}
              </p>
              <p className="text-xs text-slate-600">
                {t.settingsPage.quickOverviewDesc}
              </p>
            </div>

            {/* Quick Metrics (3 Stat boxes) */}
            <div className="grid grid-cols-3 gap-2 pt-1 text-center">
              <div className="p-2.5 rounded-2xl bg-white/80 border border-emerald-100/80 shadow-2xs">
                <p className="text-base font-black text-slate-900">{stats.count1}</p>
                <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider mt-0.5">
                  {isRecruiter ? 'Vị trí JD' : 'Hồ sơ CV'}
                </p>
              </div>

              <div className="p-2.5 rounded-2xl bg-white/80 border border-emerald-100/80 shadow-2xs">
                <p className="text-base font-black text-slate-900">{stats.count2}</p>
                <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider mt-0.5">
                  {isRecruiter ? 'Nhân tài' : 'Đã nộp'}
                </p>
              </div>

              <div className="p-2.5 rounded-2xl bg-white/80 border border-emerald-100/80 shadow-2xs">
                <p className="text-base font-black text-slate-900">{stats.count3}</p>
                <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider mt-0.5">
                  {isRecruiter ? 'Đợt lọc' : 'So khớp'}
                </p>
              </div>
            </div>
          </div>

          {/* Widget 2: Security & Token Health Card */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-2xs space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-[#174726] border border-emerald-100 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">Screenly SafeGuard™</p>
                <p className="text-[11px] text-slate-500">Mã hóa SHA-256 & Token Rotation</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Phiên làm việc và dữ liệu tài khoản của bạn được bảo vệ bởi chuẩn mã hóa hiện đại nhất.
            </p>
          </div>

          {/* Widget 3: Help Center & Support (Matching the reference card in image!) */}
          <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-3xl p-5 shadow-sm space-y-3">
            <div className="flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-emerald-400" />
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                {t.settingsPage.helpSupportTitle}
              </h4>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {t.settingsPage.helpSupportDesc}
            </p>

            <a
              href="mailto:support@screenly.ai"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 hover:text-emerald-300 transition-colors pt-1"
            >
              <span>{t.settingsPage.contactSupport}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

      </div>
    </div>
  );
};

export default SettingsPage;
