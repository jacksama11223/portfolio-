import { LogOut, Plus, ShieldCheck, Trash2, X } from 'lucide-react';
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
import { type FormEvent, useEffect, useState } from 'react';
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
  const [pCover, setPCover] = useState('/src/assets/images/project_creative_agency_1796313413876.jpg');
  const [pLiveUrl, setPLiveUrl] = useState('');
  const [pTech, setPTech] = useState('React, Three.js, GSAP');

  // New comparison form state
  const [cSlug, setCSlug] = useState('');
  const [cTitleVi, setCTitleVi] = useState('');
  const [cTitleEn, setCTitleEn] = useState('');
  const [cDesktopImg, setCDesktopImg] = useState('/src/assets/images/figma_fintech_design_1796313412493.jpg');
  const [cLiveUrl, setCLiveUrl] = useState('');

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
        sandboxKey: 'morphic-agency',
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
        sandboxKey: 'fintech',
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
