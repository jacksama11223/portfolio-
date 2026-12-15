import { CalendarClock, Mail, MessageCircle, Send } from 'lucide-react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { type FormEvent, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { getCopy } from '../../data/i18n';
import { audioEngine } from '../../lib/audioEngine';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { BlurReveal } from '../motion/BlurReveal';
import { KineticHeading } from '../motion/KineticHeading';
import { ScrambleText } from '../motion/ScrambleText';
import { SplittingText } from '../motion/SplittingText';

const BUDGET_OPTIONS = [
  '10M – 25M VND / $500 – $1,000',
  '25M – 50M VND / $1,000 – $2,200',
  '50M+ VND / $2,200+',
];

export function ConversionHub() {
  const locale = usePortfolioStore((s) => s.locale);
  const prefilledQuote = usePortfolioStore((s) => s.prefilledQuote);
  const setPrefilledQuote = usePortfolioStore((s) => s.setPrefilledQuote);
  const copy = getCopy(locale).cta;

  const [clientName, setClientName] = useState('');
  const [contactChannel, setContactChannel] = useState<'email' | 'zalo' | 'telegram'>('zalo');
  const [contactValue, setContactValue] = useState('');
  const [referenceUrl, setReferenceUrl] = useState('');
  const [mockupPreview, setMockupPreview] = useState('');
  const [budgetTier, setBudgetTier] = useState(BUDGET_OPTIONS[1]);
  const [preferredCallSlot, setPreferredCallSlot] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deliveryFeedback, setDeliveryFeedback] = useState<{
    status: 'sent' | 'config_required' | 'smtp_error' | 'apps_script_error' | 'endpoint_missing';
    targetEmail: string;
    reason?: string;
    detailCode?: string;
  } | null>(null);

  useEffect(() => {
    if (!prefilledQuote) return;
    if (prefilledQuote.referenceUrl) setReferenceUrl(prefilledQuote.referenceUrl);
    if (prefilledQuote.mockupPreview) setMockupPreview(prefilledQuote.mockupPreview);
    if (prefilledQuote.budgetTier && BUDGET_OPTIONS.includes(prefilledQuote.budgetTier)) {
      setBudgetTier(prefilledQuote.budgetTier);
    }
    if (prefilledQuote.notes) {
      setNotes(prefilledQuote.notes);
    } else if (prefilledQuote.projectTitle) {
      setNotes((prev) =>
        prev
          ? prev
          : `${locale === 'vi' ? 'Quan tâm triển khai theo:' : 'Interested in:'} ${
              prefilledQuote.projectTitle
            }`
      );
    }
  }, [prefilledQuote, locale]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (clientName.trim().length < 2 || contactValue.trim().length < 3 || notes.trim().length < 3) {
      toast.error(
        locale === 'vi'
          ? 'Vui lòng điền đầy đủ họ tên, thông tin liên hệ và mô tả ý tưởng.'
          : 'Please fill in your name, contact handle, and brief project notes.'
      );
      return;
    }

    const trimmedUrl = referenceUrl.trim();
    if (trimmedUrl) {
      try {
        const u = new URL(trimmedUrl);
        if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new Error();
      } catch {
        toast.error(
          locale === 'vi'
            ? 'Link tham chiếu cần bắt đầu bằng http:// hoặc https://'
            : 'Reference URL must start with http:// or https://'
        );
        return;
      }
    }

    setSubmitting(true);
    setDeliveryFeedback(null);
    audioEngine.playClick();

    const cleanPayload = {
      clientName: clientName.trim().slice(0, 120),
      contactChannel,
      contactValue: contactValue.trim().slice(0, 160),
      referenceUrl: trimmedUrl.slice(0, 500),
      budgetTier: budgetTier.slice(0, 80),
      preferredCallSlot: preferredCallSlot.trim().slice(0, 100),
      notes: notes.trim().slice(0, 2000),
    };

    try {
      await addDoc(collection(db, 'inquiries'), {
        ...cleanPayload,
        mockupPreview: mockupPreview.slice(0, 220000),
        status: 'new',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      let emailStatus:
        | 'sent'
        | 'config_required'
        | 'smtp_error'
        | 'apps_script_error'
        | 'endpoint_missing' = 'smtp_error';
      let targetEmail = 'jacktayden@gmail.com';
      let reason = '';
      let detailCode = '';

      try {
        const res = await fetch('/api/inquiries/notify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...cleanPayload,
            locale,
            hasMockupAttachment: Boolean(mockupPreview),
          }),
        });

        if (res.status === 404) {
          emailStatus = 'endpoint_missing';
        } else {
          const data = await res.json().catch(() => null);
          if (!data || typeof data !== 'object') {
            emailStatus = 'endpoint_missing';
          } else {
            if (typeof data.targetEmail === 'string' && data.targetEmail) {
              targetEmail = data.targetEmail;
            }
            if (typeof data.reason === 'string') {
              reason = data.reason;
            }
            if (typeof data.detailCode === 'string') {
              detailCode = data.detailCode;
            }
            if (data.emailStatus === 'sent') {
              emailStatus = 'sent';
            } else if (data.emailStatus === 'config_required') {
              emailStatus = 'config_required';
            } else if (data.emailStatus === 'apps_script_error') {
              emailStatus = 'apps_script_error';
            } else {
              emailStatus = 'smtp_error';
            }
          }
        }
      } catch {
        emailStatus = 'smtp_error';
        detailCode = 'NETWORK';
      }

      setDeliveryFeedback({ status: emailStatus, targetEmail, reason, detailCode });

      if (emailStatus === 'sent') {
        toast.success(
          locale === 'vi'
            ? `Đã lưu yêu cầu & gửi thông báo thẳng tới Gmail ${targetEmail}!`
            : `Inquiry saved and delivered straight to Gmail ${targetEmail}!`
        );
      } else if (emailStatus === 'config_required') {
        toast.success(
          locale === 'vi'
            ? 'Đã lưu yêu cầu vào Firestore! Hãy thêm APPS_SCRIPT_WEBHOOK_URL trên Vercel để bắn thẳng về Gmail.'
            : 'Saved to Firestore! Add APPS_SCRIPT_WEBHOOK_URL on Vercel to deliver alerts straight to Gmail.'
        );
      } else if (emailStatus === 'apps_script_error') {
        toast.warning(
          locale === 'vi'
            ? 'Đã lưu vào Firestore nhưng Google Apps Script trả về lỗi quyền truy cập. Kiểm tra mục hướng dẫn trong Admin CMS.'
            : 'Saved to Firestore, but Apps Script webhook returned an error. Check access settings in Admin CMS.'
        );
      } else if (emailStatus === 'endpoint_missing') {
        toast.warning(
          locale === 'vi'
            ? 'Đã lưu yêu cầu vào Firestore, nhưng chưa tìm thấy API /api/inquiries/notify trên host hiện tại.'
            : 'Saved to Firestore, but /api/inquiries/notify was not found on this deployment host.'
        );
      } else {
        const suffix = detailCode ? ` (${detailCode})` : '';
        toast.warning(
          locale === 'vi'
            ? `Đã lưu Firestore nhưng lỗi SMTP${suffix}: Gmail thường chặn IP server Vercel — hãy dùng Google Apps Script trong Admin CMS để gửi ổn định 100%.`
            : `Saved to Firestore, but SMTP failed${suffix}. Use Google Apps Script in Admin CMS for reliable Vercel delivery.`
        );
      }

      setClientName('');
      setContactValue('');
      setReferenceUrl('');
      setMockupPreview('');
      setPreferredCallSlot('');
      setNotes('');
      setPrefilledQuote(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'inquiries');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="contact"
      className="relative z-10 bg-transparent px-4 pb-12 pt-12 sm:px-6 sm:pb-20 sm:pt-24 lg:pt-28"
    >
      <div className="mx-auto grid max-w-[1360px] grid-cols-1 gap-6 sm:gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="font-mono-tech text-xs font-semibold text-[#0284C7] sm:text-base">
            07. {copy.kicker}
          </p>
          <KineticHeading
            as="h2"
            text={copy.title}
            className="mt-1.5 font-display text-3xl font-bold leading-[1.0] tracking-tight text-[#0A2540] text-balance sm:mt-2 sm:text-6xl lg:text-7xl"
          />
          <SplittingText
            text={copy.subtitle}
            className="mt-3 text-sm leading-relaxed text-[#335470] sm:mt-5 sm:text-xl"
          />

          <BlurReveal aos className="mt-5 space-y-2.5 sm:mt-8 sm:space-y-3">
            <div className="text-xs font-semibold text-[#335470] sm:text-sm">{copy.directLabel}</div>
            <a
              href="mailto:jacktayden@gmail.com?subject=JackDEV%20Project%20Inquiry"
              className="flex items-center justify-between rounded-xl border border-[#0A2540]/15 isolate bg-[#F4FAFF]/82 backdrop-blur-[4px] px-4 py-2.5 text-sm font-medium text-[#0A2540] transition-colors hover:border-[#0284C7] md:bg-[#F4FAFF]/75 md:backdrop-blur-sm sm:px-5 sm:py-3.5 sm:text-base"
            >
              <span className="inline-flex items-center gap-2.5 sm:gap-3">
                <Mail className="h-4 w-4 text-[#0284C7] sm:h-5 sm:w-5" />
                <span>Email · jacktayden@gmail.com</span>
              </span>
              <span className="font-mono-tech text-xs font-semibold text-[#0284C7] sm:text-sm">Direct</span>
            </a>

            <a
              href="https://zalo.me"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-xl border border-[#0A2540]/15 isolate bg-[#F4FAFF]/82 backdrop-blur-[4px] px-4 py-2.5 text-sm font-medium text-[#0A2540] transition-colors hover:border-[#0284C7] md:bg-[#F4FAFF]/75 md:backdrop-blur-sm sm:px-5 sm:py-3.5 sm:text-base"
            >
              <span className="inline-flex items-center gap-2.5 sm:gap-3">
                <MessageCircle className="h-4 w-4 text-[#0284C7] sm:h-5 sm:w-5" />
                <span>Zalo Studio · JackDEV VN</span>
              </span>
              <span className="font-mono-tech text-xs text-[#335470] sm:text-sm">Chat</span>
            </a>

            <a
              href="https://t.me"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-xl border border-[#0A2540]/15 isolate bg-[#F4FAFF]/82 backdrop-blur-[4px] px-4 py-2.5 text-sm font-medium text-[#0A2540] transition-colors hover:border-[#0284C7] md:bg-[#F4FAFF]/75 md:backdrop-blur-sm sm:px-5 sm:py-3.5 sm:text-base"
            >
              <span className="inline-flex items-center gap-2.5 sm:gap-3">
                <Send className="h-4 w-4 text-[#0284C7] sm:h-5 sm:w-5" />
                <span>Telegram · @jackdev_studio</span>
              </span>
              <span className="font-mono-tech text-xs text-[#335470] sm:text-sm">Fast</span>
            </a>
          </BlurReveal>
        </div>

        <BlurReveal aos delayMs={80} className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-xl border border-[#0A2540]/15 isolate bg-[#F4FAFF]/86 backdrop-blur-[4px] p-4 shadow-sm sm:space-y-5 sm:rounded-2xl sm:p-8 md:bg-[#F4FAFF]/85 md:backdrop-blur-sm"
          >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold text-[#0A2540]">
                {copy.nameLabel}
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#0A2540]/20 bg-[#F4FAFF] px-4 py-3 text-base text-[#0A2540] outline-none focus:border-[#0284C7]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#0A2540]">
                {copy.channelLabel}
              </label>
              <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg border border-[#0A2540]/20 bg-[#ECF6FD] p-1">
                {(['zalo', 'email', 'telegram'] as const).map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setContactChannel(ch)}
                    className={`rounded-md py-2 text-sm font-medium uppercase transition-colors ${
                      contactChannel === ch
                        ? 'bg-[#0284C7] text-white font-semibold'
                        : 'text-[#335470] hover:text-[#0A2540]'
                    }`}
                  >
                    {ch}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold text-[#0A2540]">
                {copy.contactLabel}
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={160}
                value={contactValue}
                onChange={(e) => setContactValue(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#0A2540]/20 bg-[#F4FAFF] px-4 py-3 text-base text-[#0A2540] outline-none focus:border-[#0284C7]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#0A2540]">
                {copy.budgetLabel}
              </label>
              <select
                value={budgetTier}
                onChange={(e) => setBudgetTier(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#0A2540]/20 bg-[#F4FAFF] px-4 py-3 text-base text-[#0A2540] outline-none focus:border-[#0284C7]"
              >
                {BUDGET_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold text-[#0A2540]">
                {copy.urlLabel}
              </label>
              <input
                type="url"
                maxLength={500}
                placeholder="https://figma.com/file/..."
                value={referenceUrl}
                onChange={(e) => setReferenceUrl(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#0A2540]/20 bg-[#F4FAFF] px-4 py-3 text-base text-[#0A2540] outline-none focus:border-[#0284C7]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#0A2540]">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarClock className="h-4 w-4 text-[#0284C7]" />
                  <span>{copy.callLabel}</span>
                </span>
              </label>
              <input
                type="text"
                maxLength={100}
                placeholder={locale === 'vi' ? 'Ví dụ: 14:00 thứ 5 (GMT+7)' : 'e.g., Thu 14:00 (GMT+7)'}
                value={preferredCallSlot}
                onChange={(e) => setPreferredCallSlot(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#0A2540]/20 bg-[#F4FAFF] px-4 py-3 text-base text-[#0A2540] outline-none focus:border-[#0284C7]"
              />
            </div>
          </div>

          {mockupPreview && (
            <div className="flex items-center justify-between rounded-xl border border-[#0284C7]/40 bg-[#ECF6FD] p-3 text-sm">
              <div className="flex items-center gap-3">
                <img
                  src={mockupPreview}
                  alt="Attached mockup"
                  className="h-12 w-16 rounded object-cover"
                />
                <span className="font-semibold text-[#0284C7]">
                  {locale === 'vi' ? 'Đã đính kèm bản mẫu từ Lab' : 'Mockup attached from Lab'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMockupPreview('')}
                className="font-semibold text-[#335470] hover:text-[#0A2540]"
              >
                ✕
              </button>
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-[#0A2540]">
              {copy.notesLabel}
            </label>
            <textarea
              required
              minLength={3}
              maxLength={2000}
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#0A2540]/20 bg-[#F4FAFF] px-4 py-3 text-base text-[#0A2540] outline-none focus:border-[#0284C7]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-[#0284C7] px-6 py-3.5 text-base font-semibold text-white transition-colors hover:bg-[#0369A1] disabled:opacity-60"
          >
            {submitting ? copy.sending : <ScrambleText text={copy.submitBtn} />}
          </button>

          {deliveryFeedback && (
            <div
              data-testid="inquiry-delivery-feedback"
              role="status"
              className={`rounded-xl border px-4 py-3 text-sm leading-relaxed ${
                deliveryFeedback.status === 'sent'
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                  : 'border-[#0284C7]/35 bg-[#E0F2FE]/80 text-[#0A2540]'
              }`}
            >
              {deliveryFeedback.status === 'sent' ? (
                <p>
                  {locale === 'vi'
                    ? `Đã lưu yêu cầu trên Firestore và gửi thông báo trực tiếp tới Gmail ${deliveryFeedback.targetEmail}.`
                    : `Saved to Firestore and sent email alert directly to ${deliveryFeedback.targetEmail}.`}
                </p>
              ) : deliveryFeedback.status === 'config_required' ? (
                <p>
                  {locale === 'vi'
                    ? `Đã lưu hồ sơ vào Firestore. Để tự động bắn email về ${deliveryFeedback.targetEmail} trên Vercel, hãy điền APPS_SCRIPT_WEBHOOK_URL trong Vercel Settings → Environment Variables rồi Redeploy.`
                    : `Saved to Firestore. Add APPS_SCRIPT_WEBHOOK_URL in Vercel Environment Variables and Redeploy to send alerts to ${deliveryFeedback.targetEmail}.`}
                </p>
              ) : deliveryFeedback.status === 'apps_script_error' ? (
                <p>
                  {locale === 'vi'
                    ? `Đã lưu hồ sơ vào Firestore, nhưng Google Apps Script trả về lỗi${
                        deliveryFeedback.reason === 'apps_script_access_denied'
                          ? ' (chưa chọn Quyền truy cập: Bất kỳ ai / Anyone khi Deploy Apps Script)'
                          : ''
                      }. Hãy kiểm tra lại trong Admin CMS.`
                    : `Saved to Firestore, but Google Apps Script failed${
                        deliveryFeedback.reason === 'apps_script_access_denied'
                          ? ' (Deploy Web App access must be set to Anyone)'
                          : ''
                      }.`}
                </p>
              ) : deliveryFeedback.status === 'endpoint_missing' ? (
                <p>
                  {locale === 'vi'
                    ? `Đã lưu hồ sơ vào Firestore, nhưng host chưa kích hoạt Serverless API /api/inquiries/notify (HTTP 404). Hãy deploy lại với vercel.json và thư mục api/.`
                    : `Saved to Firestore, but /api/inquiries/notify returned 404. Redeploy with vercel.json and the api/ directory enabled.`}
                </p>
              ) : (
                <p>
                  {locale === 'vi'
                    ? `Đã lưu hồ sơ vào Firestore, nhưng kết nối SMTP tới ${deliveryFeedback.targetEmail} thất bại${
                        deliveryFeedback.detailCode ? ` [${deliveryFeedback.detailCode}]` : ''
                      } — Gmail thường chặn đăng nhập SMTP từ IP máy chủ Vercel. Khuyên dùng APPS_SCRIPT_WEBHOOK_URL (lấy mã 15 dòng trong Admin CMS) để gửi Gmail ổn định 100%.`
                    : `Saved to Firestore, but SMTP delivery to ${deliveryFeedback.targetEmail} failed${
                        deliveryFeedback.detailCode ? ` [${deliveryFeedback.detailCode}]` : ''
                      }. Gmail blocks cloud server SMTP IPs—use APPS_SCRIPT_WEBHOOK_URL (copyable in Admin CMS) for 100% reliable Vercel delivery.`}
                </p>
              )}
            </div>
          )}
          </form>
        </BlurReveal>
      </div>
    </section>
  );
}
