// Bundled copy of Aranyan's real data so the public site still renders
// if the API is unreachable (e.g. static preview). Live data from the API
// always takes precedence; the contact form requires the API.
export const fallbackTheme = {
  // Vibrant coastal dusk: deep ink-teal, luminous teal/periwinkle/sand.
  designVersion: 4,
  fontFamily: "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
  headingFont: "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
  baseFontSize: 16, headingSize: 52, fontWeight: 400, lineHeight: 1.65, letterSpacing: -0.2,
  bg: '#081114', bgSecondary: '#0C1A1E', accent: '#2DD4BF', accent2: '#8B9DFF', accent3: '#EFC27F',
  text: '#F2F0E9', muted: '#B7C4C0', card: '#122227', border: 'rgba(45,212,191,0.32)',
  gradientFrom: '#2DD4BF', gradientTo: '#8B9DFF', gradientAngle: 92,
  sectionSpacing: 112, containerWidth: 1200, cardRadius: 18, gridColumns: 2,
  glassOpacity: 0.55, blurIntensity: 14, glowIntensity: 0.75, particleDensity: 1.2, transitionSpeed: 350,
  animationsEnabled: true, animationSpeed: 1, animationDuration: 0.6,
  animationPreset: 'cinematic', transitionStyle: 'ease-out', scrollAnimation: 'fade-up', hoverAnimation: 'lift',
  particlesEnabled: true, meshEnabled: true, tiltEnabled: true, glowEnabled: true, shapesEnabled: true,
};

export const fallbackContent = {
  hero: {
    eyebrow: 'B.Tech CSE · Big Data Analytics · SRM Tiruchirappalli',
    headline: 'Aranyan T.',
    subheadline: 'I work with data, and I build the software around it.',
    intro:
      'I study Computer Science and Engineering, specialising in Big Data Analytics, at SRM in Tiruchirappalli. Most of my time goes to Python, SQL and machine learning — cleaning datasets, training models, and making dashboards people can actually read. I also build small tools, including an offline learning system for places where the network rarely shows up.',
    location: 'Thanjavur, Tamil Nadu, India',
    email: 'aranyan098@gmail.com',
    github: 'https://github.com/Aranyan5',
    linkedin: 'https://www.linkedin.com/in/aranyan-t',
    photoUrl: '/profile.png',
    resumes: [
      { label: 'AI & Data Engineering', url: '/resumes/Aranyan-T-AI-Data-Engineering.pdf' },
      { label: 'Data Analyst', url: '/resumes/Aranyan-T-Data-Analyst.pdf' },
      { label: 'Software Developer', url: '/resumes/Aranyan-T-SDE.pdf' },
    ],
  },
  about: {
    heading: 'About me',
    body: 'I am in my B.Tech at SRM Institute of Science and Technology, Tiruchirappalli, specialising in Big Data Analytics (2023–2027, CGPA 8.16/10). The work I enjoy most is unglamorous and practical: taking a messy dataset, cleaning it properly, checking what the numbers actually say, and presenting it so someone can act on it. Outside class I am a core team member of the FOSS Society, where I help organise hackathons and workshops — mostly logistics, a little code, and a lot of learning from other students.',
    education: {
      degree: 'B.Tech — Computer Science and Engineering (Big Data Analytics)',
      institution: 'SRM Institute of Science and Technology, Tiruchirappalli',
      period: '2023 – 2027',
      detail: 'CGPA: 8.16/10',
    },
    interests: [
      'Machine learning & predictive analytics',
      'Big data pipelines (Hadoop, Spark)',
      'Data visualisation & dashboards',
      'Offline-first, accessible technology',
      'Open source & community building',
    ],
  },
  contact: {
    heading: 'Write to me',
    body: 'I am looking for internships and project work in data analytics, AI/ML and software development. If you have something in mind — or just want to talk about a project here — send a note. It comes straight to my inbox, and I reply myself.',
  },
  sectionsOrder: ['hero', 'about', 'skills', 'projects', 'experience', 'certifications', 'contact'],
  hiddenSections: [] as string[],
};

export const fallbackSkills = [
  // Programming
  { name: 'Python', category: 'Programming', level: 90, order: 1 },
  { name: 'SQL', category: 'Programming', level: 88, order: 2 },
  { name: 'C', category: 'Programming', level: 75, order: 3 },
  { name: 'JavaScript', category: 'Programming', level: 72, order: 4 },
  { name: 'HTML / CSS', category: 'Programming', level: 78, order: 5 },
  // AI / ML
  { name: 'Machine Learning', category: 'AI / ML', level: 82, order: 1 },
  { name: 'Predictive Analytics', category: 'AI / ML', level: 80, order: 2 },
  { name: 'Scikit-learn', category: 'AI / ML', level: 80, order: 3 },
  { name: 'Pandas & NumPy', category: 'AI / ML', level: 86, order: 4 },
  { name: 'Statistical Analysis', category: 'AI / ML', level: 78, order: 5 },
  { name: 'Data Classification & Annotation', category: 'AI / ML', level: 76, order: 6 },
  // Big Data
  { name: 'Hadoop', category: 'Big Data', level: 74, order: 1 },
  { name: 'Apache Spark', category: 'Big Data', level: 76, order: 2 },
  { name: 'Data Cleaning & EDA', category: 'Big Data', level: 88, order: 3 },
  { name: 'Power BI', category: 'Big Data', level: 82, order: 4 },
  { name: 'MS Excel', category: 'Big Data', level: 84, order: 5 },
  // Backend & Databases
  { name: 'MySQL', category: 'Backend & Databases', level: 84, order: 1 },
  { name: 'PostgreSQL', category: 'Backend & Databases', level: 78, order: 2 },
  { name: 'MongoDB', category: 'Backend & Databases', level: 80, order: 3 },
  { name: 'DBMS & Normalisation', category: 'Backend & Databases', level: 82, order: 4 },
  // Cloud & Core CS
  { name: 'AWS Fundamentals', category: 'Cloud & Core CS', level: 70, order: 1 },
  { name: 'Google Cloud', category: 'Cloud & Core CS', level: 72, order: 2 },
  { name: 'Git & GitHub', category: 'Cloud & Core CS', level: 86, order: 3 },
  { name: 'Linux', category: 'Cloud & Core CS', level: 76, order: 4 },
  { name: 'DSA & OOP', category: 'Cloud & Core CS', level: 80, order: 5 },
  { name: 'Operating Systems & Networks', category: 'Cloud & Core CS', level: 74, order: 6 },
];

export const fallbackProjects = [
  {
    slug: 'water-quality-prediction',
    title: 'Water Quality Prediction and Analysis System',
    summary:
      'Machine-learning system that predicts and classifies water quality from environmental datasets, with preprocessing, feature analysis, model evaluation and visualisation.',
    description:
      'Built machine-learning models to predict water quality using environmental datasets. Performed data cleaning, preprocessing, feature engineering and statistical analysis, evaluated model performance, and created visualisations to identify trends and support data-driven decision-making.',
    tags: ['Python', 'Machine Learning', 'Pandas', 'Scikit-learn', 'Data Visualisation'],
    category: 'AI / ML',
    githubUrl: 'https://github.com/Aranyan5',
    liveUrl: '',
    imageUrl: '',
    featured: true,
    order: 1,
    published: true,
  },
  {
    slug: 'teaching-without-towers',
    title: 'Teaching Without Towers — Offline Mobile Education System',
    summary:
      'Offline-first education platform for remote and nomadic communities, with local content sharing and peer-to-peer synchronisation for low-connectivity environments.',
    description:
      'Developed an offline-focused educational system for remote communities with structured learning data, offline content access and peer-to-peer synchronisation. Designed local content-sharing mechanisms focused on scalability, accessibility and reliable content delivery where connectivity is scarce.',
    tags: ['TypeScript', 'Offline-First', 'Mobile', 'Accessibility'],
    category: 'Software',
    githubUrl: 'https://github.com/Aranyan5',
    liveUrl: '',
    imageUrl: '',
    featured: true,
    order: 2,
    published: true,
  },
  {
    slug: 'gui-network-port-scanner',
    title: 'GUI for Network Port Scanner',
    summary:
      'Python GUI application for scanning network ports and presenting results in a clear, readable interface.',
    description:
      'Developed a Python GUI application for network port scanning, presenting open-port scan results in an accessible desktop interface. Built on core computer-networks concepts from coursework and cybersecurity training.',
    tags: ['Python', 'Networking', 'GUI', 'Cybersecurity'],
    category: 'Software',
    githubUrl: 'https://github.com/Aranyan5',
    liveUrl: '',
    imageUrl: '',
    featured: false,
    order: 3,
    published: true,
  },
  {
    slug: 'construction-management-system',
    title: 'Construction Management System',
    summary:
      'Relational database system for construction project and resource management, with SQL queries, normalisation and reporting workflows.',
    description:
      'Designed a relational database system for project and resource management in construction. Implemented SQL queries, schema normalisation and reporting workflows for tracking projects, resources and progress.',
    tags: ['SQL', 'DBMS', 'Database Design', 'Reporting'],
    category: 'Data',
    githubUrl: 'https://github.com/Aranyan5',
    liveUrl: '',
    imageUrl: '',
    featured: false,
    order: 4,
    published: true,
  },
];

export const fallbackExperience = [
  {
    role: 'Core Team Member',
    organisation: 'Free and Open Source Software Society (FOSS), SRM Tiruchirappalli',
    period: 'Jan 2025 – Present',
    type: 'Leadership',
    description:
      'Organised multiple college and inter-college hackathons, workshops and technical events; contributed to website development and open-source initiatives; collaborated with student technical communities and IEEE-affiliated initiatives.',
    order: 1,
  },
  {
    role: 'AI & Data Analytics Intern',
    organisation: 'AICTE + Shell India + Edunet Foundation (Virtual)',
    period: 'Jun 2025 – Jul 2025',
    type: 'Internship',
    description:
      'Worked on data preprocessing, visualisation, machine-learning workflows and model evaluation; developed and presented an analytics-focused project under industry mentorship.',
    order: 2,
  },
  {
    role: 'Android Developer Virtual Intern',
    organisation: 'Google for Developers + AICTE + EduSkills (Virtual)',
    period: 'Jul 2025 – Sep 2025',
    type: 'Internship',
    description:
      'Gained practical exposure to Android application development concepts, digital tools and software workflows.',
    order: 3,
  },
  {
    role: 'Cybersecurity Virtual Intern',
    organisation: 'VOIS + AICTE + Edunet Foundation (Virtual)',
    period: '2025',
    type: 'Internship',
    description:
      'Developed foundational knowledge of cybersecurity concepts, digital systems and secure computing practices.',
    order: 4,
  },
];

export const fallbackCertificates = [
  { title: 'Artificial Intelligence Fundamentals', issuer: 'IBM', year: '', imageUrl: '', credentialUrl: '', order: 1 },
  { title: 'Introduction to Big Data with Spark and Hadoop', issuer: 'IBM', year: '', imageUrl: '', credentialUrl: '', order: 2 },
  { title: 'Database Structures and Management', issuer: 'Meta', year: '', imageUrl: '', credentialUrl: '', order: 3 },
  { title: 'Introduction to Generative AI', issuer: 'Google Cloud', year: '', imageUrl: '', credentialUrl: '', order: 4 },
  { title: 'Probability and Statistics', issuer: 'University of London', year: '', imageUrl: '', credentialUrl: '', order: 5 },
  { title: 'MongoDB: Introduction, Data Modeling & Aggregation', issuer: 'MongoDB', year: '', imageUrl: '', credentialUrl: '', order: 6 },
  { title: 'Dynamic Programming and Greedy Algorithms', issuer: 'Coursework / Certification', year: '', imageUrl: '', credentialUrl: '', order: 7 },
];
