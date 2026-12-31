export const PORTFOLIO_DATA = {
  personal: {
    name: 'John Vee Perez',
    firstName: 'John Vee',
    lastName: 'Perez',
    brandMark: 'JUAN.',
    handle: 'jveeprz',
    role: 'IT Support, Web Developer, AI Engineer',
    location: 'Las Piñas City, Philippines',
    email: 'johnveeperezzz@gmail.com',
    resumeUrl: '/CV-JOHNVEEPEREZ.pdf',
    resumeFilename: 'CV-JOHNVEEPEREZ.pdf',
    profileImage: '/images/profile/profile-cutout.png',
    profileBackupImage: '/images/profile/github-profile.jpg',
    profileAlt: 'Transparent portrait cutout of John Vee Perez — IT Support, Web Developer, AI Engineer',
  },

  navigation: [
    { label: 'About', href: '#about' },
    { label: 'Skills', href: '#skills' },
    { label: 'Projects', href: '#projects' },
    { label: 'Education', href: '#education' },
    { label: 'Certifications', href: '#certifications' },
    { label: 'Services', href: '#services' },
    { label: 'Contact', href: '#contact' },
  ],

  socials: [
    {
      id: 'email',
      label: 'Email',
      handle: 'johnveeperezzz@gmail.com',
      href: 'mailto:johnveeperezzz@gmail.com',
    },
    {
      id: 'github',
      label: 'GitHub',
      handle: 'github.com/devjuan21',
      href: 'https://github.com/devjuan21/',
    },
    {
      id: 'instagram',
      label: 'Instagram',
      handle: '@jvee.prz',
      href: 'https://www.instagram.com/jvee.prz/',
    },
  ],

  about: {
    eyebrow: '01 / About',
    watermark: 'ABOUT',
    lead: 'BSIT student and aspiring web developer focused on clean interfaces, dependable backend logic, and practical software built for real use.',
    paragraphs: [
      'Currently pursuing a Bachelor of Science in Information Technology at Pamantasan ng Lungsod ng Muntinlupa, I work across frontend interfaces and relational database systems—pairing structured engineering with restrained, deliberate visual design.',
      'Outside the browser, I experiment with C/C++ and Arduino prototypes that connect code with physical hardware.',
    ],
    details: [
      { label: 'Program', value: 'BSIT — Pamantasan ng Lungsod ng Muntinlupa' },
      { label: 'Focus', value: 'Frontend, Backend & Database Systems' },
      { label: 'Electronics', value: 'C/C++ & Arduino Prototypes' },
      { label: 'Based In', value: 'Las Piñas City, Philippines' },
    ],
  },

  skills: {
    eyebrow: '02 / Index',
    heading: 'Capabilities & Stack',
    categories: [
      {
        id: 'frontend',
        number: '01',
        title: 'Frontend',
        items: ['HTML', 'CSS', 'JavaScript', 'React'],
      },
      {
        id: 'backend',
        number: '02',
        title: 'Backend',
        items: ['PHP', 'MySQL', 'Supabase', 'Firebase'],
      },
      {
        id: 'electronics',
        number: '03',
        title: 'Programming & Electronics',
        items: ['Python', 'C/C++', 'Arduino'],
      },
      {
        id: 'tools',
        number: '04',
        title: 'Tools',
        items: ['Git', 'GitHub', 'VS Code', 'Figma', 'Canva'],
      },
    ],
  },

  projects: {
    eyebrow: '03 / Selected Work',
    heading: 'Selected Work',
    items: [
      {
        id: 'duetbooth',
        number: '01',
        category: 'Web Application',
        badge: 'Featured Project',
        domain: 'duet-booth-one.vercel.app',
        title: 'DuetBooth',
        tagline: 'A Little Photo Booth, Made for Two.',
        summary:
          'A collaborative photo booth where two people take pictures separately from different devices and automatically combine them into one shared photo strip, synchronized in real time and ready to download.',
        tech: ['React', 'Real-Time Sync', 'Browser Camera', 'Responsive UI'],
        image: '/images/projects/duetbooth-dark-preview.png',
        darkImage: '/images/projects/duetbooth-dark-preview.png',
        lightImage: '/images/projects/duetbooth-light-preview.png',
        previewAspect: '16 / 10',
        previewWidth: 1520,
        previewHeight: 935,
        objectPosition: 'center center',
        previewImages: {
          dark: '/images/projects/duetbooth-dark-preview.png',
          light: '/images/projects/duetbooth-light-preview.png',
        },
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
        category: 'Disaster Reporting & Emergency Assistance',
        badge: 'Capstone Project',
        domain: 'geosafe-07gz.onrender.com',
        title: 'GeoSafe',
        tagline: 'Capstone Project · Barangay Bayanan',
        summary:
          'A Geolocation-Based Disaster Reporting and Emergency Assistance Application with Real-Time Alerts and Safety Communication Features for Barangay Bayanan.',
        tech: ['Geolocation', 'Real-Time Alerts', 'Emergency Portal', 'Web App'],
        image: '/images/projects/geosafe-dark-preview.png',
        darkImage: '/images/projects/geosafe-dark-preview.png',
        lightImage: '/images/projects/geosafe-light-preview.png',
        previewAspect: '1776 / 935',
        previewWidth: 1776,
        previewHeight: 935,
        objectPosition: 'center center',
        previewImages: {
          dark: '/images/projects/geosafe-dark-preview.png',
          light: '/images/projects/geosafe-light-preview.png',
        },
        images: {
          dark: '/images/projects/geosafe-dark.png',
          light: '/images/projects/geosafe-light.png',
        },
        liveUrl: 'https://geosafe-07gz.onrender.com',
        repoUrl: 'https://github.com/devjuan21/geo-ong',
      },
    ],
  },

  education: {
    eyebrow: '04 / Academic',
    heading: 'Education',
    entries: [
      {
        id: 'college',
        level: 'College',
        period: '2023 – Present',
        institution: 'Pamantasan ng Lungsod ng Muntinlupa',
        degree: 'Bachelor of Science in Information Technology (BSIT)',
        location: 'Muntinlupa City, Philippines',
        awards: [{ label: "Dean's Lister" }],
      },
      {
        id: 'shs',
        level: 'Senior High School',
        period: '2021 – 2023',
        institution: 'South East Asia Institute of Trade and Technology',
        degree: 'Information and Communications Technology (ICT)',
        location: 'Las Piñas City, Philippines',
        awards: [
          { label: 'With High Honors', period: '2021–2022' },
          { label: 'With Honors', period: '2022–2023' },
        ],
      },
    ],
  },

  certifications: {
    eyebrow: '05 / Credentials',
    heading: 'Certifications',
    description: 'Verified coursework from freeCodeCamp.',
    items: [
      {
        id: 'freecodecamp-rwd',
        number: '01',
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
        number: '02',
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

  services: {
    eyebrow: '06 / Practice',
    heading: 'Services',
    items: [
      {
        id: 'frontend-dev',
        number: '01',
        title: 'Frontend Development',
        summary:
          'Building structured, interactive user interfaces using semantic HTML, modern CSS, JavaScript, and React.',
        details: ['Component Architecture', 'State & Event Handling', 'Clean Codebase'],
      },
      {
        id: 'responsive-web',
        number: '02',
        title: 'Responsive Website Development',
        summary:
          'Adapting layouts, typography, and interactions cleanly across desktop, laptop, tablet, and mobile viewports.',
        details: ['Mobile-First Grids', 'Fluid Typography', 'Cross-Browser Layouts'],
      },
      {
        id: 'ui-implementation',
        number: '03',
        title: 'UI Implementation',
        summary:
          'Translating design layouts and references into accurate, accessible, and smoothly animated interfaces.',
        details: ['Typography Systems', 'Motion & Micro-Interactions', 'Accessibility'],
      },
      {
        id: 'web-app-dev',
        number: '04',
        title: 'Web Application Development',
        summary:
          'Developing full-featured student and project web apps backed by PHP, MySQL, and real-time browser APIs.',
        details: ['Form & Data Flows', 'Relational Databases', 'Deployment & Iteration'],
      },
    ],
  },

  contact: {
    eyebrow: '07 / Contact',
    heading: "LET'S TALK",
    description:
      'Open to internships, collaborations, and practical web development projects.',
  },
};
