import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Camera, Globe, LogOut, MessageSquareText, ShieldCheck, Trash2, UserRound } from 'lucide-react';
import { MessageTemplatesSection } from '../components/Pipeline';
import type { LucideIcon } from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore, useLanguageStore } from '../store';
import { authService } from '../services';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  cn,
  Input,
  PageHeader,
  PasswordInput,
  Textarea,
  Toggle,
} from '../ui';
import { AVATAR_ACCEPT, AVATAR_MAX_BYTES, avatarSrc } from '../utils';

type Section = 'profile' | 'security' | 'preferences' | 'templates';
const SECTIONS: Section[] = ['profile', 'security', 'preferences', 'templates'];

const formatDate = (iso: string | undefined, lang: string) => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US', { month: 'long', year: 'numeric' });
};

type AvatarDraft = { file: File | null; previewUrl: string | null; remove: boolean };
const NO_AVATAR_CHANGE: AvatarDraft = { file: null, previewUrl: null, remove: false };

const apiMessage = (err: unknown) =>
  (err as { response?: { data?: { message?: string } } }).response?.data?.message;

/**
 * Hồ sơ tài khoản: ảnh đại diện, tên, chức danh, công ty, điện thoại, giới thiệu.
 * N14: chọn ảnh mới / xóa ảnh / bật tắt "cho nhà tuyển dụng xem ảnh" chỉ là bản nháp (ảnh xem trước),
 * tất cả được lưu cùng lúc khi bấm "Lưu thay đổi"; "Hoàn tác" bỏ hết.
 */
function ProfileSection() {
  const { user, setUser } = useAuthStore();
  const { t, lang } = useLanguageStore();
  const isCandidate = user?.role === 'CANDIDATE';
  const initial = {
    fullName: user?.fullName ?? '',
    phoneNumber: user?.phoneNumber ?? '',
    title: user?.title ?? '',
    company: user?.company ?? '',
    bio: user?.bio ?? '',
    avatarVisible: Boolean(user?.avatarVisibleToRecruiters),
  };
  const [form, setForm] = useState(initial);
  const [avatar, setAvatar] = useState<AvatarDraft>(NO_AVATAR_CHANGE);
  const [error, setError] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Thu hồi URL xem trước khi đổi ảnh khác hoặc rời trang
  useEffect(() => {
    const url = avatar.previewUrl;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [avatar.previewUrl]);

  const avatarChanged = avatar.file !== null || avatar.remove;
  const dirty = JSON.stringify(form) !== JSON.stringify(initial) || avatarChanged;
  const hasAvatar = avatar.file !== null || (!avatar.remove && Boolean(user?.avatarUrl));
  const avatarPreview = avatar.previewUrl ?? (avatar.remove ? undefined : avatarSrc(user?.avatarUrl));
  const set = (key: 'fullName' | 'phoneNumber' | 'title' | 'company' | 'bio') =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const pickAvatar = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!AVATAR_ACCEPT.split(',').includes(file.type)) {
      setAvatarError(t.avatarSettings.wrongType);
      return;
    }
    if (file.size > AVATAR_MAX_BYTES) {
      setAvatarError(t.avatarSettings.tooLarge);
      return;
    }
    setAvatarError(null);
    setAvatar({ file, previewUrl: URL.createObjectURL(file), remove: false });
  };

  const reset = () => {
    setForm(initial);
    setAvatar(NO_AVATAR_CHANGE);
    setError(null);
    setAvatarError(null);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim()) {
      setError(t.settingsPage.fullNameRequired);
      return;
    }
    setError(null);
    setAvatarError(null);
    setSaving(true);
    try {
      let updated = await authService.updateProfile({
        fullName: form.fullName.trim(),
        phoneNumber: form.phoneNumber.trim() || undefined,
        title: form.title.trim() || undefined,
        company: form.company.trim() || undefined,
        bio: form.bio.trim() || undefined,
        avatarVisibleToRecruiters: isCandidate ? form.avatarVisible : undefined,
      });
      setUser(updated);
      try {
        if (avatar.file) updated = await authService.uploadAvatar(avatar.file);
        else if (avatar.remove) updated = await authService.removeAvatar();
        setUser(updated);
        setAvatar(NO_AVATAR_CHANGE);
        toast.success(t.settingsPage.profileUpdatedSuccess);
      } catch (err: unknown) {
        // Thông tin đã lưu, riêng ảnh lỗi: giữ bản nháp ảnh để thử lại
        setAvatarError(apiMessage(err) || (avatar.file ? t.avatarSettings.uploadFailed : t.avatarSettings.removeFailed));
      }
    } catch {
      toast.error(t.settingsPage.profileUpdateFailed);
    } finally {
      setSaving(false);
    }
  };

  const roleLabel =
    user?.role === 'RECRUITER' ? t.nav.recruiterRole : user?.role === 'ADMIN' ? t.nav.adminRole : t.nav.candidateRole;
  const since = formatDate(user?.createdAt, lang);

  return (
    <Card>
      <form onSubmit={save} noValidate>
        <div className="flex flex-wrap items-center gap-4 border-b border-line px-5 py-4">
          <Avatar name={user?.fullName} src={avatarPreview} size="lg" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-base font-bold text-ink">{user?.fullName}</h2>
              <Badge tone="brand">{roleLabel}</Badge>
            </div>
            <p className="truncate text-sm text-muted">
              {user?.email}
              {since && ` · ${t.settingsPage.memberSince} ${since}`}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-b border-line px-5 py-4">
          <div className="flex flex-wrap items-center gap-3">
            <label
              className={cn(
                'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-control border border-line-strong bg-surface px-3 text-sm font-semibold text-ink transition-colors hover:bg-brand-50',
                'focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand-500',
                saving && 'pointer-events-none opacity-60',
              )}
            >
              <Camera className="size-4" aria-hidden="true" />
              {hasAvatar ? t.avatarSettings.change : t.avatarSettings.upload}
              <input type="file" accept={AVATAR_ACCEPT} className="sr-only" onChange={pickAvatar} disabled={saving} />
            </label>
            {hasAvatar && (
              <Button
                variant="ghost"
                size="sm"
                className="text-danger-700 hover:bg-danger-50"
                leftIcon={<Trash2 className="size-4" aria-hidden="true" />}
                disabled={saving}
                onClick={() => {
                  setAvatarError(null);
                  setAvatar(user?.avatarUrl ? { file: null, previewUrl: null, remove: true } : NO_AVATAR_CHANGE);
                }}
              >
                {t.avatarSettings.remove}
              </Button>
            )}
            <span className="text-xs text-muted">
              {avatarChanged ? t.avatarSettings.pendingHint : t.avatarSettings.hint}
            </span>
          </div>
          {isCandidate && (
            <Toggle
              checked={form.avatarVisible}
              onChange={(visible) => setForm((f) => ({ ...f, avatarVisible: visible }))}
              disabled={saving}
              label={t.avatarSettings.visibleLabel}
              description={t.avatarSettings.visibleHint}
            />
          )}
          {avatarError && (
            <p role="alert" className="text-sm text-danger-700">
              {avatarError}
            </p>
          )}
        </div>

        <CardBody className="grid grid-cols-1 gap-x-5 gap-y-4 py-5 md:grid-cols-2">
          <Input
            label={t.settingsPage.fullName}
            value={form.fullName}
            onChange={set('fullName')}
            placeholder={t.settingsPage.fullNamePlaceholder}
            autoComplete="name"
            required
            error={error}
          />
          <Input label={t.settingsPage.email} value={user?.email ?? ''} disabled readOnly />
          <Input
            label={t.settingsPage.jobTitle}
            value={form.title}
            onChange={set('title')}
            placeholder={t.settingsPage.jobTitlePlaceholder}
            autoComplete="organization-title"
          />
          <Input
            label={t.settingsPage.company}
            value={form.company}
            onChange={set('company')}
            placeholder={t.settingsPage.companyPlaceholder}
            autoComplete="organization"
          />
          <Input
            label={t.settingsPage.phone}
            type="tel"
            value={form.phoneNumber}
            onChange={set('phoneNumber')}
            placeholder={t.settingsPage.phonePlaceholder}
            autoComplete="tel"
          />
          <Textarea
            label={t.settingsPage.bio}
            value={form.bio}
            onChange={set('bio')}
            placeholder={t.settingsPage.bioPlaceholder}
            rows={3}
            containerClassName="md:col-span-2"
          />
        </CardBody>

        <CardFooter>
          <Button variant="secondary" disabled={!dirty || saving} onClick={reset}>
            {t.settingsPage.resetChanges}
          </Button>
          <Button type="submit" loading={saving} disabled={!dirty}>
            {saving ? t.settingsPage.saving : t.settingsPage.saveChanges}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

/** Đổi mật khẩu (lỗi hiện ngay dưới ô) và đăng xuất khỏi thiết bị này. */
function SecuritySection() {
  const navigate = useNavigate();
  const { logout } = useAuthStore();
  const { t } = useLanguageStore();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ current?: string; next?: string; confirm?: string }>({});
  const [saving, setSaving] = useState(false);

  const change = async (e: React.FormEvent) => {
    e.preventDefault();
    const found: typeof errors = {};
    if (!current) found.current = t.settingsPage.currentPasswordRequired;
    if (next.length < 6) found.next = t.settingsPage.passwordTooShort;
    if (next !== confirm) found.confirm = t.settingsPage.passwordMismatch;
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      await authService.changePassword({ currentPassword: current, newPassword: next });
      toast.success(t.settingsPage.passwordChangedSuccess);
      setCurrent('');
      setNext('');
      setConfirm('');
    } catch {
      setErrors({ current: t.settingsPage.currentPasswordWrong });
    } finally {
      setSaving(false);
    }
  };

  const signOut = async () => {
    try {
      await authService.logout();
    } catch {
      // Lỗi mạng: vẫn xóa phiên ở trình duyệt
    }
    logout();
    navigate('/login');
  };

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <form onSubmit={change} noValidate>
          <CardHeader title={t.settingsPage.securityTitle} description={t.settingsPage.securityDesc} />
          <CardBody className="grid max-w-xl grid-cols-1 gap-4 py-5">
            <PasswordInput
              label={t.settingsPage.currentPassword}
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              placeholder={t.settingsPage.currentPasswordPlaceholder}
              autoComplete="current-password"
              error={errors.current}
            />
            <PasswordInput
              label={t.settingsPage.newPassword}
              value={next}
              onChange={(e) => setNext(e.target.value)}
              placeholder={t.settingsPage.newPasswordPlaceholder}
              autoComplete="new-password"
              error={errors.next}
            />
            <PasswordInput
              label={t.settingsPage.confirmPassword}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder={t.settingsPage.confirmPasswordPlaceholder}
              autoComplete="new-password"
              error={errors.confirm}
            />
          </CardBody>
          <CardFooter>
            <Button type="submit" loading={saving}>
              {saving ? t.settingsPage.saving : t.settingsPage.changePasswordBtn}
            </Button>
          </CardFooter>
        </form>
      </Card>

      <Card>
        <CardHeader
          title={t.settingsPage.sessionTitle}
          description={t.settingsPage.sessionDesc}
          actions={
            <Button variant="secondary" leftIcon={<LogOut className="size-4" aria-hidden="true" />} onClick={signOut}>
              {t.settingsPage.logoutThisDevice}
            </Button>
          }
          className="border-b-0"
        />
      </Card>
    </div>
  );
}

/** Ngôn ngữ hiển thị (thông báo email giả đã bỏ ở U5: backend chưa gửi email nào). */
function PreferencesSection() {
  const { t, lang, setLang } = useLanguageStore();
  const options = [
    { code: 'vi' as const, label: t.settingsPage.languageVi },
    { code: 'en' as const, label: t.settingsPage.languageEn },
  ];
  return (
    <Card>
      <CardHeader title={t.settingsPage.languageSetting} description={t.settingsPage.languageDesc} />
      <CardBody className="py-5">
        <fieldset>
          <legend className="sr-only">{t.settingsPage.languageSetting}</legend>
          <div className="grid max-w-xl grid-cols-1 gap-2.5 sm:grid-cols-2">
            {options.map((o) => (
              <label
                key={o.code}
                className={cn(
                  'flex cursor-pointer items-center gap-3 rounded-card border p-3.5 transition-colors',
                  'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand-500',
                  lang === o.code ? 'border-brand-500 bg-brand-50' : 'border-line-strong hover:border-brand-300',
                )}
              >
                <input
                  type="radio"
                  name="language"
                  value={o.code}
                  checked={lang === o.code}
                  onChange={() => setLang(o.code)}
                  className="size-4 accent-brand-700"
                />
                <span className="text-sm font-semibold text-ink">{o.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </CardBody>
    </Card>
  );
}

/** Cài đặt (U5): menu con bên trái, mỗi mục một thẻ; mục đang mở nằm trên URL (?tab=security). */
export const SettingsPage: React.FC = () => {
  const { t } = useLanguageStore();
  const { user } = useAuthStore();
  const [params, setParams] = useSearchParams();
  const raw = params.get('tab');
  const isRecruiter = user?.role === 'RECRUITER' || user?.role === 'ADMIN';
  const requested: Section = SECTIONS.includes(raw as Section) ? (raw as Section) : 'profile';
  // N38: mẫu tin nhắn chỉ cho nhà tuyển dụng
  const section: Section = requested === 'templates' && !isRecruiter ? 'profile' : requested;

  const items: { id: Section; label: string; desc: string; icon: LucideIcon }[] = [
    { id: 'profile', label: t.settingsPage.profileTab, desc: t.settingsPage.profileTabDesc, icon: UserRound },
    { id: 'security', label: t.settingsPage.securityTab, desc: t.settingsPage.securityTabDesc, icon: ShieldCheck },
    { id: 'preferences', label: t.settingsPage.preferencesTab, desc: t.settingsPage.preferencesTabDesc, icon: Globe },
    ...(isRecruiter
      ? [{ id: 'templates' as const, label: t.messageTemplates.tabLabel, desc: t.messageTemplates.tabDesc, icon: MessageSquareText }]
      : []),
  ];

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <PageHeader title={t.settingsPage.pageTitle} description={t.settingsPage.pageSubtitle} />

      <div className="flex flex-col gap-6 md:flex-row md:items-start">
        <nav aria-label={t.settingsPage.sections} className="flex shrink-0 flex-row gap-1 overflow-x-auto md:w-60 md:flex-col">
          {items.map((item) => {
            const active = item.id === section;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setParams(item.id === 'profile' ? {} : { tab: item.id }, { replace: true })}
                className={cn(
                  'flex min-h-14 shrink-0 cursor-pointer items-center gap-3 rounded-control border px-3.5 text-left transition-colors',
                  active
                    ? 'border-line bg-surface shadow-card'
                    : 'border-transparent hover:bg-brand-100',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'flex size-8 shrink-0 items-center justify-center rounded-control',
                    active ? 'bg-brand-200 text-brand-900' : 'bg-brand-100 text-brand-700',
                  )}
                >
                  <item.icon className="size-4" />
                </span>
                <span className="flex flex-col">
                  <span className={cn('text-sm text-ink', active ? 'font-bold' : 'font-semibold')}>{item.label}</span>
                  <span className="hidden text-xs text-muted md:block">{item.desc}</span>
                </span>
              </button>
            );
          })}
        </nav>

        <div className="min-w-0 flex-1">
          {/* key: người dùng đổi hoặc vừa lưu thì form tạo lại với giá trị mới (không cần effect đồng bộ) */}
          {section === 'profile' && (
            <ProfileSection
              key={[user?.id, user?.fullName, user?.phoneNumber, user?.title, user?.company, user?.bio].join('|')}
            />
          )}
          {section === 'security' && <SecuritySection />}
          {section === 'preferences' && <PreferencesSection />}
          {section === 'templates' && <MessageTemplatesSection />}
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
