import type { ComparisonPair, PortfolioProject } from '../types/portfolio';

export const SEED_PROJECTS: PortfolioProject[] = [
  {
    id: 'hau-tan-the',
    slug: 'hau-tan-the',
    titleVi: 'Hậu Tận Thế — Game Sinh Tồn Web Tương Tác',
    titleEn: 'Hau Tan The — Interactive Web Survival Game',
    categoryVi: 'Game Sinh Tồn Web',
    categoryEn: 'Web Survival Game',
    clientName: 'JackDEV Game Lab',
    year: '2026',
    coverImage: '/src/assets/images/hau_tan_the_preview_1796510376820.jpg',
    sandboxKey: 'hau-tan-the',
    liveUrl: 'https://hautanthe.vercel.app/',
    techStack: ['React', 'TypeScript', 'Tailwind', 'Game'],
    challengeVi:
      'Xây dựng trải nghiệm game sinh tồn hậu tận thế chạy trực tiếp trên trình duyệt với nhịp độ tương tác liên tục, quản lý tài nguyên, trạng thái nhân vật và giao diện phản hồi nhanh trên cả desktop lẫn di động.',
    challengeEn:
      'Architect a browser-native post-apocalyptic survival game featuring real-time resource management, dynamic state progression, and responsive controls across desktop and mobile.',
    processVi:
      'Tối ưu vòng lặp trạng thái game bằng React + TypeScript gọn nhẹ, thiết kế HUD trực quan dễ đọc trong bối cảnh tối và đảm bảo tải tức thì ngay khi vào link.',
    processEn:
      'Engineered lean React + TypeScript game state loops, crisp survival HUD hierarchy, and zero-install instant browser loading on Vercel.',
    resultVi:
      'Hoạt động trực tiếp tại hautanthe.vercel.app — người chơi có thể vào trải nghiệm ngay trong khung xem trước 100vw × 100vh hoặc tab độc lập với tốc độ tải dưới 1 giây.',
    resultEn:
      'Live in production at hautanthe.vercel.app — playable immediately inside the fullscreen 100vw × 100vh preview or standalone browser tab with sub-second load times.',
    lighthouseScore: 98,
    loadTimeSec: '0.6s',
    fpsTarget: 60,
    deliveryDays: 10,
    orderIndex: 1,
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
    orderIndex: 2,
  },
];

export const SEED_COMPARISONS: ComparisonPair[] = [
  {
    id: 'cmp-hau-tan-the',
    slug: 'hau-tan-the-figma-to-live',
    titleVi: 'Hậu Tận Thế — Ý tưởng Sinh tồn ↔ Game Web Thật (hautanthe.vercel.app)',
    titleEn: 'Hau Tan The — Survival UI ↔ Live Game (hautanthe.vercel.app)',
    summaryVi:
      'Chuyển hóa ý tưởng giao diện sinh tồn hậu tận thế thành web game chạy thật tương tác trực tiếp tại hautanthe.vercel.app.',
    summaryEn:
      'Translated the post-apocalyptic survival UI concept into a live playable browser game at hautanthe.vercel.app.',
    desktopImage: '/src/assets/images/hau_tan_the_preview_1796510376820.jpg',
    tabletImage: '/src/assets/images/hau_tan_the_preview_1796510376820.jpg',
    mobileImage: '/src/assets/images/hau_tan_the_preview_1796510376820.jpg',
    sandboxKey: 'hau-tan-the',
    liveUrl: 'https://hautanthe.vercel.app/',
    fidelityPercent: '99.6%',
    turnaroundDays: 10,
    orderIndex: 0,
    pins: [
      {
        id: 'pin-htt1',
        x: 38,
        y: 34,
        titleVi: 'Giao diện Sinh tồn Tương tác Thời gian Thực',
        titleEn: 'Real-Time Survival Gameplay HUD',
        detailVi:
          'Người chơi tương tác trực tiếp với hệ thống sinh tồn, tài nguyên và diễn biến ngay trên web thật.',
        detailEn:
          'Players interact directly with survival progression, resource loops, and live events inside the browser.',
      },
      {
        id: 'pin-htt2',
        x: 66,
        y: 62,
        titleVi: 'Chơi Thử Tràn Viền 100vw × 100vh',
        titleEn: 'Edge-to-Edge 100vw × 100vh Playable Embed',
        detailVi:
          'Chuyển về 100% Web thật hoặc mở Toàn màn hình để chơi trực tiếp bản deploy Vercel chính thức.',
        detailEn:
          'Switch to 100% Live Web or Full Screen to play the deployed Vercel production build directly.',
      },
    ],
  },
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
    orderIndex: 1,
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
];
