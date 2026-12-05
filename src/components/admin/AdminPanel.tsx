import {
  Activity,
  ChevronDown,
  ChevronUp,
  Copy,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { Dialog, Tabs } from 'radix-ui';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { getCopy } from '../../data/i18n';
import {
  ADMIN_EMAIL,
  db,
  handleFirestoreError,
  isAuthorizedAdmin,
  OperationType,
  signInAdminWithGoogle,
  signOutAdmin,
} from '../../lib/firebase';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import type { ClientInquiry, ComparisonPair, PortfolioProject } from '../../types/portfolio';

interface AdminPanelProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  projects: PortfolioProject[];
  comparisons: ComparisonPair[];
}

export function AdminPanel({
  open,
  onClose,
  user,
  projects,
  comparisons,
}: AdminPanelProps) {
  const locale = usePortfolioStore((s) => s.locale);
  const copy = getCopy(locale).admin;
  const isAdmin = isAuthorizedAdmin(user);

  const [inquiries, setInquiries] = useState<ClientInquiry[]>([]);

  // New project form state
  const [pSlug, setPSlug] = useState('');
  const [pTitleVi, setPTitleVi] = useState('');
  const [pTitleEn, setPTitleEn] = useState('');
  const [pClient, setPClient] = useState('');
  const [pCover, setPCover] = useState('/src/assets/images/hau_tan_the_preview_1796510376820.jpg');
  const [pLiveUrl, setPLiveUrl] = useState('');
  const [pTech, setPTech] = useState('React, TypeScript, Tailwind');

  // New comparison form state
  const [cSlug, setCSlug] = useState('');
  const [cTitleVi, setCTitleVi] = useState('');
  const [cTitleEn, setCTitleEn] = useState('');
  const [cDesktopImg, setCDesktopImg] = useState('/src/assets/images/ducenglish_preview.jpg');
  const [cLiveUrl, setCLiveUrl] = useState('');

  // API & Gmail diagnostic state
  const [healthLoading, setHealthLoading] = useState(false);
  const [healthStatus, setHealthStatus] = useState<{
    ok: boolean;
    httpStatus?: number;
    platform?: string;
    activeChannel?: 'apps_script' | 'smtp' | 'none';
    appsScriptConfigured?: boolean;
    smtpConfigured?: boolean;
    smtpUserValid?: boolean;
    smtpPasswordValid?: boolean;
    notifyEmailValid?: boolean;
    targetEmail?: string;
    error?: string;
  } | null>(null);
  const [testingMail, setTestingMail] = useState(false);
  const [testMailResult, setTestMailResult] = useState<{
    status: 'sent' | 'error' | 'config_required';
    message: string;
  } | null>(null);
  const [showScriptGuide, setShowScriptGuide] = useState(false);

  const APPS_SCRIPT_SNIPPET = `function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    MailApp.sendEmail({
      to: data.targetEmail || 'jacktayden@gmail.com',
      replyTo: data.replyTo || undefined,
      subject: data.subject || '[JackDEV] Yêu cầu dự án mới',
      htmlBody: data.htmlBody || data.notes || '',
      body: data.textBody || data.notes || ''
    });
    return ContentService
      .createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}`;

  const handleCheckHealth = useCallback(async () => {
    setHealthLoading(true);
    try {
      const res = await fetch('/api/health', { cache: 'no-store' });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || typeof data !== 'object') {
        setHealthStatus({
          ok: false,
          httpStatus: res.status,
          error:
            res.status === 404
              ? locale === 'vi'
                ? 'Không tìm thấy route /api/health (kiểm tra file api/health.ts & vercel.json).'
                : '/api/health returned 404 (check api/health.ts & vercel.json).'
              : `HTTP ${res.status}`,
        });
        return;
      }
      setHealthStatus({
        ok: Boolean(data.ok),
        httpStatus: res.status,
        platform: typeof data.platform === 'string' ? data.platform : undefined,
        activeChannel: data.activeChannel || 'none',
        appsScriptConfigured: Boolean(data.appsScriptConfigured),
        smtpConfigured: Boolean(data.smtpConfigured),
        smtpUserValid: data.smtpUserValid !== false,
        smtpPasswordValid: data.smtpPasswordValid !== false,
        notifyEmailValid: data.notifyEmailValid !== false,
        targetEmail: typeof data.targetEmail === 'string' ? data.targetEmail : ADMIN_EMAIL,
      });
    } catch {
      setHealthStatus({
        ok: false,
        error:
          locale === 'vi'
            ? 'Không kết nối được tới /api/health trên máy chủ.'
            : 'Unable to reach /api/health endpoint.',
      });
    } finally {
      setHealthLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    if (open && isAdmin) {
      void handleCheckHealth();
    }
  }, [open, isAdmin, handleCheckHealth]);

  useEffect(() => {
    if (!open || !isAdmin) return;
    const q = query(collection(db, 'inquiries'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const rows: ClientInquiry[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            clientName: String(data.clientName || ''),
            contactChannel: data.contactChannel || 'email',
            contactValue: String(data.contactValue || ''),
            referenceUrl: data.referenceUrl ? String(data.referenceUrl) : '',
            mockupPreview: data.mockupPreview ? String(data.mockupPreview) : '',
            budgetTier: String(data.budgetTier || ''),
            preferredCallSlot: data.preferredCallSlot ? String(data.preferredCallSlot) : '',
            notes: String(data.notes || ''),
            status: data.status || 'new',
          };
        });
        setInquiries(rows);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'inquiries')
    );
    return () => unsub();
  }, [open, isAdmin]);

  const handleSignIn = async () => {
    try {
      await signInAdminWithGoogle();
    } catch {
      toast.error(
        locale === 'vi' ? 'Đăng nhập Google thất bại.' : 'Google sign-in failed.'
      );
    }
  };

  const handleAddProject = async (e: FormEvent) => {
    e.preventDefault();
    const cleanSlug = pSlug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '-');
    if (cleanSlug.length < 2) return;

    try {
      await setDoc(doc(db, 'projects', cleanSlug), {
        slug: cleanSlug,
        titleVi: pTitleVi.trim(),
        titleEn: (pTitleEn || pTitleVi).trim(),
        categoryVi: 'Custom Showcase',
        categoryEn: 'Custom Showcase',
        clientName: pClient.trim() || 'Client Studio',
        year: '2026',
        coverImage: pCover.trim(),
        sandboxKey: 'live-url',
        liveUrl: pLiveUrl.trim(),
        techStack: pTech
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, 8),
        challengeVi: 'Chuyển đổi thiết kế Figma phức tạp thành sản phẩm web tương tác.',
        challengeEn: 'Translate complex Figma layouts into interactive web production.',
        processVi: 'Dựng React + TypeScript tối ưu hiệu năng và hiệu ứng cuộn mượt.',
        processEn: 'Engineered modular React + TypeScript architecture with fluid scroll motion.',
        resultVi: 'Đạt chuẩn 60fps và tốc độ tải dưới 1 giây.',
        resultEn: 'Achieved 60fps fluidity and sub-second page loading.',
        lighthouseScore: 98,
        loadTimeSec: '0.7s',
        fpsTarget: 60,
        deliveryDays: 7,
        orderIndex: projects.length + 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      toast.success(locale === 'vi' ? 'Đã lưu dự án lên Firestore!' : 'Project published!');
      setPSlug('');
      setPTitleVi('');
      setPTitleEn('');
      setPClient('');
      setPLiveUrl('');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `projects/${cleanSlug}`);
    }
  };

  const handleDeleteProject = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'projects', id));
      toast.success(locale === 'vi' ? 'Đã xóa dự án.' : 'Project deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `projects/${id}`);
    }
  };

  const handleAddComparison = async (e: FormEvent) => {
    e.preventDefault();
    const cleanSlug = cSlug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '-');
    if (cleanSlug.length < 2) return;

    try {
      await setDoc(doc(db, 'comparisons', cleanSlug), {
        slug: cleanSlug,
        titleVi: cTitleVi.trim(),
        titleEn: (cTitleEn || cTitleVi).trim(),
        summaryVi: 'So sánh trực tiếp bản mẫu thiết kế và phiên bản web đã triển khai.',
        summaryEn: 'Direct visual comparison between design frame and deployed live build.',
        desktopImage: cDesktopImg.trim(),
        sandboxKey: 'live-url',
        liveUrl: cLiveUrl.trim(),
        fidelityPercent: '99.5%',
        turnaroundDays: 7,
        pins: [],
        orderIndex: comparisons.length + 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      toast.success(locale === 'vi' ? 'Đã thêm cặp so sánh!' : 'Comparison pair added!');
      setCSlug('');
      setCTitleVi('');
      setCTitleEn('');
      setCLiveUrl('');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `comparisons/${cleanSlug}`);
    }
  };

  const handleDeleteComparison = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'comparisons', id));
      toast.success(locale === 'vi' ? 'Đã xóa cặp so sánh.' : 'Comparison deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `comparisons/${id}`);
    }
  };

  const handleUpdateInquiryStatus = async (
    id: string,
    status: ClientInquiry['status']
  ) => {
    try {
      await updateDoc(doc(db, 'inquiries', id), {
        status,
        updatedAt: serverTimestamp(),
      });
      toast.success('Updated');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `inquiries/${id}`);
    }
  };

  const handleSendTestMail = async () => {
    setTestingMail(true);
    setTestMailResult(null);
    try {
      const res = await fetch('/api/inquiries/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientName: 'JackDEV Admin Test',
          contactChannel: 'email',
          contactValue: ADMIN_EMAIL,
          budgetTier: 'Diagnostic',
          notes: 'Kiểm tra kết nối gửi thông báo email tự động từ hệ thống JackDEV.',
          locale,
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.status === 404) {
        const msg =
          locale === 'vi'
            ? 'API /api/inquiries/notify trả về 404. Hãy deploy lại với vercel.json mới.'
            : '/api/inquiries/notify returned 404. Redeploy with updated vercel.json.';
        setTestMailResult({ status: 'error', message: msg });
        toast.error(msg);
        return;
      }
      if (data?.emailStatus === 'sent') {
        const via = data.channel === 'apps_script' ? 'Google Apps Script' : 'Gmail SMTP';
        const msg =
          locale === 'vi'
            ? `Đã gửi email thử thành công tới ${data.targetEmail || ADMIN_EMAIL} qua ${via}!`
            : `Test email sent to ${data.targetEmail || ADMIN_EMAIL} via ${via}!`;
        setTestMailResult({ status: 'sent', message: msg });
        toast.success(msg);
        void handleCheckHealth();
        return;
      }
      if (data?.emailStatus === 'config_required') {
        const msg =
          locale === 'vi'
            ? 'Server chưa có APPS_SCRIPT_WEBHOOK_URL (khuyên dùng trên Vercel) hoặc Gmail SMTP.'
            : 'Server is missing APPS_SCRIPT_WEBHOOK_URL (recommended on Vercel) or Gmail SMTP.';
        setTestMailResult({ status: 'config_required', message: msg });
        setShowScriptGuide(true);
        toast.info(msg);
        return;
      }
      const errMsg =
        data?.reason === 'apps_script_access_denied'
          ? locale === 'vi'
            ? 'Apps Script bị chặn quyền truy cập: hãy chọn "Who has access: Anyone" khi Deploy.'
            : 'Apps Script access denied: redeploy Web App with "Who has access: Anyone".'
          : data?.reason === 'auth_failed'
            ? locale === 'vi'
              ? 'Gmail SMTP bị từ chối đăng nhập (IP cloud Vercel hay bị chặn 535) — hãy chuyển sang Google Apps Script bên dưới.'
              : 'Gmail SMTP auth failed (cloud IP blocked by Google) — switch to Google Apps Script below.'
            : data?.message ||
              (locale === 'vi' ? 'Gửi email thử thất bại.' : 'Test email delivery failed.');
      setTestMailResult({ status: 'error', message: errMsg });
      toast.error(errMsg);
    } catch {
      const msg =
        locale === 'vi'
          ? 'Lỗi kết nối tới /api/inquiries/notify.'
          : 'Network error reaching /api/inquiries/notify.';
      setTestMailResult({ status: 'error', message: msg });
      toast.error(msg);
    } finally {
      setTestingMail(false);
    }
  };

  const handleCopyAppsScript = async () => {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_SNIPPET);
      toast.success(
        locale === 'vi'
          ? 'Đã sao chép mã Google Apps Script!'
          : 'Google Apps Script snippet copied!'
      );
    } catch {
      toast.error(locale === 'vi' ? 'Không thể sao chép tự động.' : 'Copy failed.');
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={(v) => !v && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#0A2540]/60" />
        <Dialog.Content className="fixed inset-4 z-50 mx-auto flex max-w-[1060px] flex-col overflow-hidden rounded-2xl border border-[#0A2540]/15 bg-white text-[#0A2540] shadow-2xl md:inset-8">
          <div className="flex items-center justify-between border-b border-[#0A2540]/12 px-6 py-4">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 text-[#0284C7]" />
              <Dialog.Title className="font-display text-xl font-bold">
                {copy.title}
              </Dialog.Title>
            </div>
            <div className="flex items-center gap-3">
              {user && (
                <button
                  type="button"
                  onClick={() => signOutAdmin()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#0A2540]/15 bg-[#F4FAFF] px-3.5 py-2 text-sm text-[#335470] hover:text-[#0A2540]"
                >
                  <LogOut className="h-4 w-4" />
                  <span>{copy.signOutBtn}</span>
                </button>
              )}
              <Dialog.Close className="rounded-lg border border-[#0A2540]/15 bg-[#F4FAFF] p-2 text-[#335470] hover:text-[#0A2540]">
                <X className="h-4 w-4" />
              </Dialog.Close>
            </div>
          </div>

          <div className="studio-scroll flex-1 overflow-y-auto bg-[#F4FAFF] p-6">
            {!user ? (
              <div className="mx-auto my-12 max-w-md rounded-2xl border border-[#0A2540]/15 bg-white p-8 text-center shadow-sm">
                <p className="text-base text-[#335470]">{copy.subtitle}</p>
                <p className="mt-2 font-mono-tech text-sm font-semibold text-[#0284C7]">
                  Admin: {ADMIN_EMAIL}
                </p>
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="mt-6 w-full rounded-lg bg-[#0284C7] px-5 py-3 text-base font-semibold text-white hover:bg-[#0369A1]"
                >
                  {copy.signInBtn}
                </button>
              </div>
            ) : !isAdmin ? (
              <div className="mx-auto my-12 max-w-md rounded-2xl border border-rose-300 bg-rose-50 p-6 text-center text-base text-rose-900">
                <p>{copy.unauthorized}</p>
                <p className="mt-2 font-mono-tech text-sm">{user.email}</p>
              </div>
            ) : (
              <Tabs.Root defaultValue="inquiries" className="space-y-6">
                <Tabs.List className="flex flex-wrap gap-2 border-b border-[#0A2540]/12 pb-3">
                  <Tabs.Trigger
                    value="inquiries"
                    className="rounded-lg px-4 py-2 text-sm font-medium text-[#335470] data-[state=active]:bg-[#0284C7] data-[state=active]:text-white"
                  >
                    {copy.tabs.inquiries} ({inquiries.length})
                  </Tabs.Trigger>
                  <Tabs.Trigger
                    value="projects"
                    className="rounded-lg px-4 py-2 text-sm font-medium text-[#335470] data-[state=active]:bg-[#0284C7] data-[state=active]:text-white"
                  >
                    {copy.tabs.projects} ({projects.length})
                  </Tabs.Trigger>
                  <Tabs.Trigger
                    value="comparisons"
                    className="rounded-lg px-4 py-2 text-sm font-medium text-[#335470] data-[state=active]:bg-[#0284C7] data-[state=active]:text-white"
                  >
                    {copy.tabs.comparisons} ({comparisons.length})
                  </Tabs.Trigger>
                </Tabs.List>

                <Tabs.Content value="inquiries" className="space-y-4">
                  <div
                    data-testid="admin-mail-diagnostics"
                    className="rounded-xl border border-[#0A2540]/15 bg-white p-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <Activity className="h-4 w-4 text-[#0284C7]" />
                          <h3 className="font-display text-base font-bold text-[#0A2540]">
                            {locale === 'vi'
                              ? 'Kiểm tra API & Kết nối Gmail trên Vercel'
                              : 'API & Gmail Delivery Diagnostics'}
                          </h3>
                        </div>
                        <p className="mt-1 text-sm text-[#335470]">
                          {locale === 'vi'
                            ? 'Giữ nguyên .gitignore để bảo mật GitHub. Chỉ cần dán 1 link Google Apps Script vào Vercel là bắn thẳng vào Gmail, không bị chặn IP.'
                            : 'Keep .gitignore blocking .env files on GitHub. Paste one Google Apps Script Web App URL in Vercel for reliable Gmail delivery.'}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          data-testid="admin-check-health-btn"
                          onClick={() => void handleCheckHealth()}
                          disabled={healthLoading}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#0A2540]/15 bg-[#F4FAFF] px-3 py-2 text-xs font-semibold text-[#0A2540] hover:border-[#0284C7] disabled:opacity-60"
                        >
                          <RefreshCw className={`h-3.5 w-3.5 ${healthLoading ? 'animate-spin' : ''}`} />
                          <span>{locale === 'vi' ? 'Kiểm tra /api/health' : 'Check /api/health'}</span>
                        </button>
                        <button
                          type="button"
                          data-testid="admin-send-test-mail-btn"
                          onClick={() => void handleSendTestMail()}
                          disabled={testingMail}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0284C7] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0369A1] disabled:opacity-60"
                        >
                          <Mail className="h-3.5 w-3.5" />
                          <span>
                            {testingMail
                              ? locale === 'vi'
                                ? 'Đang gửi thử...'
                                : 'Sending...'
                              : locale === 'vi'
                                ? 'Gửi email thử ngay'
                                : 'Send Test Email'}
                          </span>
                        </button>
                      </div>
                    </div>

                    {healthStatus && (
                      <>
                        <div className="mt-3 grid grid-cols-1 gap-2 rounded-lg border border-[#0A2540]/10 bg-[#F4FAFF] p-3 text-xs font-mono-tech sm:grid-cols-3">
                          <div>
                            <span className="text-[#335470]">API Runtime: </span>
                            <span className="font-semibold text-[#0A2540]">
                              {healthStatus.ok
                                ? `${healthStatus.platform || 'api'} (HTTP 200)`
                                : healthStatus.error || 'Error'}
                            </span>
                          </div>
                          <div>
                            <span className="text-[#335470]">Mail Channel: </span>
                            <span className="font-semibold text-[#0284C7]">
                              {healthStatus.activeChannel === 'apps_script'
                                ? 'Apps Script (Primary)'
                                : healthStatus.activeChannel === 'smtp'
                                  ? 'Gmail SMTP (Fallback)'
                                  : 'Not Configured'}
                            </span>
                          </div>
                          <div>
                            <span className="text-[#335470]">Target: </span>
                            <span className="font-semibold text-[#0A2540]">
                              {healthStatus.targetEmail || ADMIN_EMAIL}
                            </span>
                          </div>
                        </div>
                        {(healthStatus.notifyEmailValid === false ||
                          (healthStatus.smtpConfigured &&
                            (healthStatus.smtpUserValid === false ||
                              healthStatus.smtpPasswordValid === false))) && (
                          <div className="mt-2 rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900">
                            {locale === 'vi' ? (
                              <span>
                                Phát hiện biến môi trường trên Vercel điền nhầm ô:{' '}
                                {healthStatus.notifyEmailValid === false &&
                                  'INQUIRY_NOTIFY_EMAIL phải là email nhận (vd: jacktayden@gmail.com), không được nhập mật khẩu ứng dụng. '}
                                {healthStatus.smtpUserValid === false &&
                                  'GMAIL_USER phải là địa chỉ Gmail hợp lệ. '}
                                {healthStatus.smtpPasswordValid === false &&
                                  'GMAIL_APP_PASSWORD phải là App Password 16 ký tự (không chứa @).'}
                              </span>
                            ) : (
                              <span>
                                Environment variable mismatch detected on Vercel:{' '}
                                {healthStatus.notifyEmailValid === false &&
                                  'INQUIRY_NOTIFY_EMAIL must be a valid email address. '}
                                {healthStatus.smtpUserValid === false &&
                                  'GMAIL_USER must be a valid Gmail address. '}
                                {healthStatus.smtpPasswordValid === false &&
                                  'GMAIL_APP_PASSWORD must be a 16-char App Password.'}
                              </span>
                            )}
                          </div>
                        )}
                      </>
                    )}

                    {testMailResult && (
                      <div
                        className={`mt-3 rounded-lg border px-3.5 py-2.5 text-sm ${
                          testMailResult.status === 'sent'
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                            : testMailResult.status === 'config_required'
                              ? 'border-amber-300 bg-amber-50 text-amber-900'
                              : 'border-rose-300 bg-rose-50 text-rose-900'
                        }`}
                      >
                        {testMailResult.message}
                      </div>
                    )}

                    <div className="mt-3 border-t border-[#0A2540]/10 pt-3">
                      <button
                        type="button"
                        onClick={() => setShowScriptGuide((v) => !v)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0284C7] hover:underline"
                      >
                        {showScriptGuide ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                        <span>
                          {locale === 'vi'
                            ? 'Hướng dẫn 3 bước gắn Google Apps Script lên Vercel (Không bị chặn SMTP)'
                            : '3-Step Google Apps Script Setup for Vercel (Bypass SMTP Blocks)'}
                        </span>
                      </button>

                      {showScriptGuide && (
                        <div
                          data-testid="admin-apps-script-guide"
                          className="mt-3 space-y-3 rounded-lg border border-[#0A2540]/12 bg-[#F4FAFF] p-4 text-xs text-[#0A2540]"
                        >
                          <ol className="list-decimal space-y-1.5 pl-4 leading-relaxed text-[#335470]">
                            <li>
                              {locale === 'vi' ? (
                                <>
                                  Vào <strong className="text-[#0A2540]">script.google.com</strong> (đăng nhập bằng{' '}
                                  <span className="font-mono-tech text-[#0284C7]">{ADMIN_EMAIL}</span>) → tạo dự án mới và dán đoạn mã bên dưới.
                                </>
                              ) : (
                                <>
                                  Open <strong className="text-[#0A2540]">script.google.com</strong> signed in as{' '}
                                  <span className="font-mono-tech text-[#0284C7]">{ADMIN_EMAIL}</span> → create a new project and paste the code below.
                                </>
                              )}
                            </li>
                            <li>
                              {locale === 'vi' ? (
                                <>
                                  Nhấn <strong className="text-[#0A2540]">Deploy → New deployment → Web app</strong>, chọn{' '}
                                  <em>Execute as: Me</em> và <strong className="text-[#0A2540]">Who has access: Anyone</strong>, sau đó cấp quyền gửi mail và sao chép URL <code className="font-mono-tech">/exec</code>.
                                </>
                              ) : (
                                <>
                                  Click <strong className="text-[#0A2540]">Deploy → New deployment → Web app</strong>, set{' '}
                                  <em>Execute as: Me</em> and <strong className="text-[#0A2540]">Who has access: Anyone</strong>, authorize mail access, and copy the <code className="font-mono-tech">/exec</code> URL.
                                </>
                              )}
                            </li>
                            <li>
                              {locale === 'vi' ? (
                                <>
                                  Trên Vercel → <strong className="text-[#0A2540]">Settings → Environment Variables</strong>, thêm{' '}
                                  <code className="font-mono-tech font-semibold text-[#0284C7]">APPS_SCRIPT_WEBHOOK_URL</code> bằng link vừa copy (áp dụng cho Production & Preview) rồi nhấn <strong className="text-[#0A2540]">Redeploy</strong>. Mỗi lần bạn push GitHub, Vercel tự giữ biến này mà không cần nhập lại.
                                </>
                              ) : (
                                <>
                                  In Vercel → <strong className="text-[#0A2540]">Settings → Environment Variables</strong>, add{' '}
                                  <code className="font-mono-tech font-semibold text-[#0284C7]">APPS_SCRIPT_WEBHOOK_URL</code> with the URL and <strong className="text-[#0A2540]">Redeploy</strong>. Future GitHub pushes automatically keep this variable.
                                </>
                              )}
                            </li>
                          </ol>

                          <div className="relative">
                            <div className="flex items-center justify-between rounded-t-lg border border-b-0 border-[#0A2540]/15 bg-white px-3 py-2">
                              <span className="font-mono-tech text-[11px] font-semibold text-[#335470]">
                                Code.gs (Google Apps Script)
                              </span>
                              <button
                                type="button"
                                data-testid="admin-copy-apps-script-btn"
                                onClick={() => void handleCopyAppsScript()}
                                className="inline-flex items-center gap-1 rounded bg-[#0284C7] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0369A1]"
                              >
                                <Copy className="h-3 w-3" />
                                <span>{locale === 'vi' ? 'Copy mã' : 'Copy Code'}</span>
                              </button>
                            </div>
                            <pre className="overflow-x-auto rounded-b-lg border border-[#0A2540]/15 bg-[#0A2540] p-3 font-mono-tech text-[11px] leading-relaxed text-[#E0F2FE]">
                              {APPS_SCRIPT_SNIPPET}
                            </pre>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {inquiries.length === 0 && (
                    <p className="text-base text-[#335470]">
                      {locale === 'vi'
                        ? 'Chưa có yêu cầu khách hàng nào được gửi.'
                        : 'No client inquiries submitted yet.'}
                    </p>
                  )}
                  {inquiries.map((inq) => (
                    <div
                      key={inq.id}
                      className="rounded-xl border border-[#0A2540]/12 bg-white p-5 shadow-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-display text-base font-bold">
                            {inq.clientName}
                          </span>
                          <span className="ml-2 font-mono-tech text-sm font-semibold text-[#0284C7]">
                            [{inq.contactChannel}] {inq.contactValue}
                          </span>
                        </div>
                        <select
                          value={inq.status}
                          onChange={(e) =>
                            handleUpdateInquiryStatus(
                              inq.id,
                              e.target.value as ClientInquiry['status']
                            )
                          }
                          className="rounded-lg border border-[#0A2540]/15 bg-[#F4FAFF] px-3 py-1.5 text-sm"
                        >
                          <option value="new">New</option>
                          <option value="contacted">Contacted</option>
                          <option value="booked">Booked</option>
                          <option value="archived">Archived</option>
                        </select>
                      </div>
                      <p className="mt-2 text-base text-[#335470]">{inq.notes}</p>
                      <div className="mt-2 flex flex-wrap gap-4 font-mono-tech text-sm text-[#335470]">
                        <span>Budget: {inq.budgetTier}</span>
                        {inq.preferredCallSlot && <span>Call: {inq.preferredCallSlot}</span>}
                        {inq.referenceUrl && (
                          <a
                            href={inq.referenceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-[#0284C7] underline"
                          >
                            Reference URL
                          </a>
                        )}
                      </div>
                      {inq.mockupPreview && (
                        <img
                          src={inq.mockupPreview}
                          alt="Client mockup"
                          className="mt-3 max-h-40 rounded-lg border border-[#0A2540]/15 object-contain"
                        />
                      )}
                    </div>
                  ))}
                </Tabs.Content>

                <Tabs.Content value="projects" className="space-y-6">
                  <form
                    onSubmit={handleAddProject}
                    className="grid grid-cols-1 gap-3 rounded-xl border border-[#0A2540]/12 bg-white p-5 sm:grid-cols-2"
                  >
                    <input
                      required
                      placeholder="Slug (e.g. nova-ai)"
                      value={pSlug}
                      onChange={(e) => setPSlug(e.target.value)}
                      className="rounded-lg border border-[#0A2540]/15 bg-[#F4FAFF] px-3.5 py-2.5 text-sm"
                    />
                    <input
                      required
                      placeholder="Client Name"
                      value={pClient}
                      onChange={(e) => setPClient(e.target.value)}
                      className="rounded-lg border border-[#0A2540]/15 bg-[#F4FAFF] px-3.5 py-2.5 text-sm"
                    />
                    <input
                      required
                      placeholder="Title (VI)"
                      value={pTitleVi}
                      onChange={(e) => setPTitleVi(e.target.value)}
                      className="rounded-lg border border-[#0A2540]/15 bg-[#F4FAFF] px-3.5 py-2.5 text-sm"
                    />
                    <input
                      placeholder="Title (EN)"
                      value={pTitleEn}
                      onChange={(e) => setPTitleEn(e.target.value)}
                      className="rounded-lg border border-[#0A2540]/15 bg-[#F4FAFF] px-3.5 py-2.5 text-sm"
                    />
                    <input
                      placeholder="Cover image URL or /src/assets/..."
                      value={pCover}
                      onChange={(e) => setPCover(e.target.value)}
                      className="rounded-lg border border-[#0A2540]/15 bg-[#F4FAFF] px-3.5 py-2.5 text-sm"
                    />
                    <input
                      placeholder="Live Website URL (https://...)"
                      value={pLiveUrl}
                      onChange={(e) => setPLiveUrl(e.target.value)}
                      className="rounded-lg border border-[#0A2540]/15 bg-[#F4FAFF] px-3.5 py-2.5 text-sm"
                    />
                    <input
                      placeholder="Tech stack (comma separated)"
                      value={pTech}
                      onChange={(e) => setPTech(e.target.value)}
                      className="rounded-lg border border-[#0A2540]/15 bg-[#F4FAFF] px-3.5 py-2.5 text-sm sm:col-span-2"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0284C7] px-4 py-2.5 text-sm font-semibold text-white sm:col-span-2"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Publish Project to Firestore</span>
                    </button>
                  </form>

                  <div className="space-y-2">
                    {projects.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between rounded-lg border border-[#0A2540]/12 bg-white px-4 py-3 text-sm"
                      >
                        <span>
                          {p.titleVi}{' '}
                          {!p.fromFirestore && (
                            <span className="text-[#335470]">(Built-in Seed)</span>
                          )}
                        </span>
                        {p.fromFirestore && (
                          <button
                            type="button"
                            onClick={() => handleDeleteProject(p.id)}
                            className="text-rose-600 hover:text-rose-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </Tabs.Content>

                <Tabs.Content value="comparisons" className="space-y-6">
                  <form
                    onSubmit={handleAddComparison}
                    className="grid grid-cols-1 gap-3 rounded-xl border border-[#0A2540]/12 bg-white p-5 sm:grid-cols-2"
                  >
                    <input
                      required
                      placeholder="Comparison Slug (e.g. brand-x)"
                      value={cSlug}
                      onChange={(e) => setCSlug(e.target.value)}
                      className="rounded-lg border border-[#0A2540]/15 bg-[#F4FAFF] px-3.5 py-2.5 text-sm"
                    />
                    <input
                      required
                      placeholder="Title (VI)"
                      value={cTitleVi}
                      onChange={(e) => setCTitleVi(e.target.value)}
                      className="rounded-lg border border-[#0A2540]/15 bg-[#F4FAFF] px-3.5 py-2.5 text-sm"
                    />
                    <input
                      placeholder="Title (EN)"
                      value={cTitleEn}
                      onChange={(e) => setCTitleEn(e.target.value)}
                      className="rounded-lg border border-[#0A2540]/15 bg-[#F4FAFF] px-3.5 py-2.5 text-sm"
                    />
                    <input
                      placeholder="Figma Image URL"
                      value={cDesktopImg}
                      onChange={(e) => setCDesktopImg(e.target.value)}
                      className="rounded-lg border border-[#0A2540]/15 bg-[#F4FAFF] px-3.5 py-2.5 text-sm"
                    />
                    <input
                      placeholder="Live Web URL (https://...)"
                      value={cLiveUrl}
                      onChange={(e) => setCLiveUrl(e.target.value)}
                      className="rounded-lg border border-[#0A2540]/15 bg-[#F4FAFF] px-3.5 py-2.5 text-sm sm:col-span-2"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0284C7] px-4 py-2.5 text-sm font-semibold text-white sm:col-span-2"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Publish Comparison Pair</span>
                    </button>
                  </form>

                  <div className="space-y-2">
                    {comparisons.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between rounded-lg border border-[#0A2540]/12 bg-white px-4 py-3 text-sm"
                      >
                        <span>
                          {c.titleVi}{' '}
                          {!c.fromFirestore && (
                            <span className="text-[#335470]">(Built-in Seed)</span>
                          )}
                        </span>
                        {c.fromFirestore && (
                          <button
                            type="button"
                            onClick={() => handleDeleteComparison(c.id)}
                            className="text-rose-600 hover:text-rose-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </Tabs.Content>
              </Tabs.Root>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
