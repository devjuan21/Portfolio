export const PORTFOLIO_DATA = {
  personal: {
    name: 'Juan',
    brandMark: 'Juan.',
    greeting: "Hello, I'm",
    role: 'BSIT Student / Aspiring Web Developer',
    intro:
      'I build dependable web applications and practical hardware prototypes. Currently pursuing my BSIT degree, I focus on clean frontend architecture, relational databases, and real-world software that solves everyday problems.',
    location: 'Las Piñas City, Philippines',
    availability: 'Open to internships & web dev projects',
    email: 'johnveeperezzz@gmail.com',
    resumeUrl: '/CV-JOHNVEEPEREZ.pdf',
    resumeFilename: 'CV-JOHNVEEPEREZ.pdf',
    profileImage: '/images/profile/github-profile.jpg',
    profileAlt: 'Portrait of Juan, BSIT student and aspiring web developer',
  },

  navigation: [
    { label: 'Home', href: '#home' },
    { label: 'About', href: '#about' },
    { label: 'Skills', href: '#skills' },
    { label: 'Projects', href: '#projects' },
    { label: 'Certifications', href: '#certifications' },
    { label: 'Contact', href: '#contact' },
  ],

  socials: [
    {
      id: 'github',
      label: 'GitHub',
      handle: 'github.com/devjuan21',
      href: 'https://github.com/devjuan21/',
    },
    {
      id: 'email',
      label: 'Email',
      handle: 'johnveeperezzz@gmail.com',
      href: 'mailto:johnveeperezzz@gmail.com',
    },
  ],

  about: {
    heading: 'About Me',
    lead: 'I am a BSIT student and aspiring web developer interested in building practical, user-focused digital experiences.',
    paragraphs: [
      'My focus spans both frontend and backend web development—crafting clean, responsive interfaces with HTML, CSS, JavaScript, and React while working with PHP, Node.js, and relational database systems like MySQL.',
      'Beyond web applications, I enjoy building Arduino hardware prototypes and exploring new technologies that connect software with everyday real-world problems.',
    ],
    details: [
      { label: 'Program', value: 'BSIT — Pamantasan ng Lungsod ng Muntinlupa' },
      { label: 'Focus', value: 'Frontend, Backend & Database Systems' },
      { label: 'Hardware', value: 'Arduino Prototypes' },
      { label: 'Location', value: 'Las Piñas City, Philippines' },
    ],
  },

  skills: {
    heading: 'Skills',
    description:
      'Technologies, languages, and tools I work with across web development and embedded electronics.',
    categories: [
      {
        id: 'frontend',
        title: 'Frontend',
        items: [
          { id: 'html5', name: 'HTML5' },
          { id: 'css3', name: 'CSS3' },
          { id: 'javascript', name: 'JavaScript' },
          { id: 'react', name: 'React' },
        ],
      },
      {
        id: 'backend',
        title: 'Backend and Database',
        items: [
          { id: 'php', name: 'PHP' },
          { id: 'mysql', name: 'MySQL' },
          { id: 'nodejs', name: 'Node.js' },
          { id: 'supabase', name: 'Supabase' },
          { id: 'firebase', name: 'Firebase' },
        ],
      },
      {
        id: 'electronics',
        title: 'Hardware & Prototyping',
        items: [{ id: 'arduino', name: 'Arduino' }],
      },
      {
        id: 'tools',
        title: 'Tools',
        items: [
          { id: 'git', name: 'Git' },
          { id: 'github', name: 'GitHub' },
          { id: 'vscode', name: 'VS Code' },
          { id: 'figma', name: 'Figma' },
        ],
      },
    ],
  },

  projects: {
    heading: 'Selected Work',
    description:
      'Deployed applications and upcoming builds. Scroll horizontally or use the controls to browse.',
    items: [
      {
        id: 'duetbooth',
        number: '01',
        title: 'DuetBooth',
        tagline: 'A Little Photo Booth, Made for Two.',
        summary:
          'Take pictures separately from different devices and automatically combine them into one shared photo strip—synchronized in real time, ready to download and keep.',
        images: {
          dark: '/images/projects/duetbooth-dark.png',
          light: '/images/projects/duetbooth-light.png',
        },
        liveUrl: 'https://duet-booth-one.vercel.app/',
        repoUrl: 'https://github.com/devjuan21/DuetBooth',
      },
      {
        id: 'geosafe',
        number: '02',
        title: 'GeoSafe',
        tagline: 'Capstone Project',
        summary:
          'A Geolocation-Based Disaster Reporting and Emergency Assistance Application with Real-Time Alerts and Safety Communication Features for Barangay Bayanan.',
        images: {
          dark: '/images/projects/geosafe-dark.png',
          light: '/images/projects/geosafe-light.png',
        },
        liveUrl: 'https://geosafe-07gz.onrender.com',
        repoUrl: 'https://github.com/devjuan21/geo-ong',
      },
      {
        id: 'upcoming-01',
        number: '03',
        title: 'Upcoming Project 01',
        status: 'Coming Soon',
        isPlaceholder: true,
      },
      {
        id: 'upcoming-02',
        number: '04',
        title: 'Upcoming Project 02',
        status: 'Coming Soon',
        isPlaceholder: true,
      },
      {
        id: 'upcoming-03',
        number: '05',
        title: 'Upcoming Project 03',
        status: 'Coming Soon',
        isPlaceholder: true,
      },
      {
        id: 'upcoming-04',
        number: '06',
        title: 'Upcoming Project 04',
        status: 'Coming Soon',
        isPlaceholder: true,
      },
    ],
  },

  education: {
    heading: 'Education',
    entries: [
      {
        id: 'college',
        level: 'College',
        period: '2023 – Present',
        institution: 'Pamantasan ng Lungsod ng Muntinlupa',
        degree: 'Bachelor of Science in Information Technology (BSIT)',
        location: 'Muntinlupa City, Philippines',
      },
      {
        id: 'shs',
        level: 'Senior High School',
        period: '2021 – 2023',
        institution: 'South East Asia Institute of Trade and Technology',
        degree: 'Information and Communications Technology (ICT)',
        location: 'Las Piñas City, Philippines',
      },
    ],
  },

  certifications: {
    heading: 'Certifications',
    description:
      'Courses, certifications, and achievements that support my professional growth.',
    items: [
      {
        id: 'freecodecamp-rwd',
        title: 'Responsive Web Design',
        issuer: 'freeCodeCamp',
        date: 'October 27, 2025',
        image: '/images/certifications/e-cert1.png',
        pdfUrl: '/certificates/E-CERT1.pdf',
        credentialUrl:
          'https://freecodecamp.org/certification/fccb7751429-169c-4153-9615-0a6c823afaae/responsive-web-design',
      },
      {
        id: 'freecodecamp-jsads',
        title: 'JavaScript Algorithms and Data Structures',
        issuer: 'freeCodeCamp',
        date: 'November 6, 2025',
        image: '/images/certifications/e-cert2.png',
        pdfUrl: '/certificates/E-CERT2.pdf',
        credentialUrl:
          'https://freecodecamp.org/certification/fccb7751429-169c-4153-9615-0a6c823afaae/javascript-algorithms-and-data-structures-v8',
      },
    ],
  },

  contact: {
    heading: "Let's Work Together",
    description:
      'Have a project in mind, an internship opportunity, or just want to connect? Send a message or reach out directly.',
  },
};
