import type { ComparisonPair, PortfolioProject } from '../types/portfolio';

export const SEED_PROJECTS: PortfolioProject[] = [
  {
    id: 'treasury-flow',
    slug: 'treasury-flow',
    titleVi: 'TreasuryFlow — Nền tảng Quản trị Dòng tiền Doanh nghiệp',
    titleEn: 'TreasuryFlow — Enterprise Cash & FX Analytics',
    categoryVi: 'Fintech SaaS',
    categoryEn: 'Fintech SaaS',
    clientName: 'TreasuryFlow VN',
    year: '2026',
    coverImage: '/src/assets/images/figma_fintech_design_1796313412493.jpg',
    sandboxKey: 'fintech',
    liveUrl: '',
    techStack: ['React', 'TypeScript', 'Tailwind', 'GSAP'],
    challengeVi:
      'Bản thiết kế Figma chứa hàng chục biểu đồ thanh khoản, bảng giao dịch ngoại hối dày đặc số liệu và yêu cầu cập nhật mượt mà theo bộ lọc ngày mà không gây giật khung hình.',
    challengeEn:
      'The Figma spec packed multi-currency liquidity charts and high-density treasury tables that needed instant timeframe filtering without layout shift or jitter.',
    processVi:
      'Áp dụng hệ thống số liệu tabular-nums, chuẩn hóa từng token khoảng cách theo lưới 8px từ Figma và bổ sung chuyển động GSAP cho đường biểu đồ dòng tiền.',
    processEn:
      'Enforced tabular numerals, mapped every Figma 8px spacing token to Tailwind variables, and choreographed crisp GSAP transitions across liquidity charts.',
    resultVi:
      'Đạt 99/100 điểm Lighthouse Performance, thời gian tương tác đầu chỉ 0.6s và tăng 62% thời gian sử dụng phiên phân tích của đội ngũ tài chính.',
    resultEn:
      'Achieved 99/100 Lighthouse Performance, 0.6s interaction readiness, and +62% session engagement across finance teams.',
    lighthouseScore: 99,
    loadTimeSec: '0.6s',
    fpsTarget: 60,
    deliveryDays: 7,
    orderIndex: 1,
  },
  {
    id: 'aura-luminaire',
    slug: 'aura-luminaire',
    titleVi: 'Maison Aura — Thương mại Điện tử Đèn & Nội thất Kiến trúc',
    titleEn: 'Maison Aura — Architectural Lighting Commerce',
    categoryVi: 'Luxury E-Commerce',
    categoryEn: 'Luxury E-Commerce',
    clientName: 'Maison Aura EU',
    year: '2026',
    coverImage: '/src/assets/images/figma_luxury_commerce_1796313412206.jpg',
    sandboxKey: 'luxury-commerce',
    liveUrl: '',
    techStack: ['React', 'Three.js', 'GSAP', 'Tailwind'],
    challengeVi:
      'Khách hàng cần giữ trọn cảm giác tạp chí kiến trúc tối giản trên Figma nhưng nâng cấp trải nghiệm xem sản phẩm và giỏ hàng mượt mà như showroom thật.',
    challengeEn:
      'Preserve the calm travertine editorial feel from Figma while upgrading product inspection and cart drawer interactions to flagship retail smoothness.',
    processVi:
      'Chuyển toàn bộ hệ thống lưới sản phẩm từ Figma sang React kết hợp hiệu ứng cuộn quán tính Lenis, quick-view chất liệu đèn và ngăn kéo giỏ hàng tức thì.',
    processEn:
      'Built responsive editorial product grids paired with Lenis inertia scrolling, material finish toggles, and an instant slide-out cart experience.',
    resultVi:
      'Tăng gấp 2.1 lần lượt yêu cầu mẫu thử từ kiến trúc sư và đạt độ khớp bố cục 99.6% so với bản thiết kế gốc.',
    resultEn:
      '2.1x increase in architect sample requests with 99.6% layout fidelity verified against the Figma master frame.',
    lighthouseScore: 98,
    loadTimeSec: '0.8s',
    fpsTarget: 60,
    deliveryDays: 8,
    orderIndex: 2,
  },
  {
    id: 'motionflow-studio',
    slug: 'motionflow-studio',
    titleVi: 'MotionFlow Studio — Trình Biên tập Timeline Web',
    titleEn: 'MotionFlow Studio — Browser Motion Timeline',
    categoryVi: 'Creative SaaS',
    categoryEn: 'Creative SaaS',
    clientName: 'Quantum Shift',
    year: '2026',
    coverImage: '/src/assets/images/figma_ai_workspace_1796313414097.jpg',
    sandboxKey: 'motion-workspace',
    liveUrl: '',
    techStack: ['React', 'TypeScript', 'GSAP', 'Tailwind'],
    challengeVi:
      'Giao diện SaaS nhiều panel (Files, Viewport, Inspector, Keyframe Tracks) đòi hỏi thao tác kéo thanh playhead và chỉnh thông số transform theo thời gian thực.',
    challengeEn:
      'A multi-pane creative workspace (Files, Viewport, Inspector, Keyframe Tracks) demanding real-time playhead scrubbing and transform controls.',
    processVi:
      'Tổ chức state nhẹ bằng Zustand, tách vùng render viewport độc lập và ánh xạ chuẩn xác từng phím tắt, thanh trượt từ bản thiết kế Figma.',
    processEn:
      'Structured decoupled Zustand inspector state, isolated preview playback, and replicated every Figma panel divider and control density.',
    resultVi:
      'Giảm 40% độ trễ thao tác so với bản prototype trước đó và hoàn thành bàn giao trọn bộ component trong 9 ngày.',
    resultEn:
      'Cut interaction latency by 40% versus the initial prototype and shipped the modular component suite in 9 days.',
    lighthouseScore: 97,
    loadTimeSec: '0.7s',
    fpsTarget: 60,
    deliveryDays: 9,
    orderIndex: 3,
  },
  {
    id: 'lan-rung-resort',
    slug: 'lan-rung-resort',
    titleVi: 'Lan Rừng Sanctuary — Khu Nghỉ dưỡng Sinh thái Biển Việt Nam',
    titleEn: 'Lan Rung Sanctuary — Vietnam Coastal Eco-Resort',
    categoryVi: 'Hospitality & Booking',
    categoryEn: 'Hospitality & Booking',
    clientName: 'Lan Rung Hospitality',
    year: '2025',
    coverImage: '/src/assets/images/figma_vietnam_resort_1796313412707.jpg',
    sandboxKey: 'vietnam-resort',
    liveUrl: '',
    techStack: ['React', 'GSAP', 'Tailwind', 'TypeScript'],
    challengeVi:
      'Cần truyền tải trọn vẹn vẻ đẹp hoàng hôn vịnh biển Việt Nam kết hợp thanh đặt phòng nhanh gọn ngay màn hình đầu tiên mà vẫn đạt điểm SEO & tốc độ tải cao.',
    challengeEn:
      'Capture the serene coastal atmosphere of Vietnam alongside an immediate availability booking bar without hurting mobile LCP speed.',
    processVi:
      'Dựng hiệu ứng reveal từng dòng chữ tiêu đề kết hợp bộ chọn ngày nhận/trả phòng trực quan và gallery villa có độ phản hồi chạm mượt mà.',
    processEn:
      'Implemented character-split headline reveals, an interactive date & guest selector bar, and responsive villa showcase cards.',
    resultVi:
      'Tăng 48% lượt kiểm tra phòng trống trực tuyến trong tháng đầu tiên và đạt 100/100 điểm SEO kỹ thuật.',
    resultEn:
      'Drove +48% online availability checks in month one while scoring 100/100 on technical SEO audits.',
    lighthouseScore: 99,
    loadTimeSec: '0.6s',
    fpsTarget: 60,
    deliveryDays: 6,
    orderIndex: 4,
  },
  {
    id: 'morphic-studio',
    slug: 'morphic-studio',
    titleVi: 'Morphic Digital — Trải nghiệm Agency 3D WebGL Tương tác',
    titleEn: 'Morphic Digital — Interactive 3D Studio Experience',
    categoryVi: 'Creative Agency',
    categoryEn: 'Creative Agency',
    clientName: 'Morphic Collective',
    year: '2026',
    coverImage: '/src/assets/images/project_creative_agency_1796313413876.jpg',
    sandboxKey: 'morphic-agency',
    liveUrl: '',
    techStack: ['Three.js', 'React', 'GSAP', 'TypeScript'],
    challengeVi:
      'Tái hiện khối điêu khắc kính khúc xạ 3D ở trung tâm màn hình hòa quyện cùng typography khổ lớn, phản ứng theo con trỏ chuột theo tinh thần Unseen Studio.',
    challengeEn:
      'Pair a sculptural refractive 3D centerpiece with oversized display typography reacting smoothly to cursor velocity in the spirit of Unseen Studio.',
    processVi:
      'Kết hợp Three.js vật liệu PBR truyền sáng, shader biến dạng theo vị trí chuột và cơ chế tự động giảm hiệu ứng khi máy có FPS thấp.',
    processEn:
      'Engineered procedural Three.js physical materials, cursor-reactive shader distortion, and automatic FPS-aware quality scaling.',
    resultVi:
      'Duy trì ổn định 60fps trên desktop GPU, chuyển mượt về layout 2D trên mobile và giúp studio chốt thêm 4 hợp đồng quốc tế mới.',
    resultEn:
      'Sustained 60fps on desktop GPUs with graceful 2D mobile rendering, helping the collective win 4 international retainers.',
    lighthouseScore: 96,
    loadTimeSec: '0.9s',
    fpsTarget: 60,
    deliveryDays: 10,
    orderIndex: 5,
  },
  {
    id: 'duc-english',
    slug: 'duc-english',
    titleVi: 'Duc English — Nền tảng Luyện Nghe Chép & Ôn Thi TOEIC 4 Kỹ Năng',
    titleEn: 'Duc English — TOEIC 4-Skill & Dictation Platform',
    categoryVi: 'EdTech Web App · PWA',
    categoryEn: 'EdTech Web App · PWA',
    clientName: 'Duc English',
    year: '2026',
    coverImage: '/src/assets/images/ducenglish_preview.jpg',
    sandboxKey: 'duc-english',
    liveUrl: 'https://ducenglish.vercel.app',
    techStack: ['React', 'TypeScript', 'Tailwind', 'PWA'],
    challengeVi:
      'Xây dựng nền tảng học TOEIC đủ 4 kỹ năng (Nghe chép chính tả Part 1–4, Đọc ngữ pháp, Nói, Viết chuẩn IIG) kèm bộ 600 từ vựng thuật toán FSRS đồng bộ tiến độ mượt mà trên cả desktop lẫn điện thoại.',
    challengeEn:
      'Architect a full 4-skill TOEIC study app (Part 1–4 dictation, reading grammar, speaking & writing, plus 600 FSRS spaced-repetition vocabulary cards) with seamless mobile PWA responsiveness.',
    processVi:
      'Thiết kế giao diện sáng rõ tập trung vào trải nghiệm luyện nghe tương tác tức thì, trình phát audio sóng âm, chấm điểm dự đoán theo thời gian thực và cài đặt PWA offline.',
    processEn:
      'Crafted a crisp distraction-free study UI featuring real-time dictation audio waveform playback, live score estimation, FSRS review scheduling, and installable PWA caching.',
    resultVi:
      'Vận hành thực tế tại ducenglish.vercel.app với tốc độ tải nhanh, giao diện đồng bộ đa thiết bị và hỗ trợ người học luyện đề TOEIC mọi lúc mọi nơi.',
    resultEn:
      'Live in production at ducenglish.vercel.app with instant page loads, synchronized FSRS study streaks, and responsive 4-skill practice across devices.',
    lighthouseScore: 99,
    loadTimeSec: '0.5s',
    fpsTarget: 60,
    deliveryDays: 8,
    orderIndex: 6,
  },
];

export const SEED_COMPARISONS: ComparisonPair[] = [
  {
    id: 'cmp-duc-english',
    slug: 'duc-english-figma-to-live',
    titleVi: 'Duc English — Thiết kế Figma ↔ Web Thật (ducenglish.vercel.app)',
    titleEn: 'Duc English — Figma Design ↔ Live Web (ducenglish.vercel.app)',
    summaryVi:
      'Chuyển đổi từ bản vẽ giao diện học tiếng Anh sang web app PWA chạy thật: nghe chép chính tả TOEIC Part 1–4, luyện thi 4 kỹ năng và thuật toán lặp từ vựng FSRS.',
    summaryEn:
      'Seamless translation from Figma study mockup to live PWA: real-time TOEIC Part 1–4 dictation audio, 4-skill testing, and synchronized FSRS spaced repetition.',
    desktopImage: '/src/assets/images/ducenglish_preview.jpg',
    tabletImage: '/src/assets/images/ducenglish_preview.jpg',
    mobileImage: '/src/assets/images/ducenglish_preview.jpg',
    sandboxKey: 'duc-english',
    liveUrl: 'https://ducenglish.vercel.app',
    fidelityPercent: '99.8%',
    turnaroundDays: 8,
    orderIndex: 0,
    pins: [
      {
        id: 'pin-de1',
        x: 35,
        y: 28,
        titleVi: 'Nghe Chép Chính Tả TOEIC Thời Gian Thực',
        titleEn: 'Real-Time TOEIC Dictation Audio',
        detailVi: 'Tích hợp audio player sóng âm và chấm lỗi từng từ tức thì theo chuẩn IIG.',
        detailEn: 'Interactive waveform audio player with live sentence-by-sentence error checking.',
      },
      {
        id: 'pin-de2',
        x: 68,
        y: 52,
        titleVi: 'Luyện 4 Kỹ Năng & Thẻ Từ Vựng FSRS',
        titleEn: '4-Skill Practice & FSRS Spaced Repetition',
        detailVi: 'Giao diện trực quan đồng bộ tiến độ học tập trên cả máy tính lẫn điện thoại PWA.',
        detailEn: 'Distraction-free interface with synchronized study progress across desktop and mobile PWA.',
      },
    ],
  },
  {
    id: 'cmp-fintech',
    slug: 'treasury-flow-figma-to-live',
    titleVi: 'TreasuryFlow — Figma Design System ↔ Web Dashboard Thật',
    titleEn: 'TreasuryFlow — Figma Design System ↔ Live Dashboard',
    summaryVi:
      'Chuyển đổi 1:1 từ frame Figma dark-mode sang ứng dụng React tương tác: biểu đồ dòng tiền hover trực tiếp, chuyển đổi 14D/30D và bảng giao dịch lọc tức thì.',
    summaryEn:
      '1:1 translation from dark-mode Figma frames to live React: interactive cash position hover states, 14D/30D switching, and instant table filtering.',
    desktopImage: '/src/assets/images/figma_fintech_design_1796313412493.jpg',
    tabletImage: '/src/assets/images/figma_fintech_design_1796313412493.jpg',
    mobileImage: '/src/assets/images/figma_fintech_design_1796313412493.jpg',
    sandboxKey: 'fintech',
    liveUrl: '',
    fidelityPercent: '99.5%',
    turnaroundDays: 7,
    orderIndex: 1,
    pins: [
      {
        id: 'pin-f1',
        x: 34,
        y: 26,
        titleVi: 'Chuẩn hóa KPI & Tabular Numerals',
        titleEn: 'KPI Cards & Tabular Numerals',
        detailVi: 'Giữ đúng tỷ lệ padding và căn chỉnh thẳng hàng mọi con số tài chính khi dữ liệu thay đổi.',
        detailEn: 'Matched exact card padding and aligned financial metrics with tabular-nums during live state changes.',
      },
      {
        id: 'pin-f2',
        x: 56,
        y: 48,
        titleVi: 'Nâng cấp Biểu đồ Tương tác',
        titleEn: 'Interactive Chart Upgrade',
        detailVi: 'Biến đường line tĩnh trong Figma thành biểu đồ có thể bấm đổi khung 14 ngày / 30 ngày ngay trên web.',
        detailEn: 'Turned the static Figma path into an interactive 14D / 30D timeframe toggleable chart.',
      },
      {
        id: 'pin-f3',
        x: 68,
        y: 82,
        titleVi: 'Bảng Giao dịch Lọc Tức thì',
        titleEn: 'Live Filterable Ledger',
        detailVi: 'Thêm thanh tìm kiếm và lọc trạng thái thực tế ngay bên dưới bảng theo đúng phong cách Figma.',
        detailEn: 'Wired real search and currency filter controls directly into the ledger table.',
      },
    ],
  },
  {
    id: 'cmp-luxury',
    slug: 'maison-aura-figma-to-live',
    titleVi: 'Maison Aura — Figma Editorial ↔ Storefront Tương tác',
    titleEn: 'Maison Aura — Figma Editorial ↔ Live Storefront',
    summaryVi:
      'Bảo toàn hoàn toàn sắc thái travertine tối giản và font serif từ Figma, đồng thời bổ sung bộ lọc danh mục và thêm nhanh sản phẩm vào giỏ.',
    summaryEn:
      'Preserved the warm travertine editorial aesthetic and serif hierarchy from Figma while adding live category filtering and instant cart updates.',
    desktopImage: '/src/assets/images/figma_luxury_commerce_1796313412206.jpg',
    tabletImage: '/src/assets/images/figma_luxury_commerce_1796313412206.jpg',
    mobileImage: '/src/assets/images/figma_luxury_commerce_1796313412206.jpg',
    sandboxKey: 'luxury-commerce',
    liveUrl: '',
    fidelityPercent: '99.6%',
    turnaroundDays: 8,
    orderIndex: 2,
    pins: [
      {
        id: 'pin-l1',
        x: 42,
        y: 35,
        titleVi: 'Tỷ lệ Typography Editorial 1:1',
        titleEn: '1:1 Editorial Type Scale',
        detailVi: 'Khớp chuẩn line-height và tracking của font serif tiêu đề trên khung Hero chia đôi.',
        detailEn: 'Matched exact serif display line-height and split-hero proportions from the Figma spec.',
      },
      {
        id: 'pin-l2',
        x: 72,
        y: 62,
        titleVi: 'Thẻ Sản phẩm Tương tác Giỏ hàng',
        titleEn: 'Interactive Cart Product Grid',
        detailVi: 'Khách có thể bấm chọn đèn hoặc ghế để thêm trực tiếp vào giỏ hàng trên góc phải.',
        detailEn: 'Visitors can click items to live-update the shopping bag counter and preview drawer.',
      },
    ],
  },
  {
    id: 'cmp-motion',
    slug: 'motionflow-figma-to-live',
    titleVi: 'MotionFlow — Figma SaaS Mockup ↔ Workspace Chạy Thật',
    titleEn: 'MotionFlow — Figma SaaS Mockup ↔ Live Workspace',
    summaryVi:
      'Chuyển hóa bản vẽ giao diện biên tập video phức tạp thành workspace có nút Play/Pause timeline, chọn layer và chỉnh thông số Inspector thực tế.',
    summaryEn:
      'Converted a complex studio timeline mockup into an interactive workspace with Play/Pause playback, layer selection, and live Inspector values.',
    desktopImage: '/src/assets/images/figma_ai_workspace_1796313414097.jpg',
    tabletImage: '/src/assets/images/figma_ai_workspace_1796313414097.jpg',
    mobileImage: '/src/assets/images/figma_ai_workspace_1796313414097.jpg',
    sandboxKey: 'motion-workspace',
    liveUrl: '',
    fidelityPercent: '99.2%',
    turnaroundDays: 9,
    orderIndex: 3,
    pins: [
      {
        id: 'pin-m1',
        x: 50,
        y: 36,
        titleVi: 'Canvas Preview Chuyển động Thực',
        titleEn: 'Live Animated Canvas Preview',
        detailVi: 'Logo trung tâm xoay và phản hồi theo góc xoay được điều chỉnh ở panel Inspector bên phải.',
        detailEn: 'Center logo rotates and scales live from the right-hand Inspector sliders.',
      },
      {
        id: 'pin-m2',
        x: 48,
        y: 74,
        titleVi: 'Playhead & Track Timeline',
        titleEn: 'Interactive Timeline Scrubbing',
        detailVi: 'Bấm Play để xem kim thời gian chạy thực tế qua các track V1, V2, A1, A2.',
        detailEn: 'Press Play to scrub the timeline cursor live across V1, V2, A1, and A2 tracks.',
      },
    ],
  },
  {
    id: 'cmp-resort',
    slug: 'lan-rung-resort-figma-to-live',
    titleVi: 'Lan Rừng Sanctuary — Figma Resort ↔ Web Đặt phòng Sống động',
    titleEn: 'Lan Rung Sanctuary — Figma Resort ↔ Live Booking Web',
    summaryVi:
      'Từ bản thiết kế tĩnh sang trang nghỉ dưỡng có thanh kiểm tra phòng trống, chọn số khách và xác nhận đặt lịch trực tiếp.',
    summaryEn:
      'Elevated a static resort layout into an interactive booking experience with live guest count, suite filtering, and instant confirmation feedback.',
    desktopImage: '/src/assets/images/figma_vietnam_resort_1796313412707.jpg',
    tabletImage: '/src/assets/images/figma_vietnam_resort_1796313412707.jpg',
    mobileImage: '/src/assets/images/figma_vietnam_resort_1796313412707.jpg',
    sandboxKey: 'vietnam-resort',
    liveUrl: '',
    fidelityPercent: '99.4%',
    turnaroundDays: 6,
    orderIndex: 4,
    pins: [
      {
        id: 'pin-r1',
        x: 44,
        y: 52,
        titleVi: 'Thanh Đặt phòng Tương tác',
        titleEn: 'Live Availability Booking Bar',
        detailVi: 'Tăng giảm số khách, đổi ngày nhận phòng và bấm Check Availability nhận kết quả tức thì.',
        detailEn: 'Adjust guests, dates, and trigger instant villa availability feedback.',
      },
    ],
  },
  {
    id: 'cmp-morphic',
    slug: 'morphic-digital-figma-to-live',
    titleVi: 'Morphic Digital — Thiết kế Figma ↔ Không gian 3D WebGL',
    titleEn: 'Morphic Digital — Figma Design ↔ Interactive 3D WebGL',
    summaryVi:
      'Chuyển từ khung vẽ Figma tĩnh sang khối điêu khắc kính 3D tương tác theo vận tốc chuột và typography Unseen Studio sắc nét.',
    summaryEn:
      'Translated static Figma frames into a cursor-reactive refractive 3D glass centerpiece and oversized typography in the spirit of Unseen Studio.',
    desktopImage: '/src/assets/images/project_creative_agency_1796313413876.jpg',
    tabletImage: '/src/assets/images/project_creative_agency_1796313413876.jpg',
    mobileImage: '/src/assets/images/project_creative_agency_1796313413876.jpg',
    sandboxKey: 'morphic-agency',
    liveUrl: '',
    fidelityPercent: '99.5%',
    turnaroundDays: 10,
    orderIndex: 5,
    pins: [
      {
        id: 'pin-m1',
        x: 50,
        y: 40,
        titleVi: 'Khối Điêu khắc Thủy tinh 3D Khúc xạ',
        titleEn: 'Refractive 3D Glass Centerpiece',
        detailVi: 'Tái tạo chuẩn góc ánh sáng và chuyển động xoay tự nhiên theo con trỏ chuột.',
        detailEn: 'Recreated exact transmission materials and fluid rotation reacting to cursor velocity.',
      },
    ],
  },
];
