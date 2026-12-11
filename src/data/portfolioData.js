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
    profileImage: '/github-profile.jpg',
    profileAlt: 'Portrait of Juan, BSIT student and aspiring web developer',
  },

  navigation: [
    { label: 'Home', href: '#home' },
    { label: 'About', href: '#about' },
    { label: 'Skills', href: '#skills' },
    { label: 'Projects', href: '#projects' },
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
    lead: 'Bridging web software and embedded systems with a focus on clarity, reliability, and practical impact.',
    paragraphs: [
      "I'm a Bachelor of Science in Information Technology (BSIT) student with a strong interest in how software and hardware work together to solve real problems. Whether I'm structuring a responsive React interface, designing a MySQL schema, or wiring an ESP32 sensor module, I care about building systems that are clear, maintainable, and genuinely useful.",
      'My current focus is strengthening my full-stack web development fundamentals—writing clean JavaScript and React on the frontend while pairing it with PHP and MySQL on the backend. Outside web work, I enjoy building Arduino and microcontroller prototypes that bring automation into physical spaces.',
      'My goal as an aspiring developer is to join an engineering team where I can contribute to production web applications, keep learning modern software craft, and build tools that people can rely on.',
    ],
    highlights: [
      {
        value: 'BSIT',
        label: 'Degree Program',
        detail: 'Information Technology',
      },
      {
        value: '3',
        label: 'Core Projects',
        detail: 'Web, productivity & IoT',
      },
      {
        value: '4',
        label: 'Skill Domains',
        detail: 'Frontend, backend, hardware & tools',
      },
      {
        value: '100%',
        label: 'Hands-On Focus',
        detail: 'From code to circuit prototypes',
      },
    ],
  },

  skills: {
    heading: 'Technical Skills',
    description:
      'Core languages, frameworks, microcontrollers, and daily tools I use across academic and personal projects.',
    categories: [
      {
        id: 'frontend',
        title: 'Frontend',
        icon: 'layout',
        summary: 'Responsive interfaces, semantic markup, and component-driven UI.',
        items: ['HTML', 'CSS', 'JavaScript', 'React'],
      },
      {
        id: 'backend',
        title: 'Backend',
        icon: 'database',
        summary: 'Server-side logic, relational data modeling, and structured queries.',
        items: ['PHP', 'MySQL'],
      },
      {
        id: 'hardware',
        title: 'Programming & Hardware',
        icon: 'cpu',
        summary: 'Embedded programming, sensor integration, and automation systems.',
        items: ['C/C++', 'Arduino', 'ESP32'],
      },
      {
        id: 'tools',
        title: 'Tools',
        icon: 'wrench',
        summary: 'Version control, collaborative workflows, and modern editors.',
        items: ['Git', 'GitHub', 'VS Code', 'Cursor'],
      },
    ],
  },

  projects: {
    heading: 'Featured Projects',
    description:
      'Deployed web applications with source repositories on GitHub.',
    items: [
      {
        id: 'duetbooth',
        title: 'DuetBooth',
        tagline: 'A Little Photo Booth, Made for Two.',
        category: 'Web Application',
        summary:
          'Take pictures separately from different devices and automatically combine them into one shared photo strip—synchronized in real time, ready to download and keep.',
        liveUrl: 'https://duet-booth-one.vercel.app/',
        repoUrl: 'https://github.com/devjuan21/DuetBooth',
      },
      {
        id: 'geosafe',
        title: 'GeoSafe',
        category: 'Web Application',
        summary:
          'A Geolocation-Based Disaster Reporting and Emergency Assistance Application with Real-Time Alerts and Safety Communication Features for Barangay Bayanan.',
        liveUrl: 'https://geosafe-07gz.onrender.com',
        repoUrl: 'https://github.com/devjuan21/geo-ong',
      },
    ],
  },

  education: {
    heading: 'Education',
    description: 'Academic foundation in information technology and software development.',
    entries: [
      {
        id: 'bsit',
        degree: 'Bachelor of Science in Information Technology (BSIT)',
        institution: 'Pamantasan ng Lungsod ng Muntinlupa',
        period: '2023 – Present',
        location: 'Muntinlupa City, Philippines',
        highlights: [
          'Coursework in web development, database management systems, data structures, and systems integration.',
          'Hands-on academic projects spanning full-stack web apps and microcontroller-based prototypes.',
        ],
      },
    ],
  },

  contact: {
    heading: 'Get in Touch',
    description:
      'Interested in collaborating on a project, discussing an internship, or talking about web development and hardware builds? Reach out directly or send a message below.',
  },
};
