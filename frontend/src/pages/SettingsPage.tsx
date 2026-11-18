import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Globe, LogOut, ShieldCheck, UserRound } from 'lucide-react';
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
} from '../ui';

type Section = 'profile' | 'security' | 'preferences';
const SECTIONS: Section[] = ['profile', 'security', 'preferences'];

const formatDate = (iso: string | undefined, lang: string) => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US', { month: 'long', year: 'numeric' });
};

/** Hồ sơ tài khoản: tên, chức danh, công ty, điện thoại, giới thiệu. */
function ProfileSection() {
  const { user, setUser } = useAuthStore();
  const { t, lang } = useLanguageStore();
  const initial = {
    fullName: user?.fullName ?? '',
    phoneNumber: user?.phoneNumber ?? '',
    title: user?.title ?? '',
    company: user?.company ?? '',
    bio: user?.bio ?? '',
  };
  const [form, setForm] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim()) {
      setError(t.settingsPage.fullNameRequired);
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const updated = await authService.updateProfile({
        fullName: form.fullName.trim(),
        phoneNumber: form.phoneNumber.trim() || undefined,
        title: form.title.trim() || undefined,
        company: form.company.trim() || undefined,
        bio: form.bio.trim() || undefined,
      });
      setUser(updated);
      toast.success(t.settingsPage.profileUpdatedSuccess);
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
          <Avatar name={user?.fullName} size="lg" />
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
          <Button variant="secondary" disabled={!dirty || saving} onClick={() => setForm(initial)}>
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
  const section: Section = SECTIONS.includes(raw as Section) ? (raw as Section) : 'profile';

  const items: { id: Section; label: string; desc: string; icon: LucideIcon }[] = [
    { id: 'profile', label: t.settingsPage.profileTab, desc: t.settingsPage.profileTabDesc, icon: UserRound },
    { id: 'security', label: t.settingsPage.securityTab, desc: t.settingsPage.securityTabDesc, icon: ShieldCheck },
    { id: 'preferences', label: t.settingsPage.preferencesTab, desc: t.settingsPage.preferencesTabDesc, icon: Globe },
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
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
