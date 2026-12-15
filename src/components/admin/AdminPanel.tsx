import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  FolderKanban,
  Globe,
  KeyRound,
  Layers,
  LogOut,
  Mail,
  Monitor,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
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
import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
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

type AdminTab = 'projects' | 'comparisons' | 'inquiries';

const COVER_PRESETS = [
  {
    label: 'Hậu Tận Thế Preview',
    url: '/src/assets/images/hau_tan_the_preview_1796510376820.jpg',
  },
  {
    label: 'Duc English Preview',
    url: '/src/assets/images/ducenglish_preview.jpg',
  },
];

function slugifyTitle(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function validateSafeHttpUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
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
  const isGoogleAdmin = isAuthorizedAdmin(user);

  // Server API Auth session kept strictly in React memory (never persisted to localStorage)
  const [authChecking, setAuthChecking] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [authMode, setAuthMode] = useState<'env' | 'claimed' | 'setup_required'>('env');
  const [adminSession, setAdminSession] = useState<{
    token: string;
    username: string;
  } | null>(null);

  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginSubmitting, setLoginSubmitting] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('projects');
  const [inquiries, setInquiries] = useState<ClientInquiry[]>([]);

  // Quick Add Website form state
  const [pTitleVi, setPTitleVi] = useState('');
  const [pSlug, setPSlug] = useState('');
  const [slugEditedManually, setSlugEditedManually] = useState(false);
  const [pLiveUrl, setPLiveUrl] = useState('');
  const [pCover, setPCover] = useState(COVER_PRESETS[0].url);
  const [pClient, setPClient] = useState('');
  const [pCategory, setPCategory] = useState('Interactive Web');
  const [pTech, setPTech] = useState('React, TypeScript, Tailwind CSS');
  const [publishingProject, setPublishingProject] = useState(false);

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

  const safePreviewUrl = useMemo(() => {
    const validated = validateSafeHttpUrl(pLiveUrl);
    return validated && validated.length > 0 ? validated : null;
  }, [pLiveUrl]);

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

  const fetchAuthStatus = useCallback(async (token?: string) => {
    setAuthChecking(true);
    try {
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch('/api/admin/auth', { headers, cache: 'no-store' });
      const data = await res.json().catch(() => null);
      if (res.ok && data) {
        setNeedsSetup(Boolean(data.needsSetup));
        setAuthMode(data.mode || 'env');
        if (token && !data.authenticated) {
          setAdminSession(null);
        }
      }
    } catch {
      // Ignore transient network check errors
    } finally {
      setAuthChecking(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    void fetchAuthStatus(adminSession?.token);
  }, [open, adminSession?.token, fetchAuthStatus]);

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
    if (open && adminSession) {
      void handleCheckHealth();
    }
  }, [open, adminSession, handleCheckHealth]);

  useEffect(() => {
    if (!open || !adminSession || !isGoogleAdmin) return;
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
  }, [open, adminSession, isGoogleAdmin]);

  if (!open) return null;

  const handleServerAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const trimmedUser = loginUsername.trim();
    if (!trimmedUser || !loginPassword) {
      setLoginError(
        locale === 'vi'
          ? 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.'
          : 'Please enter both username and password.'
      );
      return;
    }

    setLoginSubmitting(true);
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: needsSetup ? 'setup' : 'login',
          username: trimmedUser,
          password: loginPassword,
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.status === 409 && data?.needsSetup) {
        setNeedsSetup(true);
        setAuthMode('setup_required');
        setLoginError(
          locale === 'vi'
            ? 'Môi trường chưa có biến ADMIN_USERNAME / ADMIN_PASSWORD. Bấm nút bên dưới một lần nữa để kích hoạt tài khoản.'
            : 'Admin env vars are unset. Submit once more to activate this account for preview.'
        );
        return;
      }
      if (!res.ok || !data?.token) {
        setLoginError(
          data?.message ||
            (locale === 'vi' ? 'Đăng nhập thất bại.' : 'Authentication failed.')
        );
        return;
      }
      setNeedsSetup(false);
      setAuthMode(data.mode || 'env');
      setAdminSession({ token: String(data.token), username: String(data.username) });
      setLoginPassword('');
      toast.success(
        locale === 'vi'
          ? `Đăng nhập thành công (${data.username}).`
          : `Signed in as ${data.username}.`
      );
    } catch {
      setLoginError(
        locale === 'vi'
          ? 'Không kết nối được tới /api/admin/auth.'
          : 'Failed to reach /api/admin/auth.'
      );
    } finally {
      setLoginSubmitting(false);
    }
  };

  const handleGoogleLink = async () => {
    try {
      await signInAdminWithGoogle();
      toast.success(
        locale === 'vi'
          ? 'Đã liên kết Google Firestore thành công!'
          : 'Google Firestore linked!'
      );
    } catch {
      toast.error(
        locale === 'vi' ? 'Liên kết Google thất bại.' : 'Google sign-in failed.'
      );
    }
  };

  const handleSignOutAll = async () => {
    setAdminSession(null);
    setLoginPassword('');
    if (user) {
      await signOutAdmin().catch(() => undefined);
    }
    toast.success(locale === 'vi' ? 'Đã đăng xuất khỏi trang quản trị.' : 'Signed out.');
  };

  const handleTitleChange = (val: string) => {
    setPTitleVi(val);
    if (!slugEditedManually) {
      setPSlug(slugifyTitle(val));
    }
  };

  const handleAddWebsite = async (e: FormEvent) => {
    e.preventDefault();
    if (!isGoogleAdmin) {
      toast.error(
        locale === 'vi'
          ? `Vui lòng bấm "Liên kết Google (${ADMIN_EMAIL})" ở góc trên để lưu lên Firestore.`
          : `Please link Google (${ADMIN_EMAIL}) first to save to Firestore.`
      );
      return;
    }

    const cleanSlug = slugifyTitle(pSlug || pTitleVi);
    if (cleanSlug.length < 2) {
      toast.error(
        locale === 'vi'
          ? 'Slug cần tối thiểu 2 ký tự chữ hoặc số.'
          : 'Slug must be at least 2 alphanumeric characters.'
      );
      return;
    }

    const validatedUrl = validateSafeHttpUrl(pLiveUrl);
    if (!validatedUrl) {
      toast.error(
        locale === 'vi'
          ? 'URL trang web phải bắt đầu bằng https:// hoặc http://.'
          : 'Website URL must start with https:// or http://.'
      );
      return;
    }

    const cleanCover = pCover.trim() || COVER_PRESETS[0].url;
    const isValidCover =
      cleanCover.startsWith('/src/assets/') ||
      cleanCover.startsWith('https://') ||
      cleanCover.startsWith('http://');
    if (!isValidCover) {
      toast.error(
        locale === 'vi'
          ? 'Ảnh bìa phải là link https:// hoặc đường dẫn /src/assets/...'
          : 'Cover image must be https:// or /src/assets/...'
      );
      return;
    }

    const cleanTitle = pTitleVi.trim().slice(0, 140);
    if (cleanTitle.length < 2) {
      toast.error(
        locale === 'vi' ? 'Tên trang web tối thiểu 2 ký tự.' : 'Website title is too short.'
      );
      return;
    }

    const parsedTech = pTech
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 8);

    setPublishingProject(true);
    try {
      await setDoc(doc(db, 'projects', cleanSlug), {
        slug: cleanSlug,
        titleVi: cleanTitle,
        titleEn: cleanTitle,
        categoryVi: (pCategory || 'Interactive Web').trim().slice(0, 80),
        categoryEn: (pCategory || 'Interactive Web').trim().slice(0, 80),
        clientName: (pClient || 'JackDEV Client').trim().slice(0, 100),
        year: '2026',
        coverImage: cleanCover.slice(0, 500),
        sandboxKey: 'live-url',
        liveUrl: validatedUrl.slice(0, 500),
        techStack: parsedTech.length > 0 ? parsedTech : ['React', 'TypeScript'],
        challengeVi: `Thiết kế và xây dựng trang web ${cleanTitle} chuẩn giao diện hiện đại, tương thích đa màn hình.`,
        challengeEn: `Design and engineer ${cleanTitle} with responsive UI and smooth production performance.`,
        processVi: `Triển khai bằng ${parsedTech.join(', ') || 'React & TypeScript'} tối ưu tốc độ tải và SEO.`,
        processEn: `Built with ${parsedTech.join(', ') || 'React & TypeScript'} focusing on speed and clean layout.`,
        resultVi: `Bàn giao sản phẩm live tại ${validatedUrl} chạy ổn định 60fps.`,
        resultEn: `Shipped live at ${validatedUrl} with smooth 60fps responsiveness.`,
        lighthouseScore: 98,
        loadTimeSec: '0.7s',
        fpsTarget: 60,
        deliveryDays: 7,
        orderIndex: projects.length + 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      toast.success(
        locale === 'vi'
          ? `Đã thêm trang web "${cleanTitle}" vào Portfolio!`
          : `Published "${cleanTitle}" to Portfolio!`
      );
      setPTitleVi('');
      setPSlug('');
      setSlugEditedManually(false);
      setPLiveUrl('');
      setPClient('');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `projects/${cleanSlug}`);
    } finally {
      setPublishingProject(false);
    }
  };

  const handleDeleteProject = async (id: string) => {
    if (!isGoogleAdmin) {
      toast.error(
        locale === 'vi'
          ? 'Cần liên kết Google Admin để xóa bản ghi Firestore.'
          : 'Link Google Admin to delete Firestore entries.'
      );
      return;
    }
    try {
      await deleteDoc(doc(db, 'projects', id));
      toast.success(locale === 'vi' ? 'Đã xóa trang web.' : 'Website deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `projects/${id}`);
    }
  };

  const handleAddComparison = async (e: FormEvent) => {
    e.preventDefault();
    if (!isGoogleAdmin) {
      toast.error(
        locale === 'vi'
          ? 'Vui lòng liên kết Google Admin để lưu cặp so sánh.'
          : 'Link Google Admin first.'
      );
      return;
    }
    const cleanSlug = slugifyTitle(cSlug || cTitleVi);
    if (cleanSlug.length < 2) return;
    const validatedUrl = validateSafeHttpUrl(cLiveUrl);
    if (cLiveUrl.trim() && !validatedUrl) {
      toast.error(locale === 'vi' ? 'Live URL không hợp lệ.' : 'Invalid Live URL.');
      return;
    }

    try {
      await setDoc(doc(db, 'comparisons', cleanSlug), {
        slug: cleanSlug,
        titleVi: cTitleVi.trim(),
        titleEn: (cTitleEn || cTitleVi).trim(),
        summaryVi: 'So sánh trực tiếp bản mẫu thiết kế và phiên bản web đã triển khai.',
        summaryEn: 'Direct visual comparison between design frame and deployed live build.',
        desktopImage: cDesktopImg.trim(),
        sandboxKey: 'live-url',
        liveUrl: validatedUrl || '',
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
    if (!isGoogleAdmin) return;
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
    <div
      data-testid="admin-workspace-page"
      className="min-h-screen bg-[#ECF6FD] text-[#0A2540]"
    >
      {/* Dedicated Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#0A2540]/12 bg-white/95 px-4 py-3 backdrop-blur-md sm:px-8 sm:py-4">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-[#0284C7]" />
            <div className="flex items-center gap-2 text-sm sm:text-base">
              <span className="font-display font-bold text-[#0A2540]">JackDEV</span>
              <span className="text-[#335470]">/</span>
              <span className="font-medium text-[#335470]">{copy.title}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {adminSession && (
              <>
                {isGoogleAdmin ? (
                  <span
                    data-testid="admin-google-linked-badge"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-600/25 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 whitespace-nowrap shrink-0"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Firestore: {user?.email}</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    data-testid="admin-link-google-btn"
                    onClick={() => void handleGoogleLink()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 whitespace-nowrap shrink-0"
                  >
                    <Globe className="h-3.5 w-3.5 text-amber-700" />
                    <span>{copy.signInBtn}</span>
                  </button>
                )}

                <button
                  type="button"
                  data-testid="admin-logout-btn"
                  onClick={() => void handleSignOutAll()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#0A2540]/18 bg-white px-3 py-1.5 text-xs font-semibold text-[#335470] hover:border-rose-400 hover:text-rose-700 whitespace-nowrap shrink-0"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>{copy.signOutBtn}</span>
                </button>
              </>
            )}

            <button
              type="button"
              data-testid="admin-back-portfolio-btn"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0284C7] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0369A1] whitespace-nowrap shrink-0 sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{copy.backToPortfolio}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1400px] px-4 py-8 sm:px-8 sm:py-10">
        {!adminSession ? (
          /* Gate 1: Server API Login Screen */
          <div className="mx-auto my-8 max-w-md rounded-2xl border border-[#0A2540]/14 bg-white p-6 shadow-xs sm:my-14 sm:p-8">
            <div className="flex items-center gap-2.5 text-[#0284C7]">
              <KeyRound className="h-5 w-5" />
              <span className="font-mono-tech text-xs font-semibold uppercase tracking-wide">
                {needsSetup
                  ? locale === 'vi'
                    ? 'Kích hoạt tài khoản quản trị lần đầu'
                    : 'First-Run Admin Setup'
                  : locale === 'vi'
                    ? 'Xác thực Quản trị viên'
                    : 'Admin Authentication'}
              </span>
            </div>

            <h1 className="mt-2 font-display text-2xl font-bold text-[#0A2540]">
              {copy.title}
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-[#335470]">
              {needsSetup
                ? locale === 'vi'
                  ? 'Môi trường chưa gắn biến ADMIN_USERNAME / ADMIN_PASSWORD. Nhập tài khoản và mật khẩu bạn muốn kích hoạt cho phiên máy chủ này.'
                  : 'Server environment variables are unset. Set the username and password to activate admin access for this server session.'
                : copy.subtitle}
            </p>

            {authChecking && (
              <p className="mt-2 font-mono-tech text-xs text-[#335470]">
                {locale === 'vi' ? 'Đang kiểm tra trạng thái API...' : 'Checking API status...'}
              </p>
            )}

            <form
              data-testid="admin-login-form"
              onSubmit={handleServerAuthSubmit}
              className="mt-5 space-y-4"
            >
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0A2540]">
                  {locale === 'vi' ? 'Tên đăng nhập' : 'Username'}
                </label>
                <input
                  type="text"
                  required
                  autoComplete="username"
                  data-testid="admin-username-input"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  placeholder={locale === 'vi' ? 'Nhập tài khoản quản trị' : 'Enter admin username'}
                  className="w-full rounded-lg border border-[#0A2540]/18 bg-[#F4FAFF] px-3.5 py-2.5 text-sm text-[#0A2540] outline-none focus:border-[#0284C7]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0A2540]">
                  {locale === 'vi' ? 'Mật khẩu' : 'Password'}
                </label>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  data-testid="admin-password-input"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full rounded-lg border border-[#0A2540]/18 bg-[#F4FAFF] px-3.5 py-2.5 text-sm text-[#0A2540] outline-none focus:border-[#0284C7]"
                />
              </div>

              {loginError && (
                <div
                  data-testid="admin-login-error"
                  className="rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
                >
                  {loginError}
                </div>
              )}

              <button
                type="submit"
                disabled={loginSubmitting || authChecking}
                data-testid="admin-login-submit-btn"
                className="w-full rounded-lg bg-[#0284C7] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1] disabled:opacity-60"
              >
                {loginSubmitting
                  ? locale === 'vi'
                    ? 'Đang xác thực...'
                    : 'Verifying...'
                  : needsSetup
                    ? locale === 'vi'
                      ? 'Kích hoạt & Đăng nhập'
                      : 'Activate & Sign In'
                    : locale === 'vi'
                      ? 'Đăng nhập Quản trị'
                      : 'Sign In to Admin'}
              </button>

              <p className="font-mono-tech text-[11px] leading-relaxed text-[#335470]">
                {locale === 'vi'
                  ? `Chế độ xác thực: ${authMode === 'env' ? 'Biến môi trường Vercel / Secrets' : authMode === 'claimed' ? 'Phiên kích hoạt scrypt' : 'Chờ kích hoạt lần đầu'}`
                  : `Auth Mode: ${authMode}`}
              </p>
            </form>
          </div>
        ) : (
          /* Gate 2: Authenticated Dedicated SaaS Admin Workspace */
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Sidebar Navigation (240px aesthetic) */}
            <aside className="lg:col-span-3">
              <div className="rounded-2xl border border-[#0A2540]/12 bg-white p-3">
                <div className="border-b border-[#0A2540]/10 px-3 pb-3 pt-1">
                  <div className="text-xs font-semibold text-[#335470]">
                    {locale === 'vi' ? 'Tài khoản đang vào' : 'Active Session'}
                  </div>
                  <div className="mt-0.5 font-mono-tech text-sm font-bold text-[#0A2540]">
                    {adminSession.username}
                  </div>
                </div>

                <nav className="mt-2 flex flex-row gap-1 overflow-x-auto lg:flex-col">
                  <button
                    type="button"
                    data-testid="admin-tab-projects"
                    onClick={() => setActiveTab('projects')}
                    className={`flex items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-left text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      activeTab === 'projects'
                        ? 'bg-[#0284C7] text-white'
                        : 'text-[#335470] hover:bg-[#F4FAFF] hover:text-[#0A2540]'
                    }`}
                  >
                    <FolderKanban className="h-4 w-4 shrink-0" />
                    <span>
                      {copy.tabs.projects} ({projects.length})
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid="admin-tab-comparisons"
                    onClick={() => setActiveTab('comparisons')}
                    className={`flex items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-left text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      activeTab === 'comparisons'
                        ? 'bg-[#0284C7] text-white'
                        : 'text-[#335470] hover:bg-[#F4FAFF] hover:text-[#0A2540]'
                    }`}
                  >
                    <Layers className="h-4 w-4 shrink-0" />
                    <span>
                      {copy.tabs.comparisons} ({comparisons.length})
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid="admin-tab-inquiries"
                    onClick={() => setActiveTab('inquiries')}
                    className={`flex items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-left text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      activeTab === 'inquiries'
                        ? 'bg-[#0284C7] text-white'
                        : 'text-[#335470] hover:bg-[#F4FAFF] hover:text-[#0A2540]'
                    }`}
                  >
                    <Mail className="h-4 w-4 shrink-0" />
                    <span>
                      {copy.tabs.inquiries} ({inquiries.length})
                    </span>
                  </button>
                </nav>
              </div>
            </aside>

            {/* Main Workspace Area */}
            <section className="space-y-6 lg:col-span-9">
              {user && !isGoogleAdmin && (
                <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-900">
                  {copy.unauthorized} ({user.email}) —{' '}
                  {locale === 'vi'
                    ? `Hãy liên kết đúng Gmail ${ADMIN_EMAIL} để ghi Firestore.`
                    : `Please link ${ADMIN_EMAIL} for Firestore write access.`}
                </div>
              )}

              {!user && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
                  <span>
                    {locale === 'vi'
                      ? `Để lưu trang web mới trực tiếp lên Firestore (đồng bộ mọi thiết bị), hãy liên kết tài khoản Google ${ADMIN_EMAIL} một lần.`
                      : `Link Google account (${ADMIN_EMAIL}) once to sync newly added websites to Firestore.`}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleGoogleLink()}
                    className="rounded-lg bg-[#0284C7] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0369A1] whitespace-nowrap shrink-0"
                  >
                    {copy.signInBtn}
                  </button>
                </div>
              )}

              {/* TAB 1: Quick Add Website + Live Iframe Preview */}
              {activeTab === 'projects' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                    {/* Left: Quick Add Form */}
                    <form
                      data-testid="admin-add-website-form"
                      onSubmit={handleAddWebsite}
                      className="space-y-4 rounded-2xl border border-[#0A2540]/12 bg-white p-5 sm:p-6 xl:col-span-6"
                    >
                      <div className="border-b border-[#0A2540]/10 pb-3">
                        <h2 className="font-display text-lg font-bold text-[#0A2540]">
                          {locale === 'vi'
                            ? 'Thêm trang web mới vào Portfolio'
                            : 'Add New Website to Portfolio'}
                        </h2>
                        <p className="mt-0.5 text-xs text-[#335470]">
                          {locale === 'vi'
                            ? 'Điền thông tin cơ bản bên dưới và xem thử giao diện web ngay ở khung bên phải.'
                            : 'Enter website details and verify live iframe rendering on the right.'}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <label className="mb-1 block text-xs font-semibold text-[#0A2540]">
                            {locale === 'vi' ? 'Tên trang web *' : 'Website Title *'}
                          </label>
                          <input
                            required
                            data-testid="admin-website-title-input"
                            placeholder={
                              locale === 'vi'
                                ? 'Ví dụ: Saigon Coffee Flagship'
                                : 'e.g. Saigon Coffee Flagship'
                            }
                            value={pTitleVi}
                            onChange={(e) => handleTitleChange(e.target.value)}
                            className="w-full rounded-lg border border-[#0A2540]/18 bg-[#F4FAFF] px-3.5 py-2.5 text-sm outline-none focus:border-[#0284C7]"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="mb-1 block text-xs font-semibold text-[#0A2540]">
                            {locale === 'vi' ? 'URL trang web live (https://...) *' : 'Live Website URL (https://...) *'}
                          </label>
                          <input
                            required
                            type="url"
                            data-testid="admin-website-url-input"
                            placeholder="https://example.vercel.app"
                            value={pLiveUrl}
                            onChange={(e) => setPLiveUrl(e.target.value)}
                            className="w-full rounded-lg border border-[#0A2540]/18 bg-[#F4FAFF] px-3.5 py-2.5 font-mono-tech text-sm outline-none focus:border-[#0284C7]"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-semibold text-[#0A2540]">
                            Slug ID
                          </label>
                          <input
                            required
                            data-testid="admin-website-slug-input"
                            placeholder="saigon-coffee"
                            value={pSlug}
                            onChange={(e) => {
                              setSlugEditedManually(true);
                              setPSlug(e.target.value);
                            }}
                            className="w-full rounded-lg border border-[#0A2540]/18 bg-[#F4FAFF] px-3.5 py-2.5 font-mono-tech text-sm outline-none focus:border-[#0284C7]"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-semibold text-[#0A2540]">
                            {locale === 'vi' ? 'Khách hàng / Brand' : 'Client / Brand'}
                          </label>
                          <input
                            placeholder="JackDEV Studio"
                            value={pClient}
                            onChange={(e) => setPClient(e.target.value)}
                            className="w-full rounded-lg border border-[#0A2540]/18 bg-[#F4FAFF] px-3.5 py-2.5 text-sm outline-none focus:border-[#0284C7]"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-semibold text-[#0A2540]">
                            {locale === 'vi' ? 'Danh mục' : 'Category'}
                          </label>
                          <input
                            placeholder="Interactive Web / SaaS"
                            value={pCategory}
                            onChange={(e) => setPCategory(e.target.value)}
                            className="w-full rounded-lg border border-[#0A2540]/18 bg-[#F4FAFF] px-3.5 py-2.5 text-sm outline-none focus:border-[#0284C7]"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-semibold text-[#0A2540]">
                            {locale === 'vi' ? 'Công nghệ (dấu phẩy)' : 'Tech Stack (comma)'}
                          </label>
                          <input
                            placeholder="React, TypeScript, Tailwind"
                            value={pTech}
                            onChange={(e) => setPTech(e.target.value)}
                            className="w-full rounded-lg border border-[#0A2540]/18 bg-[#F4FAFF] px-3.5 py-2.5 text-sm outline-none focus:border-[#0284C7]"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                            <label className="text-xs font-semibold text-[#0A2540]">
                              {locale === 'vi' ? 'Ảnh bìa (URL hoặc ảnh có sẵn)' : 'Cover Image'}
                            </label>
                            <div className="flex flex-wrap gap-1.5">
                              {COVER_PRESETS.map((preset) => (
                                <button
                                  key={preset.url}
                                  type="button"
                                  onClick={() => setPCover(preset.url)}
                                  className="rounded border border-[#0A2540]/15 bg-[#ECF6FD] px-2 py-0.5 text-[11px] font-medium text-[#0284C7] hover:bg-[#BAE6FD]"
                                >
                                  {preset.label}
                                </button>
                              ))}
                            </div>
                          </div>
                          <input
                            value={pCover}
                            onChange={(e) => setPCover(e.target.value)}
                            placeholder="/src/assets/images/..."
                            className="w-full rounded-lg border border-[#0A2540]/18 bg-[#F4FAFF] px-3.5 py-2.5 font-mono-tech text-xs outline-none focus:border-[#0284C7]"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={publishingProject}
                        data-testid="admin-publish-website-btn"
                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0284C7] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1] disabled:opacity-60"
                      >
                        <Plus className="h-4 w-4" />
                        <span>
                          {publishingProject
                            ? locale === 'vi'
                              ? 'Đang xuất bản...'
                              : 'Publishing...'
                            : locale === 'vi'
                              ? 'Lưu & Xuất bản lên Portfolio'
                              : 'Publish Website to Portfolio'}
                        </span>
                      </button>
                    </form>

                    {/* Right: Live Iframe Preview */}
                    <div
                      data-testid="admin-live-iframe-preview"
                      className="flex flex-col overflow-hidden rounded-2xl border border-[#0A2540]/12 bg-white xl:col-span-6"
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-[#0A2540]/10 bg-[#F4FAFF] px-4 py-3">
                        <div className="flex min-w-0 items-center gap-2">
                          <Monitor className="h-4 w-4 shrink-0 text-[#0284C7]" />
                          <span className="truncate font-mono-tech text-xs font-semibold text-[#0A2540]">
                            {safePreviewUrl ||
                              (locale === 'vi'
                                ? 'Khung xem trước Iframe (dán https:// để tải)'
                                : 'Live Iframe Preview (enter https:// URL)')}
                          </span>
                        </div>
                        {safePreviewUrl && (
                          <a
                            href={safePreviewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0284C7] hover:underline whitespace-nowrap shrink-0"
                          >
                            <span>{locale === 'vi' ? 'Mở tab mới' : 'Open'}</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>

                      <div className="relative flex min-h-[340px] flex-1 flex-col bg-[#ECF6FD]/50">
                        {safePreviewUrl ? (
                          <iframe
                            title={pTitleVi || 'Website Live Preview'}
                            src={safePreviewUrl}
                            data-testid="admin-preview-iframe"
                            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                            referrerPolicy="no-referrer"
                            className="h-full min-h-[340px] w-full flex-1 border-0 bg-white"
                          />
                        ) : (
                          <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
                            {pCover ? (
                              <img
                                src={pCover}
                                alt={pTitleVi || 'Cover preview'}
                                referrerPolicy="no-referrer"
                                className="mb-4 max-h-48 w-full max-w-sm rounded-xl border border-[#0A2540]/12 object-cover"
                              />
                            ) : null}
                            <div className="font-display text-base font-bold text-[#0A2540]">
                              {pTitleVi ||
                                (locale === 'vi' ? 'Chưa có URL xem trước' : 'No preview URL yet')}
                            </div>
                            <p className="mt-1 max-w-xs text-xs text-[#335470]">
                              {locale === 'vi'
                                ? 'Nhập URL bắt đầu bằng https:// ở ô bên trái để xem trang web chạy trực tiếp tại đây.'
                                : 'Enter a valid https:// URL on the left to inspect the live site here.'}
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="border-t border-[#0A2540]/10 bg-white px-4 py-2.5 text-[11px] text-[#335470]">
                        {locale === 'vi'
                          ? 'Lưu ý: Một số trang bên ngoài chặn nhúng iframe (X-Frame-Options) — khách vẫn mở xem trực tiếp qua nút Live trên Portfolio.'
                          : 'Note: Sites with X-Frame-Options may block inline framing; visitors can still open them externally.'}
                      </div>
                    </div>
                  </div>

                  {/* Website Inventory Table */}
                  <div className="overflow-hidden rounded-2xl border border-[#0A2540]/12 bg-white">
                    <div className="border-b border-[#0A2540]/10 px-5 py-3.5">
                      <h3 className="font-display text-base font-bold text-[#0A2540]">
                        {locale === 'vi'
                          ? `Danh sách trang web hiện có (${projects.length})`
                          : `Published Websites (${projects.length})`}
                      </h3>
                    </div>
                    <div className="divide-y divide-[#0A2540]/10">
                      {projects.map((p) => (
                        <div
                          key={p.id}
                          className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-[#0A2540]">{p.titleVi}</span>
                              <span className="font-mono-tech text-xs text-[#335470]">
                                · {p.fromFirestore ? 'Firestore' : 'Seed'} · {p.lighthouseScore}/100
                              </span>
                            </div>
                            {p.liveUrl && (
                              <a
                                href={p.liveUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-0.5 inline-flex items-center gap-1 font-mono-tech text-xs text-[#0284C7] hover:underline"
                              >
                                <span>{p.liveUrl}</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {p.liveUrl && (
                              <button
                                type="button"
                                onClick={() => setPLiveUrl(p.liveUrl || '')}
                                className="rounded-md border border-[#0A2540]/15 bg-[#F4FAFF] px-2.5 py-1 text-xs font-semibold text-[#0A2540] hover:border-[#0284C7]"
                              >
                                {locale === 'vi' ? 'Nạp vào Iframe' : 'Preview'}
                              </button>
                            )}
                            {p.fromFirestore && (
                              <button
                                type="button"
                                onClick={() => void handleDeleteProject(p.id)}
                                aria-label={`Delete ${p.titleVi}`}
                                className="rounded-md p-1.5 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: Figma Comparisons */}
              {activeTab === 'comparisons' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleAddComparison}
                    className="grid grid-cols-1 gap-3 rounded-2xl border border-[#0A2540]/12 bg-white p-5 sm:grid-cols-2"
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
                      <span>
                        {locale === 'vi' ? 'Thêm cặp so sánh Figma' : 'Publish Comparison Pair'}
                      </span>
                    </button>
                  </form>

                  <div className="space-y-2">
                    {comparisons.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between rounded-xl border border-[#0A2540]/12 bg-white px-4 py-3 text-sm"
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
                            onClick={() => void handleDeleteComparison(c.id)}
                            className="text-rose-600 hover:text-rose-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 3: Inquiries & Mail API Diagnostics */}
              {activeTab === 'inquiries' && (
                <div className="space-y-4">
                  <div
                    data-testid="admin-mail-diagnostics"
                    className="rounded-2xl border border-[#0A2540]/12 bg-white p-5"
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
                        <div className="mt-3 grid grid-cols-1 gap-2 rounded-lg border border-[#0A2540]/10 bg-[#F4FAFF] p-3 font-mono-tech text-xs sm:grid-cols-3">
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
                                  <code className="font-mono-tech font-semibold text-[#0284C7]">APPS_SCRIPT_WEBHOOK_URL</code> bằng link vừa copy (áp dụng cho Production & Preview) rồi nhấn <strong className="text-[#0A2540]">Redeploy</strong>.
                                </>
                              ) : (
                                <>
                                  In Vercel → <strong className="text-[#0A2540]">Settings → Environment Variables</strong>, add{' '}
                                  <code className="font-mono-tech font-semibold text-[#0284C7]">APPS_SCRIPT_WEBHOOK_URL</code> with the URL and <strong className="text-[#0A2540]">Redeploy</strong>.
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

                  {inquiries.length === 0 ? (
                    <div className="rounded-2xl border border-[#0A2540]/12 bg-white p-6 text-sm text-[#335470]">
                      {!isGoogleAdmin
                        ? locale === 'vi'
                          ? `Hãy liên kết Google (${ADMIN_EMAIL}) để xem danh sách yêu cầu từ Firestore.`
                          : `Link Google (${ADMIN_EMAIL}) to read Firestore client inquiries.`
                        : locale === 'vi'
                          ? 'Chưa có yêu cầu khách hàng nào được gửi.'
                          : 'No client inquiries submitted yet.'}
                    </div>
                  ) : (
                    inquiries.map((inq) => (
                      <div
                        key={inq.id}
                        className="rounded-xl border border-[#0A2540]/12 bg-white p-5"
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
                              void handleUpdateInquiryStatus(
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
                    ))
                  )}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
