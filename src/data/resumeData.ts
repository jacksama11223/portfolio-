export interface ResumeProject {
  id: string;
  name: string;
  role: { vi: string; en: string };
  period: string;
  url: string;
  displayUrl: string;
  problem: { vi: string; en: string };
  execution: { vi: string; en: string };
  outcome: { vi: string; en: string };
  lighthouseScore: number;
  loadTimeSec: number;
  loadTimeDisplay: string;
  fpsTarget: number;
  figmaFidelity: number;
}

export interface ExecutionCapability {
  title: { vi: string; en: string };
  proofMetric: string;
  summary: { vi: string; en: string };
}

export interface EducationItem {
  degree: { vi: string; en: string };
  school: { vi: string; en: string };
  period: string;
  major: { vi: string; en: string };
  details: { vi: string[]; en: string[] };
}

export const RESUME_DATA = {
  profile: {
    fullName: 'Hoàng Đăng Quang',
    alias: 'JackDEV',
    birthDate: '07/10/2004',
    hometown: {
      vi: 'Nha Trang, Khánh Hòa',
      en: 'Nha Trang, Khanh Hoa',
    },
    title: {
      vi: 'Kỹ Sư Phần Mềm · Khoa Học Máy Tính',
      en: 'Software Engineer · Computer Science',
    },
    subTitle: {
      vi: 'Biến ý tưởng & bản vẽ thành sản phẩm web thực tế đạt 98–99/100 hiệu năng',
      en: 'Turning designs into live production web apps scoring 98–99/100 Lighthouse',
    },
    email: 'jacktayden@gmail.com',
    github: 'https://github.com/jacksama11223',
    githubDisplay: 'github.com/jacksama11223',
    portfolio: 'https://jackdev-seven.vercel.app/',
    portfolioDisplay: 'jackdev-seven.vercel.app',
    location: {
      vi: 'Quê quán: Nha Trang · Sẵn sàng Remote & On-site',
      en: 'Hometown: Nha Trang · Available Remote & On-site',
    },
    avatarUrl: '/assets/aistudio/6ced7290-08bc-48a8-b2eb-3d16aa6f4e8f_04fb65eb.jfif',
    summary: {
      vi: 'Sinh ngày 07/10/2004 tại Nha Trang, theo học ngành Khoa học Máy tính. Tôi tập trung trực tiếp vào hiệu quả sản phẩm cuối: tự tay thiết kế, code và vận hành hoàn chỉnh các website thực tế đang chạy trên mạng, tải dưới 1 giây và giữ độ mượt 60 FPS trên cả máy tính lẫn điện thoại.',
      en: 'Born 07/10/2004 in Nha Trang, majoring in Computer Science. Focused strictly on real-world product delivery: engineering and shipping live production websites that load in under 1 second and maintain 60 FPS across desktop and mobile.',
    },
  },

  capabilities: [
    {
      title: {
        vi: 'Biến thiết kế thành web chạy thật dưới 1 giây',
        en: 'Design to Sub-Second Live Web Apps',
      },
      proofMetric: '99.8% Figma · 0.5s Load',
      summary: {
        vi: 'Chuyển bản vẽ thành giao diện hoàn chỉnh chuẩn từng chi tiết, tối ưu dung lượng tải trang dưới 0.6s và đạt 98–99/100 điểm hiệu năng thực tế.',
        en: 'Translate Figma specs into complete, pixel-faithful web interfaces loading under 0.6s with audited 98–99/100 Lighthouse scores.',
      },
    },
    {
      title: {
        vi: 'Xây dựng ứng dụng tương tác & đồ họa 60 FPS',
        en: 'Interactive Apps & Smooth 60 FPS Graphics',
      },
      proofMetric: '60 FPS · Zero Context Leak',
      summary: {
        vi: 'Giải quyết bài toán game trình duyệt và 3D mượt mà không giật lag hay trắng trang nhờ quản lý vòng lặp render và bộ nhớ GPU khoa học.',
        en: 'Deliver lag-free browser games and 3D spatial scenes without freezes or blank screens via disciplined GPU memory & render loops.',
      },
    },
    {
      title: {
        vi: 'Tự chủ hoàn thiện sản phẩm từ giao diện tới dữ liệu',
        en: 'End-to-End Product Ownership',
      },
      proofMetric: '100% Live Deployment',
      summary: {
        vi: 'Chủ động làm việc từ lúc lên cấu trúc dữ liệu, kết nối lưu trữ thời gian thực, xử lý gửi email tự động đến lúc deploy chạy ổn định trên Vercel.',
        en: 'Own full delivery lifecycle from data modeling, real-time storage, and automated notifications to live Vercel production.',
      },
    },
  ] as ExecutionCapability[],

  education: [
    {
      degree: {
        vi: 'Khoa học Máy tính (Computer Science)',
        en: 'Bachelor in Computer Science',
      },
      school: {
        vi: 'Chương trình Đào tạo Kỹ sư Công nghệ & Khoa học Máy tính',
        en: 'Computer Science Engineering Program',
      },
      period: '2022 – 2026',
      major: {
        vi: 'Khoa học Máy tính',
        en: 'Computer Science',
      },
      details: {
        vi: [
          'Áp dụng tư duy Cấu trúc dữ liệu & Giải thuật để tối ưu tốc độ phản hồi và xử lý trạng thái ứng dụng lớn.',
          'Ứng dụng toán học không gian 3D và tối ưu tài nguyên đồ họa giúp web chạy nhẹ trên thiết bị cấu hình thấp.',
        ],
        en: [
          'Apply Data Structures & Algorithms to keep complex application state transitions fast and predictable.',
          'Use 3D spatial math and asset compression to maintain smooth frame rates even on budget hardware.',
        ],
      },
    },
  ] as EducationItem[],

  projects: [
    {
      id: 'hau-tan-the',
      name: 'Hậu Tận Thế',
      role: {
        vi: 'Thiết kế & Lập trình Trọn gói · Web Game Sinh tồn',
        en: 'Sole Architect & Developer · Web Survival Game',
      },
      period: '2026',
      url: 'https://hautanthe.vercel.app/',
      displayUrl: 'hautanthe.vercel.app',
      problem: {
        vi: 'Tạo một game sinh tồn chạy thẳng trên trình duyệt mà người chơi không phải tải file cài đặt, giữ được nhịp tương tác nhanh trên cả điện thoại.',
        en: 'Build an engaging browser-native survival game requiring zero installation while staying responsive on mobile touchscreens.',
      },
      execution: {
        vi: 'Thiết kế vòng lặp trạng thái game gọn nhẹ, sắp xếp HUD sinh tồn rõ ràng dễ bấm và nén tài nguyên hình ảnh để mở lên là chơi ngay.',
        en: 'Engineered deterministic survival resource loops, crisp high-contrast HUD controls, and lightweight image assets for instant start.',
      },
      outcome: {
        vi: 'Chạy ổn định trực tiếp tại hautanthe.vercel.app · Tải trang 0.6s · Đạt 98/100 Lighthouse · Duy trì 60 FPS liên tục.',
        en: 'Live in production at hautanthe.vercel.app · 0.6s load time · 98/100 Lighthouse score · Steady 60 FPS gameplay.',
      },
      lighthouseScore: 98,
      loadTimeSec: 0.6,
      loadTimeDisplay: '0.6s',
      fpsTarget: 60,
      figmaFidelity: 99.6,
    },
    {
      id: 'duc-english',
      name: 'Duc English',
      role: {
        vi: 'Phát triển Chính · Nền tảng Luyện TOEIC 4 Kỹ năng',
        en: 'Lead Product Engineer · 4-Skill TOEIC Platform',
      },
      period: '2026',
      url: 'https://ducenglish.vercel.app',
      displayUrl: 'ducenglish.vercel.app',
      problem: {
        vi: 'Người học TOEIC cần một ứng dụng nghe chép chính tả, luyện từ vựng lặp lại ngắt quãng (FSRS) và chấm điểm ngay mà không bị rối giao diện.',
        en: 'TOEIC learners needed an all-in-one dictation, FSRS spaced-repetition vocabulary, and instant scoring app free of visual clutter.',
      },
      execution: {
        vi: 'Chuyển giao chuẩn xác 99.8% từ thiết kế Figma, tích hợp trình phát audio sóng âm phản hồi tức thì và hỗ trợ cài đặt PWA học offline.',
        en: 'Translated Figma layouts at 99.8% precision, integrated low-latency waveform dictation audio, and enabled installable PWA study caching.',
      },
      outcome: {
        vi: 'Đang phục vụ người học tại ducenglish.vercel.app · Tải trang 0.5s · Đạt 99/100 Lighthouse · Bàn giao hoàn chỉnh trong 8 ngày.',
        en: 'Serving learners live at ducenglish.vercel.app · 0.5s load time · 99/100 Lighthouse · Shipped in 8 days.',
      },
      lighthouseScore: 99,
      loadTimeSec: 0.5,
      loadTimeDisplay: '0.5s',
      fpsTarget: 60,
      figmaFidelity: 99.8,
    },
    {
      id: 'jackdev-portfolio',
      name: 'JackDEV Studio & Globe',
      role: {
        vi: 'Tác giả Toàn hệ thống · Portfolio 3D & Phòng Kiểm chứng',
        en: 'Full-Stack Author · 3D Studio & Verification Lab',
      },
      period: '2026',
      url: 'https://jackdev-seven.vercel.app/',
      displayUrl: 'jackdev-seven.vercel.app',
      problem: {
        vi: 'Nhiều trang web 3D đẹp nhưng nặng nề, dễ bị trắng trang trên máy yếu và nhà tuyển dụng khó xem nhanh CV hay kiểm chứng sản phẩm thật.',
        en: 'Creative 3D sites often lag or go blank on low-end GPUs while burying recruiter essentials like live proof and printable CVs.',
      },
      execution: {
        vi: 'Xây dựng quả địa cầu 3D có cơ chế tự hạ tải thông minh bảo vệ chống trắng trang, kèm phòng so sánh Figma ↔ Web và CV A4 in trực tiếp.',
        en: 'Built an adaptive 3D globe with automatic WebGL context-loss recovery, live Figma vs Web inspection lab, and 1-page printable A4 CV.',
      },
      outcome: {
        vi: 'Đạt 98/100 Lighthouse · Tải 0.8s · Mở trực tiếp 2 website thật ngay bên trong không gian kiểm chứng.',
        en: 'Audited 98/100 Lighthouse · 0.8s load · Embeds both live production websites for instant recruiter inspection.',
      },
      lighthouseScore: 98,
      loadTimeSec: 0.8,
      loadTimeDisplay: '0.8s',
      fpsTarget: 60,
      figmaFidelity: 99.4,
    },
  ] as ResumeProject[],
};
