import { CalendarClock, Mail, MessageCircle, Send } from 'lucide-react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { type FormEvent, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { getCopy } from '../../data/i18n';
import { audioEngine } from '../../lib/audioEngine';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { KineticHeading } from '../motion/KineticHeading';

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

  useEffect(() => {
    if (!prefilledQuote) return;
    if (prefilledQuote.referenceUrl) setReferenceUrl(prefilledQuote.referenceUrl);
    if (prefilledQuote.mockupPreview) setMockupPreview(prefilledQuote.mockupPreview);
    if (prefilledQuote.projectTitle) {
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
    audioEngine.playClick();

    try {
      await addDoc(collection(db, 'inquiries'), {
        clientName: clientName.trim().slice(0, 120),
        contactChannel,
        contactValue: contactValue.trim().slice(0, 160),
        referenceUrl: trimmedUrl.slice(0, 500),
        mockupPreview: mockupPreview.slice(0, 220000),
        budgetTier: budgetTier.slice(0, 80),
        preferredCallSlot: preferredCallSlot.trim().slice(0, 100),
        notes: notes.trim().slice(0, 2000),
        status: 'new',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      toast.success(copy.successMsg);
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
      className="relative z-10 bg-transparent px-6 pb-20 pt-24 sm:pt-28"
    >
      <div className="mx-auto grid max-w-[1360px] grid-cols-1 gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="font-mono-tech text-base font-semibold text-[#0284C7]">
            07. {copy.kicker}
          </p>
          <KineticHeading
            as="h2"
            text={copy.title}
            className="mt-2 font-display text-5xl font-bold leading-[0.98] tracking-tight text-[#0A2540] text-balance sm:text-6xl lg:text-7xl"
          />
          <p className="mt-5 text-xl leading-relaxed text-[#335470]">
            {copy.subtitle}
          </p>

          <div className="mt-8 space-y-3">
            <div className="text-sm font-semibold text-[#335470]">{copy.directLabel}</div>
            <a
              href="mailto:jacktayden@gmail.com?subject=JackDEV%20Project%20Inquiry"
              className="flex items-center justify-between rounded-xl border border-[#0A2540]/15 bg-[#F4FAFF]/75 backdrop-blur-sm px-5 py-3.5 text-base font-medium text-[#0A2540] transition-colors hover:border-[#0284C7]"
            >
              <span className="inline-flex items-center gap-3">
                <Mail className="h-5 w-5 text-[#0284C7]" />
                <span>Email · jacktayden@gmail.com</span>
              </span>
              <span className="font-mono-tech text-sm font-semibold text-[#0284C7]">Direct</span>
            </a>

            <a
              href="https://zalo.me"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-xl border border-[#0A2540]/15 bg-[#F4FAFF]/75 backdrop-blur-sm px-5 py-3.5 text-base font-medium text-[#0A2540] transition-colors hover:border-[#0284C7]"
            >
              <span className="inline-flex items-center gap-3">
                <MessageCircle className="h-5 w-5 text-[#0284C7]" />
                <span>Zalo Studio · JackDEV VN</span>
              </span>
              <span className="font-mono-tech text-sm text-[#335470]">Chat</span>
            </a>

            <a
              href="https://t.me"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-xl border border-[#0A2540]/15 bg-[#F4FAFF]/75 backdrop-blur-sm px-5 py-3.5 text-base font-medium text-[#0A2540] transition-colors hover:border-[#0284C7]"
            >
              <span className="inline-flex items-center gap-3">
                <Send className="h-5 w-5 text-[#0284C7]" />
                <span>Telegram · @jackdev_studio</span>
              </span>
              <span className="font-mono-tech text-sm text-[#335470]">Fast</span>
            </a>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border border-[#0A2540]/15 bg-[#F4FAFF]/85 backdrop-blur-sm p-6 shadow-sm sm:p-8 lg:col-span-7"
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
            {submitting ? copy.sending : copy.submitBtn}
          </button>
        </form>
      </div>
    </section>
  );
}
