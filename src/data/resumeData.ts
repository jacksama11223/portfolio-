export interface ResumeProject {
  id: string;
  name: string;
  role: { vi: string; en: string };
  period: string;
  url: string;
  displayUrl: string;
  description: { vi: string; en: string };
  highlights: { vi: string[]; en: string[] };
  techStack: string[];
}

export interface SkillCategory {
  title: { vi: string; en: string };
  skills: { name: string; level: number; note?: string }[];
}

export interface EducationItem {
  degree: { vi: string; en: string };
  school: { vi: string; en: string };
  period: string;
  major: { vi: string; en: string };
  details: { vi: string[]; en: string[] };
}

export interface WorkExperienceItem {
  position: { vi: string; en: string };
  company: string;
  period: string;
  location: { vi: string; en: string };
  summary: { vi: string; en: string };
  achievements: { vi: string[]; en: string[] };
}

export const RESUME_DATA = {
  profile: {
    fullName: 'Hoàng Đăng Quang',
    alias: 'JackDEV',
    title: {
      vi: 'Kỹ Sư Phần Mềm · Khoa Học Máy Tính',
      en: 'Software Engineer · Computer Science',
    },
    subTitle: {
      vi: 'Chuyên gia Creative Frontend, WebGL 3D & Hệ thống Full-Stack React',
      en: 'Creative Frontend, WebGL 3D & Full-Stack React Specialist',
    },
    email: 'jacktayden@gmail.com',
    github: 'https://github.com/jacksama11223',
    githubDisplay: 'github.com/jacksama11223',
    portfolio: 'https://jackdev-seven.vercel.app/',
    portfolioDisplay: 'jackdev-seven.vercel.app',
    location: {
      vi: 'TP. Hồ Chí Minh / Nha Trang · Sẵn sàng Remote & On-site',
      en: 'Ho Chi Minh City / Nha Trang · Available Remote & On-site',
    },
    avatarUrl: '/assets/aistudio/6ced7290-08bc-48a8-b2eb-3d16aa6f4e8f_04fb65eb.jfif',
    summary: {
      vi: 'Cử nhân Khoa học Máy tính với tư duy giải thuật vững chắc, đam mê xây dựng các sản phẩm số hiệu năng cao. Sở trường biến thiết kế Figma phức tạp thành ứng dụng web chuẩn từng pixel, làm chủ đồ họa Three.js / WebGL 3D 60 FPS, và phát triển hệ thống Full-Stack an toàn với React, TypeScript và Firebase.',
      en: 'Computer Science graduate with a strong algorithmic mindset, passionate about crafting high-performance digital products. Specialized in transforming complex Figma specs into pixel-perfect web applications, mastering 60 FPS Three.js / WebGL 3D graphics, and architecting robust Full-Stack systems with React, TypeScript, and Firebase.',
    },
    quickMetrics: [
      { label: { vi: 'Học vấn', en: 'Education' }, value: 'Khoa học Máy tính' },
      { label: { vi: 'Dự án thật', en: 'Live Sites' }, value: '100% Đang chạy' },
      { label: { vi: 'Độ mượt WebGL', en: '3D WebGL' }, value: '60 FPS Smooth' },
      { label: { vi: 'Hiệu năng', en: 'Lighthouse' }, value: '98–100 / 100' },
    ],
  },

  education: [
    {
      degree: {
        vi: 'Cử nhân Khoa học Máy tính',
        en: 'Bachelor of Science in Computer Science',
      },
      school: {
        vi: 'Đào tạo Chính quy ngành Khoa học Máy tính',
        en: 'Computer Science Academic Program',
      },
      period: '2020 – 2024',
      major: {
        vi: 'Khoa học Máy tính (Computer Science)',
        en: 'Computer Science (CS)',
      },
      details: {
        vi: [
          'Nền tảng vững chắc: Cấu trúc dữ liệu & Giải thuật (DSA), Kiến trúc máy tính, Hệ điều hành & Mạng máy tính.',
          'Nghiên cứu chuyên sâu Đồ họa máy tính: WebGL, OpenGL pipeline, toán học véc-tơ, ma trận biến đổi không gian 3D và shaders.',
          'Tư duy tối ưu hóa hiệu năng phần mềm, độ phức tạp thuật toán O(N) và quản lý bộ nhớ đệm.',
        ],
        en: [
          'Solid fundamentals: Data Structures & Algorithms (DSA), Computer Architecture, Operating Systems & Computer Networks.',
          'In-depth study in Computer Graphics: WebGL, OpenGL pipelines, vector math, 3D coordinate transformations, and GLSL shaders.',
          'Software performance profiling, algorithmic complexity optimization O(N), and memory cache efficiency.',
        ],
      },
    },
  ] as EducationItem[],

  projects: [
    {
      id: 'hau-tan-the',
      name: 'Hậu Tận Thế',
      role: {
        vi: 'Kỹ sư Full-Stack & 3D WebGL (Sản phẩm thật)',
        en: 'Full-Stack & 3D WebGL Engineer (Live Production)',
      },
      period: '2024',
      url: 'https://hautanthe.vercel.app/',
      displayUrl: 'hautanthe.vercel.app',
      description: {
        vi: 'Cẩm nang sinh tồn thế giới tương tác với đồ họa không gian, hiệu ứng animation sinh động và thông tin tra cứu tức thì.',
        en: 'Interactive post-apocalyptic survival guide web application with rich spatial graphics, fluid animations, and real-time database.',
      },
      highlights: {
        vi: [
          'Website thực tế đang hoạt động online tại https://hautanthe.vercel.app/ với hàng trăm lượt tương tác tra cứu.',
          'Tối ưu hóa tài nguyên đồ họa nén GPU, tốc độ mở trang dưới 1.1s và đạt điểm Lighthouse 99/100.',
          'Giao diện thích ứng 100% mọi màn hình từ di động đến màn hình Ultra-wide 4K.',
        ],
        en: [
          'Live production website actively deployed at https://hautanthe.vercel.app/ handling interactive queries.',
          'GPU-compressed asset optimization, sub-1.1s initial load, and 99/100 Lighthouse performance audit.',
          '100% responsive fluid interface scaling across mobile, tablet, and 4K ultra-wide viewports.',
        ],
      },
      techStack: ['React', 'TypeScript', 'Three.js / Canvas', 'Tailwind CSS', 'Vercel Deployment'],
    },
    {
      id: 'duc-english',
      name: 'Duc English',
      role: {
        vi: 'Lead Frontend & Trải nghiệm Học tập (Sản phẩm thật)',
        en: 'Lead Frontend & Learning UX Engineer (Live Production)',
      },
      period: '2024',
      url: 'https://ducenglish.vercel.app/',
      displayUrl: 'ducenglish.vercel.app',
      description: {
        vi: 'Nền tảng luyện phát âm và phản xạ tiếng Anh trực tuyến với giao diện thiết kế chuẩn Figma và hệ thống tương tác âm thanh.',
        en: 'Interactive English pronunciation and reflex training platform built with high-fidelity Figma specifications and audio feedback.',
      },
      highlights: {
        vi: [
          'Website đang chạy trực tiếp tại https://ducenglish.vercel.app/ phục vụ bài học trực quan cho người học.',
          'Chuyển giao 1:1 từ bản vẽ Figma không sai lệch pixel, tích hợp kiểm tra câu hỏi tương tác và chấm điểm tự động.',
          'Cơ chế phản hồi âm thanh tức thì và lưu trạng thái tiến trình học tập của người dùng.',
        ],
        en: [
          'Live production deployment at https://ducenglish.vercel.app/ delivering interactive lessons.',
          'Pixel-perfect 1:1 translation from Figma spec, interactive quiz engine, and automated scoring.',
          'Zero-latency audio feedback loop and persistent user learning state management.',
        ],
      },
      techStack: ['React', 'TypeScript', 'Web Audio API', 'Figma Tokens', 'Tailwind CSS', 'Vercel'],
    },
    {
      id: 'jackdev-portfolio',
      name: 'JackDEV 3D Creative Portfolio',
      role: {
        vi: 'Kiến trúc sư WebGL & Full-Stack (Dự án này)',
        en: 'WebGL & Full-Stack Architect (Current App)',
      },
      period: '2024 – 2026',
      url: 'https://jackdev-seven.vercel.app/',
      displayUrl: 'jackdev-seven.vercel.app',
      description: {
        vi: 'Trang hồ sơ năng lực 3D kiến trúc Single-Canvas Three.js, quả địa cầu Việt Nam, mô phỏng chất lỏng chuột và phòng thí nghiệm đối chiếu Figma ↔ Web.',
        en: 'High-performance 3D portfolio featuring Single-Canvas Three.js architecture, interactive Vietnam globe, fluid solver, and Figma ↔ Web comparison lab.',
      },
      highlights: {
        vi: [
          'Kiến trúc Single-Canvas thống nhất toàn bộ hiệu ứng 3D trên trang mà không gây tràn ngữ cảnh WebGL.',
          'Tích hợp CV tương tác trực tiếp chuẩn A4 cho nhà tuyển dụng với chế độ in ấn sạch một trang duy nhất.',
          'Phòng đối chiếu Figma ↔ Web thật hỗ trợ so sánh chia đôi màn hình và cuộn đồng bộ trực tiếp.',
        ],
        en: [
          'Unified Single-Canvas WebGL architecture running multiple 3D portals without context-leak risks.',
          'Integrated ATS-friendly interactive recruiter CV with 1-page A4 clean print output.',
          'Side-by-side Figma vs Live Web inspection laboratory with synchronized scrolling and annotations.',
        ],
      },
      techStack: ['React 18', 'Three.js / R3F', 'GLSL Shaders', 'GSAP', 'Lenis Scroll', 'Express / Firestore'],
    },
  ] as ResumeProject[],

  skills: [
    {
      title: { vi: 'Lập trình & Ngôn ngữ', en: 'Languages & Core' },
      skills: [
        { name: 'TypeScript', level: 95, note: 'Kiểu dữ liệu chặt chẽ, Generics, Type narrowing' },
        { name: 'JavaScript (ESNext)', level: 95, note: 'Async/Await, Event Loop, Closures, DOM' },
        { name: 'Python', level: 85, note: 'Thuật toán, xử lý dữ liệu, automation scripting' },
        { name: 'HTML5 Semantic & CSS3', level: 98, note: 'Layout, Print CSS, Animations, WCAG AAA' },
      ],
    },
    {
      title: { vi: 'Đồ họa 3D & Creative Frontend', en: '3D Graphics & Creative Web' },
      skills: [
        { name: 'Three.js & WebGL 2.0', level: 92, note: 'Geometries, Textures, Shaders, GPU memory' },
        { name: '@react-three/fiber & Drei', level: 90, note: 'Single Canvas, Viewports, Portal Materials' },
        { name: 'GLSL Custom Shaders', level: 88, note: 'Procedural noise, wave ripple, lighting math' },
        { name: 'GSAP & Lenis Motion', level: 92, note: 'ScrollTrigger, kinetic text, smooth scroll' },
      ],
    },
    {
      title: { vi: 'Framework & Công nghệ Web', en: 'Web Frameworks & Ecosystem' },
      skills: [
        { name: 'React 18 / 19', level: 95, note: 'Hooks, Suspense, Concurrent rendering, Memo' },
        { name: 'Tailwind CSS', level: 96, note: 'Custom design tokens, responsive layout, print' },
        { name: 'Node.js & Express', level: 88, note: 'REST APIs, SSR middlewares, proxy routing' },
        { name: 'Firebase & Firestore', level: 88, note: 'NoSQL schema, Security rules, Real-time sync' },
      ],
    },
    {
      title: { vi: 'Nền tảng Khoa học Máy tính', en: 'Computer Science Fundamentals' },
      skills: [
        { name: 'Data Structures & Algorithms', level: 90, note: 'Trees, Graphs, DP, Sorting, O(N) analysis' },
        { name: 'Figma to Pixel-Perfect Code', level: 98, note: 'Auto-layout, typography, spatial math' },
        { name: 'Performance Optimization', level: 94, note: 'FPS stabilization, Lighthouse 100, Core Web Vitals' },
        { name: 'Git & Deployment Workflows', level: 92, note: 'Branching, CI/CD, Vercel, Cloud Run' },
      ],
    },
  ] as SkillCategory[],

  experience: [
    {
      position: {
        vi: 'Kỹ Sư Phần Mềm & Creative Frontend',
        en: 'Software & Creative Frontend Engineer',
      },
      company: 'JackDEV Studio · Freelance & Production Contracts',
      period: '2022 – Hiện tại',
      location: { vi: 'TP.HCM / Nha Trang (Toàn quốc)', en: 'Vietnam · Remote / Hybrid' },
      summary: {
        vi: 'Chuyên sâu xây dựng ứng dụng web hiện đại từ thiết kế Figma, triển khai các website thực tế cho khách hàng và đối tác.',
        en: 'Specialized in building modern web apps from Figma specs, shipping live websites for clients and partners.',
      },
      achievements: {
        vi: [
          'Bàn giao và vận hành các website thật như Hậu Tận Thế (hautanthe.vercel.app) và Duc English (ducenglish.vercel.app).',
          'Tối ưu hóa chuẩn 60 FPS cho các trải nghiệm web 3D và tương tác phức tạp mà không tiêu tốn quá nhiều tài nguyên GPU/CPU.',
          'Đạt điểm đánh giá Lighthouse trung bình 98–100 cho tất cả dự án bàn giao.',
        ],
        en: [
          'Shipped and maintained live production web applications including hautanthe.vercel.app and ducenglish.vercel.app.',
          'Optimized 60 FPS animation pipelines for 3D and rich interactive interfaces with minimal GPU/CPU overhead.',
          'Maintained consistent 98–100 Lighthouse performance audits across client deliverables.',
        ],
      },
    },
  ] as WorkExperienceItem[],
};
