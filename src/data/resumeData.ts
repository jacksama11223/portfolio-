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

export interface AtsSkillGroup {
  category: { vi: string; en: string };
  items: { vi: string; en: string };
}

export interface WorkExperienceEntry {
  id: string;
  role: { vi: string; en: string };
  company: string;
  period: { vi: string; en: string };
  location: { vi: string; en: string };
  workflow: { vi: string; en: string };
  environment: string;
  bullets: { vi: string[]; en: string[] };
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
    gender: { vi: 'Nam', en: 'Male' },
    hometown: {
      vi: 'Nha Trang, Khánh Hòa',
      en: 'Nha Trang, Khanh Hoa',
    },
    workLocation: {
      vi: 'TP. Hồ Chí Minh / Nha Trang (Sẵn sàng On-site, Hybrid & Remote)',
      en: 'Ho Chi Minh City / Nha Trang (On-site, Hybrid & Remote Ready)',
    },
    title: {
      vi: 'Full-Stack Web Developer (Fresher / Junior) · Khoa Học Máy Tính',
      en: 'Full-Stack Web Developer (Fresher / Junior) · Computer Science',
    },
    subTitle: {
      vi: 'Kiến trúc Microservices · REST API · MySQL & React/WebGL 60 FPS',
      en: 'Microservices · REST API · MySQL & 60 FPS React/WebGL Production',
    },
    email: 'jacktayden@gmail.com',
    github: 'https://github.com/jacksama11223',
    githubDisplay: 'github.com/jacksama11223',
    portfolio: 'https://jackdev-seven.vercel.app/',
    portfolioDisplay: 'jackdev-seven.vercel.app',
    upworkLabel: 'Upwork Freelance Developer',
    avatarUrl: '/assets/aistudio/6ced7290-08bc-48a8-b2eb-3d16aa6f4e8f_04fb65eb.jfif',
    careerObjective: {
      shortTerm: {
        vi: 'Ngắn hạn (1–2 năm): Tham gia đội ngũ kỹ thuật phát triển sản phẩm Web & Backend/Full-Stack theo quy trình Agile/Scrum; vận dụng kinh nghiệm thực tế tại FPT Software Sài Gòn và dự án Upwork để tối ưu REST API, Microservices, cơ sở dữ liệu MySQL và giao diện đạt chuẩn 98–99/100 hiệu năng.',
        en: 'Short-term (1–2 yrs): Contribute to production Full-Stack & Backend systems under Agile/Scrum workflows, leveraging FPT Software HCMC and Upwork experience across REST APIs, Microservices, MySQL optimization, and high-performance interfaces.',
      },
      longTerm: {
        vi: 'Dài hạn (3–5 năm): Phát triển thành Senior Software Engineer / System Architect có năng lực thiết kế hệ thống phân tán chịu tải cao, chuẩn hóa CI/CD, bảo mật và dẫn dắt kỹ thuật cho các sản phẩm quy mô lớn.',
        en: 'Long-term (3–5 yrs): Grow into a Senior Software Engineer / System Architect designing scalable distributed systems, automated CI/CD pipelines, and leading core technical architecture.',
      },
    },
  },

  education: [
    {
      degree: {
        vi: 'Cử nhân Khoa học Máy tính (Computer Science)',
        en: 'Bachelor of Computer Science',
      },
      school: {
        vi: 'Đại học Thái Bình Dương (Pacific Ocean University)',
        en: 'Pacific Ocean University (Đại học Thái Bình Dương)',
      },
      period: '2022 – 2026',
      major: {
        vi: 'Khoa học Máy tính',
        en: 'Computer Science',
      },
      details: {
        vi: [
          'Nền tảng Khoa học Máy tính: Cấu trúc dữ liệu & Giải thuật (DSA), Lập trình hướng đối tượng (OOP), Hệ quản trị Cơ sở dữ liệu quan hệ (MySQL), Mạng máy tính & Đồ họa 3D.',
          'Kết hợp song song việc học tại Đại học Thái Bình Dương với thực chiến doanh nghiệp tại FPT Software Sài Gòn và làm dự án quốc tế trên Upwork.',
        ],
        en: [
          'Core CS foundations: Data Structures & Algorithms, OOP, Relational Databases (MySQL), Computer Networks, and 3D Graphics.',
          'Combined academic study at Pacific Ocean University with enterprise experience at FPT Software HCMC and international Upwork freelance delivery.',
        ],
      },
    },
  ] as EducationItem[],

  workExperience: [
    {
      id: 'fpt-software',
      role: {
        vi: 'Software Developer (Thực tập & Dự án Doanh nghiệp)',
        en: 'Software Developer (Enterprise Internship & Project Delivery)',
      },
      company: 'FPT Software Sài Gòn (TP. Hồ Chí Minh)',
      period: {
        vi: 'Tháng 04 – Tháng 11',
        en: 'April – November',
      },
      location: {
        vi: 'TP. Hồ Chí Minh',
        en: 'Ho Chi Minh City',
      },
      workflow: {
        vi: 'Agile / Scrum · Daily Standup · Sprint Review · Git Flow',
        en: 'Agile / Scrum · Daily Standup · Sprint Review · Git Flow',
      },
      environment: 'REST API · Microservices · MySQL · JWT · Docker · Git · Jira',
      bullets: {
        vi: [
          'Tham gia phát triển và bảo trì module web doanh nghiệp theo quy trình Agile/Scrum, phối hợp chặt chẽ cùng BA, QA và Team Lead trên Jira/Confluence.',
          'Thiết kế và tích hợp RESTful API chuẩn bảo mật (JWT / RBAC), tách dịch vụ theo tư duy Microservices và tối ưu truy vấn cơ sở dữ liệu MySQL.',
          'Thực hiện kiểm thử đơn vị (Unit Test), xử lý log lỗi hệ thống và review code theo chuẩn clean code, giúp rút ngắn thời gian bàn giao Sprint.',
        ],
        en: [
          'Built and maintained enterprise web modules in an Agile/Scrum team, collaborating closely with BAs, QA, and Tech Leads via Jira/Confluence.',
          'Developed secure RESTful APIs (JWT / RBAC), structured modular Microservices communication, and tuned MySQL queries & indexing.',
          'Authored Unit Tests, handled structured error logging, and participated in peer code reviews to keep Sprint deliverables reliable.',
        ],
      },
    },
    {
      id: 'upwork-freelance',
      role: {
        vi: 'Freelance Full-Stack Web Developer',
        en: 'Freelance Full-Stack Web Developer',
      },
      company: 'Upwork & Khách hàng Trực tiếp (Quốc tế / Việt Nam)',
      period: {
        vi: '2024 – Hiện tại',
        en: '2024 – Present',
      },
      location: {
        vi: 'Remote · Toàn cầu',
        en: 'Remote · Worldwide',
      },
      workflow: {
        vi: 'Làm việc trực tiếp với khách hàng · Phân tích yêu cầu · Deploy Vercel / Cloud',
        en: 'Direct Client Scoping · Spec-to-Production · Vercel / Cloud CI/CD',
      },
      environment: 'React · TypeScript · Node.js · Express · MySQL · Firestore · Tailwind',
      bullets: {
        vi: [
          'Nhận yêu cầu và triển khai trọn gói website thực tế trên Upwork từ khâu phân tích nghiệp vụ, thiết kế dữ liệu đến vận hành production.',
          'Chuyển đổi thiết kế Figma chuẩn 99.6–99.8% sang ứng dụng web tải trang dưới 0.6s, đạt điểm Lighthouse 98–99/100 (Hậu Tận Thế, Duc English).',
          'Xây dựng API backend (Node.js/Express), hệ thống lưu trữ MySQL/Firestore, phân quyền admin và thông báo email tự động.',
        ],
        en: [
          'Scoped and delivered end-to-end client websites on Upwork from requirements gathering and database design to live Vercel deployment.',
          'Translated Figma specs at 99.6–99.8% fidelity into sub-0.6s web apps scoring 98–99/100 Lighthouse (Hậu Tận Thế, Duc English).',
          'Implemented Node.js/Express REST backends, MySQL/Firestore persistence, role-guarded admin workspaces, and automated SMTP alerts.',
        ],
      },
    },
  ] as WorkExperienceEntry[],

  atsSkillGroups: [
    {
      category: {
        vi: 'Ngôn ngữ & Nền tảng cốt lõi',
        en: 'Languages & CS Core',
      },
      items: {
        vi: 'TypeScript, JavaScript (ESNext), Java Core (OOP, Collections, Lambda, Multithreading), Python, HTML5 / CSS3, Cấu trúc dữ liệu & Giải thuật',
        en: 'TypeScript, JavaScript (ESNext), Java Core (OOP, Collections, Lambda, Multithreading), Python, HTML5 / CSS3, Data Structures & Algorithms',
      },
    },
    {
      category: {
        vi: 'Backend, REST API & Microservices',
        en: 'Backend, REST API & Microservices',
      },
      items: {
        vi: 'RESTful API Design, Kiến trúc Microservices, Node.js, Express, JWT Authentication & RBAC, ORM / Query Builder, SOLID & Refactoring',
        en: 'RESTful API Design, Microservices Architecture, Node.js, Express, JWT Auth & RBAC, ORM / Query Builders, SOLID & Refactoring',
      },
    },
    {
      category: {
        vi: 'Cơ sở dữ liệu & Caching',
        en: 'Databases & Caching',
      },
      items: {
        vi: 'MySQL (Thiết kế quan hệ, Indexing, Joins, Tối ưu truy vấn), PostgreSQL, Firebase Firestore (NoSQL Real-time), Redis Caching',
        en: 'MySQL (Relational Modeling, Indexing, Joins, Query Tuning), PostgreSQL, Firebase Firestore (NoSQL Real-time), Redis Caching',
      },
    },
    {
      category: {
        vi: 'Frontend & Đồ họa Web 60 FPS',
        en: 'Frontend & 60 FPS Web Graphics',
      },
      items: {
        vi: 'React, Tailwind CSS, Figma-to-Code (chuẩn 99.8%), Three.js / WebGL 2.0, GLSL Shaders, GSAP ScrollTrigger, Recharts',
        en: 'React, Tailwind CSS, Figma-to-Code (99.8% accuracy), Three.js / WebGL 2.0, GLSL Shaders, GSAP ScrollTrigger, Recharts',
      },
    },
    {
      category: {
        vi: 'Kiểm thử, DevOps & Quy trình',
        en: 'Testing, DevOps & Agile Tools',
      },
      items: {
        vi: 'Unit Test (JUnit / Playwright E2E), Docker, Linux, CI/CD, Git / GitHub, Jira / Confluence, Notion, Scrum / Agile',
        en: 'Unit Testing (JUnit / Playwright E2E), Docker, Linux, CI/CD, Git / GitHub, Jira / Confluence, Notion, Scrum / Agile',
      },
    },
    {
      category: {
        vi: 'Kỹ năng mềm & Ngoại ngữ',
        en: 'Soft Skills & Languages',
      },
      items: {
        vi: 'Giao tiếp khách hàng quốc tế (Upwork), Tư duy hệ thống & Giải quyết vấn đề, Tài liệu hóa kỹ thuật, Tiếng Anh (đọc tài liệu & giao tiếp công việc)',
        en: 'International Client Communication (Upwork), System Thinking & Problem-Solving, Technical Documentation, English (Technical & Work Proficiency)',
      },
    },
  ] as AtsSkillGroup[],

  projects: [
    {
      id: 'hau-tan-the',
      name: 'Hậu Tận Thế',
      role: {
        vi: 'Full-Stack & WebGL Developer (Sản phẩm thật)',
        en: 'Full-Stack & WebGL Developer (Live Production)',
      },
      period: '2026',
      url: 'https://hautanthe.vercel.app/',
      displayUrl: 'hautanthe.vercel.app',
      problem: {
        vi: 'Tạo game sinh tồn chạy thẳng trên trình duyệt không cần cài đặt, giữ nhịp tương tác mượt trên cả di động.',
        en: 'Build a browser-native survival game requiring zero installation while staying responsive on mobile touchscreens.',
      },
      execution: {
        vi: 'Xây dựng vòng lặp trạng thái game gọn nhẹ, HUD sinh tồn trực quan và tối ưu asset để mở lên là chơi ngay.',
        en: 'Engineered deterministic survival resource loops, crisp high-contrast HUD controls, and lightweight assets for instant start.',
      },
      outcome: {
        vi: 'Chạy thực tế tại hautanthe.vercel.app · Tải trang 0.6s · 98/100 Lighthouse · Duy trì 60 FPS.',
        en: 'Live at hautanthe.vercel.app · 0.6s load · 98/100 Lighthouse · Steady 60 FPS.',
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
        vi: 'Lead Frontend & PWA Engineer (Sản phẩm thật)',
        en: 'Lead Frontend & PWA Engineer (Live Production)',
      },
      period: '2026',
      url: 'https://ducenglish.vercel.app',
      displayUrl: 'ducenglish.vercel.app',
      problem: {
        vi: 'Người học TOEIC cần web luyện nghe chép chính tả, học 600 từ vựng FSRS và chấm điểm tức thì không rối mắt.',
        en: 'TOEIC learners needed an all-in-one dictation, FSRS vocabulary, and instant scoring app free of clutter.',
      },
      execution: {
        vi: 'Chuyển giao chuẩn 99.8% từ Figma, tích hợp audio player sóng âm thời gian thực và cài đặt PWA học offline.',
        en: 'Translated Figma specs at 99.8% fidelity, integrated low-latency waveform audio, and enabled PWA offline study.',
      },
      outcome: {
        vi: 'Hoạt động tại ducenglish.vercel.app · Tải 0.5s · 99/100 Lighthouse · Bàn giao trong 8 ngày.',
        en: 'Live at ducenglish.vercel.app · 0.5s load · 99/100 Lighthouse · Shipped in 8 days.',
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
        vi: 'System Architect & Full-Stack Author',
        en: 'System Architect & Full-Stack Author',
      },
      period: '2026',
      url: 'https://jackdev-seven.vercel.app/',
      displayUrl: 'jackdev-seven.vercel.app',
      problem: {
        vi: 'Web 3D thường nặng và nhà tuyển dụng khó xem nhanh CV ATS hay kiểm chứng sản phẩm chạy thật.',
        en: 'Creative 3D sites often lag while burying recruiter essentials like ATS resumes and live production proof.',
      },
      execution: {
        vi: 'Dựng quả địa cầu 3D tự hạ tải thông minh, phòng đối chiếu Figma ↔ Web và CV chuẩn ATS in gọn 1 trang A4.',
        en: 'Built an adaptive 3D globe, live Figma ↔ Web comparison lab, and 1-page printable ATS A4 resume.',
      },
      outcome: {
        vi: '98/100 Lighthouse · Tải 0.8s · Tích hợp đầy đủ API gửi mail, quản trị Firestore & kiểm thử E2E.',
        en: '98/100 Lighthouse · 0.8s load · Full SMTP API, Firestore admin, and automated Playwright verification.',
      },
      lighthouseScore: 98,
      loadTimeSec: 0.8,
      loadTimeDisplay: '0.8s',
      fpsTarget: 60,
      figmaFidelity: 99.4,
    },
  ] as ResumeProject[],
};
