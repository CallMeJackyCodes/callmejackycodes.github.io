// ============================================================================
//  EDIT THIS FILE to put your own content on the simulated desktop.
// ============================================================================

// Short clips cut from "Timeline 1.mp4" - shuffled at runtime on the pen display.
export const clips = Array.from({ length: 16 }, (_, i) =>
  `../media/clips/clip${String(i + 1).padStart(2, '0')}.mp4`);

// Paste your online portfolio address here (e.g. 'https://www.artstation.com/yourname').
// When set, it shows up as a link inside the "My Portfolio" folder.
export const portfolioUrl = '';

// Shown in the desktop's web browser app.
export const linkedinUrl = 'https://www.linkedin.com/in/jerry-yu-b00b67341';

// ---------------------------------------------------------------------------
//  Item types for folders:
//    folder : { type:'folder', name, children:[...] }
//    text   : { type:'text',   name, text }
//    image  : { type:'image',  name, src }
//    video  : { type:'video',  name, src }
//    pdf    : { type:'pdf',    name, src }          (opens in a PDF viewer window)
//    link   : { type:'link',   name, url }          (opens in a new browser tab)
//    app    : { type:'app',    name, app:'reel' }   (launches a desktop app)
// ---------------------------------------------------------------------------
const art = (file, title) => ({ type: 'image', name: `${title}.jpg`, src: `../media/art/${file}.jpg` });

export const artPortfolio = {
  name: 'Art Portfolio',
  children: [
    art('wish-upon-a-star-2024', 'Wish Upon A Star (2024)'),
    art('apc-patrol-2024', 'APC Patrol (2024)'),
    art('rocket-district-2024', 'Rocket District (2024)'),
    art('orbital-laser-inbound-2024', 'Orbital Laser Inbound (2024)'),
    art('entropic-intervention-2024', 'Entropic Intervention (2024)'),
    art('what-my-eyes-have-seen-2023', 'What My Eyes Have Seen (2023)'),
    art('hairy-rambutan-2023', 'Hairy Rambutan (2023)'),
    art('exoplanet-exploration-2023', 'Exoplanet Exploration (2023)'),
    art('kaleidoscopic-perception-2022', 'Kaleidoscopic Perception (2022)'),
    art('hallowed-spawning-grounds-2022', 'Hallowed Spawning Grounds (2022)'),
    art('temple-of-the-snake-2022', 'Temple Of The Snake (2022)'),
    art('supreme-calamity-2021', 'Supreme Calamity (2021)'),
    art('no-where-left-to-go-2021', 'No Where Left To Go (2021)'),
    art('unstable-concoction-2020', 'Unstable Concoction (2020)'),
    art('generational-clash', 'Generational Clash'),
    art('lady-justice-and-the-united-states-government', 'Lady Justice and the United States Government'),
    art('img-0047', 'Relic'),
    art('spaceminingismyhobby', 'Space Mining Is My Hobby'),
    art('illustration2-2', 'Illustration 2'),
    art('img-0004', 'Untitled 01'),
    art('img-0046', 'Untitled 02'),
    art('img-0173', 'Untitled 03'),
  ],
};

export const academicPapers = {
  name: 'Academic Papers',
  children: [

    {
      type: 'text', name: 'Abstract - Intelligent Mass Surveillance.txt',
      text: 'I KNOW EVERYTHING ABOUT YOU:\r\nTHE IMPLICATIONS OF INTELLIGENT MASS SURVEILLANCE EXPLAINED\r\n\r\nJerry Yu - University of California, Santa Cruz\r\nWRIT 2: Rhetoric & Inquiry - Literature review, 2026 - 15 pages\r\n\r\nA literature review of how AI is changing existing surveillance networks:\r\nautomated flagging and the "human bottleneck", the shift from data\r\nminimization to data maximization, device-level tracking, the risk of\r\ndata exposure, and the chilling effects of surveillance on self-expression\r\nand freedom of assembly.\r\n\r\nSynthesizes 8 sources, including a 2026 UN Special Rapporteur report\r\nand peer-reviewed studies.\r\n\r\n(Full paper coming soon.)',
    },
  ],
};

// ---------------------------------------------------------------------------
//  CV (from "Jerry_Yu_CV.docx"). Phone number, personal email and the
//  reference's contact details are left out on purpose because this page is
//  public - add them back to `contact` / `sections` if you want them.
//  Set pdf to e.g. '../media/cv.pdf' to enable a Download button.
//  Section fields: para (paragraph), items (dated entries), lines ([label, text]), bullets.
// ---------------------------------------------------------------------------
export const resume = {
  pdf: '',
  name: 'Jerry Yu',
  title: 'Curriculum Vitae',
  contact: ['Santa Cruz, CA', 'jyu282@ucsc.edu', 'linkedin.com/in/jerry-yu-b00b67341'],
  summary: '',
  sections: [
    {
      heading: 'Research Interests',
      para: 'Drug development, genetic engineering, telomere biology, protein science and immunology; applying bioinformatics and computational methods to biological questions.',
    },
    {
      heading: 'Education',
      items: [{
        title: 'University of California, Santa Cruz', place: 'Santa Cruz, CA',
        sub: 'B.S. Biology, Minor in Bioinformatics', meta: '2025 – 2029 (expected)',
        bullets: ['GPA: 3.98'],
      }],
    },
    {
      heading: 'Relevant Coursework',
      lines: [
        ['Completed', 'General Chemistry & Laboratories (CHEM 3A, 3B, 3C with labs); Cell & Molecular Biology (BIOL 20A); Ecology & Evolution (BIOL 20C); Calculus for Science, Engineering, and Mathematics (MATH 19B)'],
        ['In progress', 'Organic Chemistry I (CHEM 8A); Organic Chemistry Laboratory (CHEM 8L); Development & Physiology (BIOL 20B)'],
        ['Planned', 'Organic Chemistry II (CHEM 8B); Introduction to Programming in Python (CSE 20); Introductory Physics series (PHYS 6); bioinformatics courses through UCSC Silicon Valley Extension'],
      ],
    },
    {
      heading: 'Academic Projects',
      para: 'Yu, J. (2026). I Know Everything About You: The Implications of Intelligent Mass Surveillance Explained. Literature review, WRIT 2: Rhetoric & Inquiry (Instructor: Sarah Michals), University of California, Santa Cruz.',
      bullets: ['Synthesized 8 sources, including a 2026 UN Special Rapporteur report and peer-reviewed studies, on AI-augmented surveillance, data collection ethics, and chilling effects on freedom of assembly'],
    },
    {
      heading: 'Laboratory Training & Technical Skills',
      bullets: [
        '200+ hours of coursework in wet and dry laboratories across general chemistry, organic chemistry and biology',
        'Experimental design, execution and data analysis; scientific problem solving and technical reporting',
        'Statistical methods, design of experiments, and data collection for computational analysis',
        'Programming: Python (self-study, in progress; Anaconda environment)',
      ],
    },
    {
      heading: 'Grants, Honors & Awards',
      bullets: [
        'Irwin Family Project Grant, University of California, Santa Cruz — awarded for an original 2D animated film project',
        'Dean’s Honors List, University of California, Santa Cruz',
      ],
    },
    {
      heading: 'Teaching & Instruction',
      items: [{
        title: 'Youth Swim Instructor', place: 'San Jose, CA', sub: 'Almaden Valley Athletic Club', meta: '2023 – 2024',
        bullets: [
          'Taught water safety and swimming, from beginner to advanced technique, to children and preteens',
          'Managed class schedules, trained new instructors through shadowing, and coordinated team teaching',
        ],
      }],
    },
    {
      heading: 'Creative & Independent Work',
      items: [
        {
          title: 'Independent 2D Animator', place: 'Santa Cruz, CA', sub: '', meta: '2024 – Present',
          bullets: [
            '4,000+ hours producing original 2D action short films, covering the full studio pipeline: concept art, storyboarding, line art, coloring, compositing, editing and sound design',
            'Manages multi-gigabyte project files, optimizes rendering memory use, and runs large data transfers between devices',
            'Contracted artist for music videos, album covers, character art and client commissions',
          ],
        },
        {
          title: 'Digital Artist', place: 'Independent', sub: '', meta: '2020 – Present',
          bullets: [
            'Portfolio of 20+ original digital illustrations, spanning sci-fi environments, character work and surreal compositions',
            'Selected works: Wish Upon A Star (2024); APC Patrol (2024); Rocket District (2024); Orbital Laser Inbound (2024); Entropic Intervention (2024); What My Eyes Have Seen (2023); Exoplanet Exploration (2023); Kaleidoscopic Perception (2022); Hallowed Spawning Grounds (2022); Temple of the Snake (2022); Supreme Calamity (2021); Unstable Concoction (2020)',
          ],
        },
      ],
    },
    {
      heading: 'Other Employment',
      items: [{
        title: 'Contract Delivery Driver (Uber, DoorDash)', place: 'Santa Cruz / San Jose, CA', sub: '', meta: '2026 – Present',
        bullets: ['91% on-time delivery rate over 100+ deliveries, with high customer ratings; follows food safety and handling standards'],
      }],
    },
    {
      heading: 'Certifications, Languages & Skills',
      lines: [
        ['Certifications', 'American Red Cross Lifeguarding and CPR (2023 – 2025)'],
        ['Languages', 'English (fluent), Mandarin (fluent)'],
        ['Software', 'Clip Studio EX, Adobe After Effects, DaVinci Resolve, Blender; basic CAD'],
        ['Hardware', 'Computer hardware and assembly; basic electrical engineering and sound system wiring'],
      ],
    },
    { heading: 'References', para: 'Available upon request.' },
  ],
};
