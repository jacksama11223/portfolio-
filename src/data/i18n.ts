import type { Locale } from '../types/portfolio';

export const COPY = {
  vi: {
    nav: {
      projects: 'Dự án',
      compare: 'So sánh Figma',
      process: 'Quy trình',
      packages: 'Dịch vụ',
      cta: 'Liên hệ',
    },
    hero: {
      role: 'Frontend UI-to-Code Specialist',
      typedRoles: [
        'Frontend UI-to-Code Specialist',
        'Chuyên gia React, TypeScript & Hệ thống B2B',
        'Biến thiết kế Figma thành Web 60 FPS',
      ],
      headline: 'Hiện thực hóa mọi ý tưởng của bạn',
      subcopy:
        'Biến thiết kế Figma thành ứng dụng React doanh nghiệp, Dashboard & WebGL chuẩn 60fps.',
      recruiterBtn: 'Hồ sơ HR 30s · CV PDF',
      searchBtn: 'Tìm nhanh (Ctrl+K)',
      stats: [
        { value: '99.4%', label: 'Chuẩn Figma' },
        { value: '60 FPS', label: 'WebGL & Motion' },
        { value: '5–10 ngày', label: 'Bàn giao nhanh' },
        { value: '100/100', label: 'Hiệu năng' },
      ],
    },
    dock: {
      cameraLabel: 'Góc nhìn 3D',
      presets: ['Địa cầu & Cờ VN', 'Cận cảnh Studio', 'Toàn cảnh'],
      soundOn: 'Âm thanh: Bật',
      soundOff: 'Âm thanh: Tắt',
      liteOn: 'Chế độ gọn',
      liteOff: 'WebGL Đầy đủ',
      hide: 'Thu gọn',
      show: 'Bảng điều khiển',
    },
    projects: {
      kicker: 'Tác phẩm chọn lọc',
      title: 'Dự án tiêu biểu',
      allFilter: 'Tất cả',
      inspectBtn: 'Mở Live',
      liveBadge: 'Chạy thử',
      tabs: {
        live: 'Live Tương tác',
        preview: 'Màn hình',
        caseStudy: 'Chi tiết',
      },
      narrative: {
        challenge: '01. Bài toán',
        process: '02. Dựng từ Figma',
        result: '03. Kết quả',
      },
      metrics: {
        lighthouse: 'Lighthouse',
        load: 'Tải trang',
        fps: 'Độ mượt',
        delivery: 'Bàn giao',
        days: 'ngày',
      },
      copyLink: 'Sao chép link',
      openExternal: 'Mở web gốc',
      requestSimilar: 'Làm tương tự',
      compareFigmaBtn: 'Figma ↔ Web Thật',
    },
    compare: {
      kicker: 'Kiểm chứng từng pixel',
      title: 'Figma ↔ Web Đã Làm',
      modeSplit: 'Before / After',
      modeSide: 'Song song',
      syncOn: 'Sync Cuộn: Bật',
      syncOff: 'Sync Cuộn',
      pinsOn: 'Ghi chú: Bật',
      pinsOff: 'Ghi chú',
      copyShare: 'Chia sẻ link',
      leftLabel: 'Thiết kế Figma',
      rightLabel: 'Web JackDEV',
      tryOwnTab: 'Thử mẫu riêng',
      uploadLabel: 'Tải ảnh Figma (PNG, JPG, WebP)',
      urlLabel: 'Dán URL website mẫu',
      urlPlaceholder: 'https://example.com',
      applyUrl: 'Nạp mẫu',
      buildThisCta: 'Đặt làm mẫu này',
      screens: {
        desktop: 'Desktop 1440',
        tablet: 'Tablet 768',
        mobile: 'Mobile 390',
      },
      iframeNote:
        'Nếu website ngoài chặn iframe, hãy tải ảnh chụp màn hình để đối chiếu.',
    },
    process: {
      kicker: 'Quy trình studio',
      title: 'Từ Figma đến Live trong 5–10 ngày',
      steps: [
        {
          day: 'Ngày 01',
          title: 'Kiến trúc Design Token',
          desc: 'Tách màu, typography và luồng chuyển động.',
        },
        {
          day: 'Ngày 02–04',
          title: 'Code chuẩn từng pixel',
          desc: 'React, TypeScript và Tailwind dưới 1px sai số.',
        },
        {
          day: 'Ngày 05–07',
          title: 'GSAP & WebGL 3D',
          desc: 'Lenis cuộn quán tính và shader mượt 60fps.',
        },
        {
          day: 'Ngày 08–10',
          title: 'Tối ưu & Bàn giao',
          desc: 'Đạt chuẩn Lighthouse và giao mã nguồn sạch.',
        },
      ],
      skills: {
        kicker: 'Năng lực chuyên sâu',
        title: 'Kỹ năng Frontend & 3D WebGL',
        subtitle:
          'Kết hợp kiến trúc UI React sắc nét và đồ họa shader thời gian thực chuẩn 60 khung hình/giây.',
        columns: [
          {
            group: 'Frontend Architecture',
            badge: 'UI-to-Code',
            items: [
              {
                name: 'React 19, TypeScript & Tailwind v4',
                level: 99,
                detail: 'Hệ thống Design Token, Component sạch và không sai số pixel.',
              },
              {
                name: 'GSAP ScrollTrigger, Motion & Lenis',
                level: 97,
                detail: 'Điều phối cuộn mượt, hiện chữ theo lớp blur và lọc lưới tự động.',
              },
              {
                name: 'Tối ưu GPU & Core Web Vitals',
                level: 98,
                detail: 'Lighthouse 99+, tách lớp compositor và giảm tải mobile.',
              },
            ],
          },
          {
            group: '3D Spatial & Shaders',
            badge: 'WebGL Craft',
            items: [
              {
                name: 'Three.js & React Three Fiber',
                level: 96,
                detail: 'Cảnh 3D Địa cầu tương tác, ánh sáng studio và tải asset gọn nhẹ.',
              },
              {
                name: 'GLSL Shader & OGL Liquid',
                level: 95,
                detail: 'Sóng đại dương phản hồi vận tốc cuộn và biến dạng ảnh thời gian thực.',
              },
              {
                name: 'GSAP SplitText, Motion & Anime.js',
                level: 97,
                detail: 'Tách chữ line-mask, vẽ đường nét vector SVG và đếm số liệu mượt.',
              },
            ],
          },
        ],
      },
    },
    testimonials: {
      kicker: 'Khách hàng nói gì',
      title: 'Agency & Doanh nghiệp',
      items: [
        {
          quote:
            'JackDEV chuyển hệ thống Figma sang React + GSAP trong 6 ngày với độ chính xác tuyệt đối.',
          name: 'Marcus Vance',
          role: 'Creative Director · Kinetik (Singapore)',
          outcome: '99/100 Lighthouse',
        },
        {
          quote:
            'Biến mockup tĩnh thành trải nghiệm 3D WebGL mượt mà mà vẫn siêu nhẹ trên điện thoại.',
          name: 'Nguyễn Minh Tuấn',
          role: 'Product Lead · TreasuryFlow VN',
          outcome: '+62% tương tác',
        },
        {
          quote:
            'Từng chuyển động cuộn và tương tác đều tinh tế. Gửi Figma là nhận ngay sản phẩm thật.',
          name: 'Elena Rostova',
          role: 'Founder · Maison Aura (EU)',
          outcome: '2.1x đơn hàng mẫu',
        },
      ],
    },
    packages: {
      kicker: 'Gói dịch vụ',
      title: 'Phạm vi & Tiến độ',
      items: [
        {
          name: 'Figma-to-Web Showcase',
          price: 'Từ 12M / $500',
          timeline: '4–6 ngày',
          desc: 'Chuyển Figma sang web tốc độ cao chuẩn pixel.',
          features: ['Chuẩn Desktop & Mobile', 'GSAP & Lenis Scroll', 'Lighthouse > 95'],
        },
        {
          name: 'Interactive 3D & WebGL',
          price: 'Từ 28M / $1,200',
          timeline: '7–12 ngày',
          desc: 'Trải nghiệm 3D Three.js & shader phong cách Unseen.',
          features: ['Three.js & Studio Light', 'Custom GLSL Shader', 'Tự tối ưu FPS'],
        },
        {
          name: 'Agency & SaaS Partner',
          price: 'Từ 45M / $1,900',
          timeline: '12–20 ngày',
          desc: 'Kiến trúc UI-to-Code dài hạn cho agency & SaaS.',
          features: ['Design System', 'Dashboard & Auth', 'Hỗ trợ sau launch'],
        },
      ],
    },
    cta: {
      kicker: 'Hợp tác ngay',
      title: 'Gửi link Figma của bạn',
      subtitle: 'Phản hồi kèm báo giá chi tiết trong 2 giờ làm việc.',
      nameLabel: 'Họ tên / Công ty',
      channelLabel: 'Kênh liên hệ',
      contactLabel: 'Email / Zalo / Telegram',
      urlLabel: 'Link Figma hoặc Web mẫu',
      budgetLabel: 'Ngân sách',
      callLabel: 'Lịch gọi (tùy chọn)',
      notesLabel: 'Ghi chú ngắn gọn',
      submitBtn: 'Gửi yêu cầu',
      sending: 'Đang gửi...',
      successMsg: 'Đã gửi thành công! JackDEV sẽ liên hệ sớm.',
      directLabel: 'Kết nối trực tiếp:',
    },
    admin: {
      title: 'Trang Quản Trị JackDEV',
      subtitle: 'Đăng nhập tài khoản quản trị để thêm trang web mới, cặp so sánh và theo dõi yêu cầu.',
      signInBtn: 'Liên kết Google (jacktayden@gmail.com)',
      signOutBtn: 'Đăng xuất',
      backToPortfolio: 'Quay lại Portfolio',
      unauthorized: 'Tài khoản Google chưa khớp quyền quản trị JackDEV.',
      tabs: {
        projects: 'Trang web & Dự án',
        comparisons: 'So sánh Figma',
        inquiries: 'Yêu cầu & Mail API',
      },
    },
    recruiter: {
      title: 'Hồ sơ Tóm tắt 30 Giây (HR & Tech Lead)',
      subtitle: 'Senior Frontend / Product UI Engineer · Nha Trang & TP.HCM · Sẵn sàng Remote / Hybrid',
      tabs: {
        brief: 'Tóm tắt KPI 30s',
        cv: 'CV chuẩn ATS (PDF)',
      },
      printBtn: 'In / Lưu CV PDF',
      copyCvBtn: 'Copy CV dạng Text',
      inviteBtn: 'Mời phỏng vấn ngay',
      availability: 'Sẵn sàng nhận việc ngay · Full-time hoặc B2B Retainer',
      headlineMetrics: [
        { value: '5+ năm', label: 'Kinh nghiệm React & TS' },
        { value: '99/100', label: 'Lighthouse Production' },
        { value: '< 1.0s', label: 'Tốc độ tải trang thực tế' },
        { value: '60 FPS', label: 'Độ mượt WebGL & Scroll' },
      ],
    },
  },
  en: {
    nav: {
      projects: 'Projects',
      compare: 'Figma Compare',
      process: 'Process',
      packages: 'Services',
      cta: 'Contact',
    },
    hero: {
      role: 'Frontend UI-to-Code Specialist',
      typedRoles: [
        'Frontend UI-to-Code Specialist',
        'React, TypeScript & Enterprise Systems',
        'Pixel-Perfect Figma to 60 FPS Web',
      ],
      headline: 'Bringing Every Idea to Life',
      subcopy:
        'Translating Figma files into production React enterprise apps, dashboards & 60fps WebGL.',
      recruiterBtn: '30s Recruiter CV',
      searchBtn: 'Quick Search (Ctrl+K)',
      stats: [
        { value: '99.4%', label: 'Figma Fidelity' },
        { value: '60 FPS', label: 'WebGL & Motion' },
        { value: '5–10 Days', label: 'Delivery' },
        { value: '100/100', label: 'Performance' },
      ],
    },
    dock: {
      cameraLabel: '3D View',
      presets: ['Globe & VN Flag', 'Studio View', 'Wide Space'],
      soundOn: 'Sound: On',
      soundOff: 'Sound: Off',
      liteOn: 'Lite Mode',
      liteOff: 'Full WebGL',
      hide: 'Hide',
      show: 'Controls',
    },
    projects: {
      kicker: 'Selected Works',
      title: 'Flagship Projects',
      allFilter: 'All',
      inspectBtn: 'Open Live',
      liveBadge: 'Interactive',
      tabs: {
        live: 'Live Build',
        preview: 'Screens',
        caseStudy: 'Case Study',
      },
      narrative: {
        challenge: '01. Challenge',
        process: '02. Build Craft',
        result: '03. Results',
      },
      metrics: {
        lighthouse: 'Lighthouse',
        load: 'Load Time',
        fps: 'Frame Rate',
        delivery: 'Turnaround',
        days: 'days',
      },
      copyLink: 'Copy Link',
      openExternal: 'Live Site',
      requestSimilar: 'Build Similar',
      compareFigmaBtn: 'Figma ↔ Live Web',
    },
    compare: {
      kicker: 'Pixel Fidelity',
      title: 'Figma ↔ Built Live Web',
      modeSplit: 'Before / After',
      modeSide: 'Side-by-Side',
      syncOn: 'Sync Scroll: On',
      syncOff: 'Sync Scroll',
      pinsOn: 'Pins: On',
      pinsOff: 'Pins',
      copyShare: 'Share Link',
      leftLabel: 'Figma Design',
      rightLabel: 'JackDEV Live',
      tryOwnTab: 'Test Own',
      uploadLabel: 'Upload Figma Frame (PNG, JPG, WebP)',
      urlLabel: 'Paste Reference URL',
      urlPlaceholder: 'https://example.com',
      applyUrl: 'Load',
      buildThisCta: 'Build From This',
      screens: {
        desktop: 'Desktop 1440',
        tablet: 'Tablet 768',
        mobile: 'Mobile 390',
      },
      iframeNote:
        'If an external site blocks iframe embeds, upload a screenshot to compare.',
    },
    process: {
      kicker: 'Studio Process',
      title: 'Figma to Production in 5–10 Days',
      steps: [
        {
          day: 'Day 01',
          title: 'Design Token Audit',
          desc: 'Map palette, typography, and motion flow.',
        },
        {
          day: 'Day 02–04',
          title: 'Pixel Implementation',
          desc: 'Clean React, TypeScript & Tailwind precision.',
        },
        {
          day: 'Day 05–07',
          title: 'GSAP & WebGL 3D',
          desc: 'Lenis inertia scroll and 60fps shaders.',
        },
        {
          day: 'Day 08–10',
          title: 'QA & Handover',
          desc: 'Lighthouse tuning and clean repository delivery.',
        },
      ],
      skills: {
        kicker: 'Core Engineering',
        title: 'Frontend & 3D WebGL Stack',
        subtitle:
          'Pairing crisp React interface engineering with real-time 60fps shaders and typographic motion.',
        columns: [
          {
            group: 'Frontend Architecture',
            badge: 'UI-to-Code',
            items: [
              {
                name: 'React 19, TypeScript & Tailwind v4',
                level: 99,
                detail: 'Design-token systems and modular UI under 1px Figma variance.',
              },
              {
                name: 'GSAP ScrollTrigger, Motion & Lenis',
                level: 97,
                detail: 'Choreographed scroll inertia, blur-to-clear typography, and grid transitions.',
              },
              {
                name: 'GPU Compositing & Core Web Vitals',
                level: 98,
                detail: '99+ Lighthouse tuning with mobile layer isolation.',
              },
            ],
          },
          {
            group: '3D Spatial & Shaders',
            badge: 'WebGL Craft',
            items: [
              {
                name: 'Three.js & React Three Fiber',
                level: 96,
                detail: 'Interactive 3D Earth scenes, studio lighting, and viewport-paused loops.',
              },
              {
                name: 'GLSL Shaders & OGL Liquid',
                level: 95,
                detail: 'Scroll-reactive ocean waves and real-time distortion planes.',
              },
              {
                name: 'GSAP SplitText, Motion & Anime.js',
                level: 97,
                detail: 'Line-masked kinetic typography, SVG vector strokes, and stat counters.',
              },
            ],
          },
        ],
      },
    },
    testimonials: {
      kicker: 'Endorsements',
      title: 'Agencies & Founders',
      items: [
        {
          quote:
            'JackDEV converted our agency Figma system to React + GSAP in 6 days with zero compromises.',
          name: 'Marcus Vance',
          role: 'Creative Director · Kinetik (Singapore)',
          outcome: '99/100 Lighthouse',
        },
        {
          quote:
            'Turned static mockups into fluid 3D WebGL moments while staying ultra-fast on mobile.',
          name: 'Nguyen Minh Tuan',
          role: 'Product Lead · TreasuryFlow VN',
          outcome: '+62% engagement',
        },
        {
          quote:
            'Every scroll micro-interaction felt senior-crafted. Truly plug-and-play execution.',
          name: 'Elena Rostova',
          role: 'Founder · Maison Aura (EU)',
          outcome: '2.1x sample leads',
        },
      ],
    },
    packages: {
      kicker: 'Service Tiers',
      title: 'Scope & Delivery',
      items: [
        {
          name: 'Figma-to-Web Showcase',
          price: 'From $500 / 12M',
          timeline: '4–6 days',
          desc: 'Fast, pixel-accurate Figma to live web build.',
          features: ['Desktop & Mobile', 'GSAP & Lenis Scroll', 'Lighthouse > 95'],
        },
        {
          name: 'Interactive 3D WebGL',
          price: 'From $1,200 / 28M',
          timeline: '7–12 days',
          desc: 'Unseen-style Three.js & GLSL brand flagship.',
          features: ['Three.js & Studio PBR', 'Custom GLSL Shader', 'Auto FPS Guard'],
        },
        {
          name: 'Agency & SaaS Partner',
          price: 'From $1,900 / 45M',
          timeline: '12–20 days',
          desc: 'Scalable UI-to-Code engineering partnership.',
          features: ['Design System', 'Dashboard & Auth', 'Post-Launch Support'],
        },
      ],
    },
    cta: {
      kicker: 'Collaborate',
      title: 'Send Your Figma File',
      subtitle: 'Receive a technical estimate and quote within 2 hours.',
      nameLabel: 'Name / Company',
      channelLabel: 'Channel',
      contactLabel: 'Email / Zalo / Telegram',
      urlLabel: 'Figma or Reference URL',
      budgetLabel: 'Budget',
      callLabel: 'Call Slot (optional)',
      notesLabel: 'Brief project notes',
      submitBtn: 'Send Inquiry',
      sending: 'Sending...',
      successMsg: 'Inquiry received! JackDEV will reply shortly.',
      directLabel: 'Direct channels:',
    },
    admin: {
      title: 'JackDEV Admin Workspace',
      subtitle: 'Sign in with admin credentials to publish websites, comparison pairs, and review leads.',
      signInBtn: 'Link Google (jacktayden@gmail.com)',
      signOutBtn: 'Sign Out',
      backToPortfolio: 'Back to Portfolio',
      unauthorized: 'Google account not authorized for JackDEV Firestore writes.',
      tabs: {
        projects: 'Websites & Projects',
        comparisons: 'Comparisons',
        inquiries: 'Inquiries & Mail API',
      },
    },
    recruiter: {
      title: '30-Second Executive Brief (HR & Tech Lead)',
      subtitle: 'Senior Frontend / Product UI Engineer · Nha Trang & HCMC · Remote / Hybrid Ready',
      tabs: {
        brief: '30s KPI Brief',
        cv: 'ATS Resume (PDF)',
      },
      printBtn: 'Print / Save PDF',
      copyCvBtn: 'Copy Plain ATS CV',
      inviteBtn: 'Invite to Interview',
      availability: 'Available Immediately · Full-Time Product or B2B Retainer',
      headlineMetrics: [
        { value: '5+ yrs', label: 'React & TypeScript' },
        { value: '99/100', label: 'Production Lighthouse' },
        { value: '< 1.0s', label: 'Verified Page Load' },
        { value: '60 FPS', label: 'WebGL & Motion Fluidity' },
      ],
    },
  },
} satisfies Record<Locale, unknown>;

export function getCopy(locale: Locale) {
  return COPY[locale];
}
