import fs from "fs";
import path from "path";
import type {
  Query,
  QueryDocumentSnapshot,
  DocumentReference,
  QuerySnapshot,
} from "firebase-admin/firestore";
import { getDb, isFirestoreAvailable, getFirebaseProjectId } from "./firebase-admin";
import {
  sanitizeGuideLinkUrl,
  sanitizePublicHtml,
  sanitizeResourceLinkUrl,
  sanitizeSafeUrl,
  sanitizeSchemaMarkup,
  stripDecorativeIcons,
} from "./sanitize";
import { slugify } from "./slug";
import { sanitizeCustomSections } from "./custom-sections";
import { hashPassword, verifyPassword } from "./password";
import {
  getAllStaticPageTemplates,
  getStaticPageTemplateById,
  getStaticPageTemplateByRoute,
  routeToCmsId,
  sanitizeCmsPage,
  isRemovedOnlineOrMbaRoute,
} from "./cms-pages";
import {
  Program,
  Blog,
  NewsArticle,
  StudentResource,
  HomePageData,
  SiteSettings,
  DashboardStats,
  MediaItem,
  StoredAdminUser,
  Lead,
  CmsPage,
} from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "admin-store.json");

interface DataStore {
  programs: Program[];
  blogs: Blog[];
  news?: NewsArticle[];
  studentResources: StudentResource[];
  cmsPages?: CmsPage[];
  homePage: HomePageData;
  settings: SiteSettings;
  media?: MediaItem[];
  adminUsers?: StoredAdminUser[];
  crmLeads?: Lead[];
}

function getDefaultAdminUsers(): StoredAdminUser[] {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD?.trim();
  if (!email || !password) return [];
  return [
    {
      id: "admin-primary",
      email,
      password: hashPassword(password),
      name: process.env.SEED_ADMIN_NAME?.trim() || "Primary Admin",
      role: "superadmin",
    },
  ];
}

const DEFAULT_ADMIN_USERS: StoredAdminUser[] = getDefaultAdminUsers();

// Initial seed data for IGNOU
const INITIAL_DATA: DataStore = {
  programs: [
    // UG Programs
    {
      id: "ignou-bca",
      type: "ug",
      title: "Bachelor of Computer Applications (BCA)",
      code: "BCA",
      slug: "bachelor-of-computer-applications-bca",
      level: "Undergraduate (UG)",
      duration: "3 Years (Max 6 Years)",
      fee: "₹46,200 Total (₹7,700/semester)",
      eligibility: "10+2 or its equivalent with Mathematics as one of the subjects or bridge course.",
      mode: "Distance & Online",
      badge: "Highest In-Demand",
      shortDescription: "3-year degree offering comprehensive foundation in programming languages, databases, web development, and software design.",
      overview: "IGNOU BCA is one of the premier computer application degrees in India designed to equip students with solid theoretical concepts and hands-on programming skills.",
      highlights: [
        "UGC-DEB approved 3-year bachelor degree",
        "Covers Python, Java, C++, DBMS, Data Structures, and Cloud Computing",
        "Practical computer lab sessions across 67 regional study centers",
        "Direct eligibility for 2-year MCA programs pan-India"
      ],
      curriculum: [
        { semester: "Semester 1", subjects: ["Foundational Mathematics", "Business Communication", "Computer Basics & PC Software", "C Programming Lab"] },
        { semester: "Semester 2", subjects: ["Data Structures in C", "Digital Logic & Computer Org", "Discrete Mathematics", "Data Structures Lab"] },
        { semester: "Semester 3", subjects: ["Object Oriented Programming (C++)", "Computer Networks", "Database Management Systems", "DBMS Lab"] },
        { semester: "Semester 4", subjects: ["Java Programming", "Software Engineering", "Web Technologies (HTML/JS/PHP)", "Web Tech Lab"] },
        { semester: "Semester 5", subjects: ["Python Programming", "Operating Systems", "E-Commerce", "Python Programming Lab"] },
        { semester: "Semester 6", subjects: ["Cyber Security Essentials", "Cloud Computing Fundamentals", "Final Capstone Major Project"] }
      ],
      faqs: [
        { question: "Is IGNOU BCA degree recognized by IT companies and MNCs?", answer: "Yes, IGNOU BCA is fully recognized by UGC-DEB and AICTE. Graduates work across TCS, Infosys, Wipro, Accenture, and tech startups." },
        { question: "Can a student without 12th Maths join BCA?", answer: "Yes, students from Arts/Commerce without Maths in 12th can join by clearing the introductory BCS-012 mathematics bridge module." }
      ],
      metaTitle: "IGNOU BCA Admission 2026-27 - Eligibility, Syllabus & Fees",
      metaDescription: "Check IGNOU Bachelor of Computer Applications (BCA) admission 2026-27 eligibility, semester-wise subjects, fees, and career prospectus.",
      status: "published",
      createdAt: "2026-01-15T10:00:00.000Z",
      updatedAt: "2026-10-24T12:00:00.000Z"
    },
    {
      id: "ignou-bcom",
      type: "ug",
      title: "Bachelor of Commerce (B.Com - General & Online)",
      code: "B.COM",
      slug: "bachelor-of-commerce-bcom",
      level: "Undergraduate (UG)",
      duration: "3 Years",
      fee: "₹12,600 Total (₹4,200/year)",
      eligibility: "10+2 from any recognized board in any discipline.",
      mode: "Distance & Online",
      badge: "Most Affordable",
      shortDescription: "Comprehensive commerce training in corporate accounting, business law, banking, income tax, and international trade.",
      overview: "B.Com at IGNOU offers an economical pathway to high-value careers in commerce, CA/CS preparation, banking, and public accounting.",
      highlights: [
        "UGC-DEB recognized degree valid for UPSC and Banking exams",
        "Affordable yearly fee of ₹4,200",
        "Available in both Distance (ODL) and 100% Online modes"
      ],
      curriculum: [
        { semester: "Year 1", subjects: ["Financial Accounting", "Business Law", "Business Organization", "Environmental Studies"] },
        { semester: "Year 2", subjects: ["Corporate Accounting", "Company Law", "Income Tax Law & Practice", "Business Mathematics"] },
        { semester: "Year 3", subjects: ["Cost Accounting", "Auditing & Corporate Governance", "Banking & Insurance", "International Business"] }
      ],
      status: "published",
      createdAt: "2026-01-20T10:00:00.000Z",
      updatedAt: "2026-10-24T12:00:00.000Z"
    },
    {
      id: "ignou-ba",
      type: "ug",
      title: "Bachelor of Arts (BA General / BAG)",
      code: "BAG",
      slug: "bachelor-of-arts-bag",
      level: "Undergraduate (UG)",
      duration: "3 Years",
      fee: "₹12,000 Total",
      eligibility: "10+2 in any stream from recognized board.",
      mode: "Distance",
      badge: "Popular UG",
      shortDescription: "Multidisciplinary humanities program with specializations across History, Political Science, Economics, Psychology, and English.",
      status: "published",
      createdAt: "2026-01-22T10:00:00.000Z",
      updatedAt: "2026-10-24T12:00:00.000Z"
    },
    {
      id: "ignou-bsc",
      type: "ug",
      title: "Bachelor of Science (B.Sc General / BSCG)",
      code: "BSCG",
      slug: "bachelor-of-science-bscg",
      level: "Undergraduate (UG)",
      duration: "3 Years",
      fee: "₹17,100 Total",
      eligibility: "10+2 with Science subjects (Physics, Chemistry, Biology/Maths).",
      mode: "Distance",
      badge: "Hands-on Labs",
      shortDescription: "Science foundation with practical laboratory courses in Physics, Chemistry, Life Sciences, and Mathematics.",
      status: "published",
      createdAt: "2026-02-01T10:00:00.000Z",
      updatedAt: "2026-10-24T12:00:00.000Z"
    },

    // PG Programs
    {
      id: "ignou-mca",
      type: "pg",
      title: "Master of Computer Applications (MCA - 2 Years)",
      code: "MCA",
      slug: "master-of-computer-applications-mca",
      level: "Postgraduate (PG)",
      duration: "2 Years (Revised AICTE)",
      fee: "₹48,000 Total (₹12,000/semester)",
      eligibility: "Passed BCA / B.Sc (Computer Science/IT) or graduation with Maths in 12th/Graduation + bridge courses.",
      mode: "Distance & Online",
      badge: "AICTE Approved",
      shortDescription: "Revised 2-year curriculum aligned with latest AICTE norms covering AI, Machine Learning, Cloud Systems, and Full-Stack Architecture.",
      overview: "The revised 2-year IGNOU MCA program delivers advanced computing education suitable for working tech professionals.",
      highlights: [
        "AICTE and UGC-DEB approved 2-year duration",
        "Includes advanced AI/ML, Cloud Architecture, and Software Engineering",
        "Extensive practical coursework with industry-guided capstone project"
      ],
      curriculum: [
        { semester: "Semester 1", subjects: ["Design & Analysis of Algorithms", "Advanced Computer Networks", "Software Engineering & Architecture", "Python & Data Science Lab"] },
        { semester: "Semester 2", subjects: ["Data Warehousing & Mining", "Object Oriented Analysis & Java", "Cloud Computing & DevOps", "Advanced Java Lab"] },
        { semester: "Semester 3", subjects: ["Artificial Intelligence & Machine Learning", "Mobile Computing", "Cyber Security & Forensics", "AI/ML Lab"] },
        { semester: "Semester 4", subjects: ["Enterprise Architecture", "Research Methodology", "Major Capstone Software Project"] }
      ],
      status: "published",
      createdAt: "2026-01-10T10:00:00.000Z",
      updatedAt: "2026-10-24T12:00:00.000Z"
    },
    {
      id: "ignou-mcom",
      type: "pg",
      title: "Master of Commerce (M.Com)",
      code: "M.COM",
      slug: "master-of-commerce-mcom",
      level: "Postgraduate (PG)",
      duration: "2 Years",
      fee: "₹18,600 Total",
      eligibility: "Bachelor's Degree in Commerce or any recognized Bachelor's Degree with 50% marks.",
      mode: "Distance & Online",
      badge: "Finance & Trade",
      shortDescription: "Advanced business concepts, international finance, corporate strategy, accounting standards, and international marketing.",
      status: "published",
      createdAt: "2026-01-12T10:00:00.000Z",
      updatedAt: "2026-10-24T12:00:00.000Z"
    },
    {
      id: "ignou-meg",
      type: "pg",
      title: "Master of Arts in English (MEG)",
      code: "MEG",
      slug: "master-of-arts-in-english-meg",
      level: "Postgraduate (PG)",
      duration: "2 Years",
      fee: "₹14,600 Total",
      eligibility: "Bachelor's Degree or a higher degree from a recognized University.",
      mode: "Distance",
      badge: "High Enrolment",
      shortDescription: "British literature, American writing, Indian writing in English, literary theory, and linguistics.",
      status: "published",
      createdAt: "2026-01-15T10:00:00.000Z",
      updatedAt: "2026-10-24T12:00:00.000Z"
    },

    // PG Flagship Management Degree
    {
      id: "ignou-mba-general",
      type: "pg",
      title: "IGNOU MBA (General Management)",
      code: "MBA",
      slug: "ignou-mba-general-management",
      level: "Postgraduate (PG)",
      duration: "2 Years (4 Semesters)",
      fee: "₹62,000 Total (₹15,500/semester)",
      eligibility: "Passed Bachelor Degree of Minimum 3 years with at least 50% marks (45% for reserved category). Direct admission based on merit.",
      mode: "Distance",
      badge: "Flagship MBA",
      shortDescription: "AICTE-approved master degree offering specializations across Finance, Marketing, Human Resources, and Operations.",
      overview: "IGNOU MBA is India's most popular open management degree, approved by AICTE and UGC-DEB, providing top-tier corporate business management education at a fraction of private B-school costs.",
      highlights: [
        "AICTE & UGC-DEB recognized degree",
        "Direct admission for eligible bachelor graduates",
        "Total fee of just ₹62,000 for entire 2 years",
        "Options for dual specialization in final year"
      ],
      curriculum: [
        { semester: "Semester 1", subjects: ["Management Functions & Organizational Behaviour", "Human Resource Management", "Economic & Social Environment", "Accounting for Managers"] },
        { semester: "Semester 2", subjects: ["Marketing Management", "Financial Management", "Quantitative Analysis for Managerial Applications", "Operations Management"] },
        { semester: "Semester 3", subjects: ["Strategic Management", "Information Systems for Managers", "Specialization Elective 1", "Specialization Elective 2"] },
        { semester: "Semester 4", subjects: ["Business Ethics & Corporate Governance", "Specialization Elective 3", "Specialization Elective 4", "Project Work / Dissertation"] }
      ],
      status: "published",
      createdAt: "2026-01-05T10:00:00.000Z",
      updatedAt: "2026-10-24T12:00:00.000Z"
    }
  ],

  blogs: [
    {
      id: "blog-admission-guide-2026",
      title: "Step-by-Step IGNOU Admission Guide for July 2026-27 Session",
      slug: "step-by-step-ignou-admission-guide-2026",
      excerpt: "Everything you need to know about fresh admissions, Samarth portal registration, required documents, fee concessions, and confirmation.",
      content: "Indira Gandhi National Open University (IGNOU) conducts admissions twice a year: January and July cycles. This complete guide provides step-by-step instructions for enrolling in over 150 undergraduate, postgraduate, diploma, and certificate programs via the official Samarth portal.",
      category: "Admission Updates",
      author: "Academic Advisory Team",
      readTime: "6 min read",
      tags: ["Admission 2026-27", "Samarth Portal", "Eligibility", "IGNOU Guide"],
      status: "published",
      createdAt: "2026-02-10T10:00:00.000Z",
      updatedAt: "2026-10-24T12:00:00.000Z"
    },
    {
      id: "blog-assignment-submission-guide",
      title: "How to Submit IGNOU Assignments Online & Offline with High Marks",
      slug: "how-to-submit-ignou-assignments-online-offline",
      excerpt: "Assignments carry 30% weightage in your final grade card. Learn the correct format, front page layout, submission deadlines, and evaluation tricks.",
      content: "Submitting assignments on time is mandatory to appear for the Term-End Examinations (TEE). In this detailed guide, we break down how to prepare your handwritten assignments, verify your regional center's submission mode (Google Form / Portal / Study Center submission), and check your assignment status marks.",
      category: "Student Guides",
      author: "Senior Counselor",
      readTime: "5 min read",
      tags: ["Assignments", "TEE Exams", "Study Centers", "Tips"],
      status: "published",
      createdAt: "2026-02-15T10:00:00.000Z",
      updatedAt: "2026-10-24T12:00:00.000Z"
    },
    {
      id: "blog-passing-marks-grading-system",
      title: "IGNOU Passing Marks & 10-Point Grading System Explained",
      slug: "ignou-passing-marks-and-grading-system-explained",
      excerpt: "A comprehensive breakdown of the 35% vs 40% rule across Bachelor's, Master's, and Diploma programs.",
      content: "Many students are confused about the exact passing threshold in IGNOU theory and assignment components. Learn how GPA, SGPA, CGPA, and letter grades are calculated, and what happens if you score lower in assignments than theory exams.",
      category: "Exam & Results",
      author: "Academic Desk",
      readTime: "4 min read",
      tags: ["Grade Card", "Passing Marks", "Grading System"],
      status: "published",
      createdAt: "2026-02-20T10:00:00.000Z",
      updatedAt: "2026-10-24T12:00:00.000Z"
    }
  ],

  news: [],

  studentResources: [
    {
      id: "res-hall-ticket",
      title: "Hall Ticket / Admit Card (TEE)",
      slug: "download-hall-ticket-admit-card",
      category: "Exams",
      badge: "Direct Download",
      description: "Download Term-End Examination (TEE) Hall Ticket by entering your 9-digit or 10-digit enrollment number.",
      linkText: "Download Hall Ticket Portal",
      linkUrl: "/ignou-hall-ticket",
      instructions: [
        "Enter your 9 or 10 digit Enrollment Number",
        "Select your Program Code (e.g., BCA, MBA, BCOM)",
        "Click Submit to view and print your Hall Ticket",
        "Carry your printed Hall Ticket along with valid IGNOU Student Identity Card to the exam center"
      ],
      iconName: "FileText",
      status: "published",
      createdAt: "2026-01-01T10:00:00.000Z",
      updatedAt: "2026-10-24T12:00:00.000Z"
    },
    {
      id: "res-assignment-status",
      title: "Assignment Question Papers & Submission Status",
      slug: "assignment-question-papers-and-status",
      category: "Assignments",
      badge: "30% Weightage",
      description: "Download official session assignment booklets and check the status of marks uploaded by regional study centers.",
      linkText: "Check Assignment Status",
      linkUrl: "/ignou-assignment",
      instructions: [
        "Download latest assignment question papers for your respective session",
        "Prepare handwritten responses on A4 sheets",
        "Attach the official IGNOU assignment front page with enrollment and study center details",
        "Submit at your allotted Study Center or uploaded online if instructed by the Regional Center"
      ],
      iconName: "CheckCircle",
      status: "published",
      createdAt: "2026-01-02T10:00:00.000Z",
      updatedAt: "2026-10-24T12:00:00.000Z"
    },
    {
      id: "res-grade-card",
      title: "Grade Card & Term-End Examination Results",
      slug: "grade-card-and-tee-results",
      category: "Results",
      badge: "Real-time Sync",
      description: "View consolidated statement of marks for all completed assignment, theory, lab, and project components.",
      linkText: "View Grade Card",
      linkUrl: "/ignou-gradecard",
      iconName: "Award",
      status: "published",
      createdAt: "2026-01-03T10:00:00.000Z",
      updatedAt: "2026-10-24T12:00:00.000Z"
    },
    {
      id: "res-re-registration",
      title: "Samarth Re-Registration Portal",
      slug: "samarth-re-registration-portal",
      category: "Admissions",
      badge: "Next Semester",
      description: "Official portal to re-register and pay module fees for the next semester/year without waiting for previous results.",
      linkText: "Proceed to Re-Registration",
      linkUrl: "/ignou-re-registration",
      iconName: "Clock",
      status: "published",
      createdAt: "2026-01-04T10:00:00.000Z",
      updatedAt: "2026-10-24T12:00:00.000Z"
    },
    {
      id: "res-egyankosh",
      title: "eGyanKosh Free Study Books (PDF Repository)",
      slug: "egyankosh-free-study-books-download",
      category: "Study Material",
      badge: "100% Free",
      description: "Access the National Digital Repository containing self-learning materials (SLMs) for all IGNOU courses in PDF format.",
      linkText: "Access eGyanKosh",
      linkUrl: "/ignou-study-material",
      iconName: "BookOpen",
      status: "published",
      createdAt: "2026-01-05T10:00:00.000Z",
      updatedAt: "2026-10-24T12:00:00.000Z"
    }
  ],

  homePage: {
    announcementTicker: "",
    heroHeadline: "Empower Your Career with IGNOU Distance & Online Degrees 2026-27",
    heroSubtitle: "Admissions open for July 2026-27 academic session. Choose from 150+ UGC-DEB recognized degree programs with flexible self-paced learning and pan-India exam centers.",
    learnersCount: "4.0M+",
    programsCount: "150+",
    naacRating: "NAAC A++",
    centersCount: "67",
    admissionFormHeading: "Apply for Admission 2026-27",
    admissionFormSubheading: "Check eligibility, course fee & get personalized expert counseling",
    aboutTitle: "About IGNOU Distance Education – Indira Gandhi National Open University",
    aboutParagraphs: [
      "Established in 1985, IGNOU, or Indira Gandhi National Open University, is India's sole national and the world's largest open university. Renowned for its comprehensive range of undergraduate and postgraduate courses. IGNOU is a popular choice for distance and online education.",
      "The university is recognized for offering flexible learning opportunities to students, working professionals, homemakers, and aspirants preparing for competitive examinations. IGNOU regularly updates its curriculum to meet current industry and academic requirements while maintaining affordable and accessible education.",
      "They admit students in January and July sessions and offer over 333 courses in various subjects including Online MBA. It has study centers all over India. They cover subjects like Arts, Commerce, Management, and research programs, providing different interests. Known for its strong educational foundation and supportive faculty, This is a top institution in the field of Online and Distance Education."
    ],
    latestNews: [
      {
        id: "news-1",
        title: "IGNOU Online Admission Portal for July 2026-27",
        link: "#admission-form",
        isNew: true,
        date: "July 2026-27"
      },
      {
        id: "news-2",
        title: "IGNOU 2026-27 Assignment – Find Course Code, Download & Verify Validity",
        link: "#assignment-status",
        isNew: true,
        date: "Latest"
      },
      {
        id: "news-3",
        title: "IGNOU New Registration for July 2026-27",
        link: "#admission-form",
        isNew: true,
        date: "July 2026-27"
      },
      {
        id: "news-4",
        title: "DEB ID is mandatory for learners enrolling in ODL/Online programmes",
        link: "#deb-guidelines",
        isNew: true,
        date: "Notice"
      },
      {
        id: "news-5",
        title: "Guidelines and Instructions for Submission of On-Line Examination form Only for ODL & Online Programmes",
        link: "#exam-form",
        isNew: true,
        date: "TEE Exam"
      },
      {
        id: "news-6",
        title: "Date Sheet for Term End Examination (TEE) Released",
        link: "#datesheet",
        isNew: true,
        date: "TEE"
      },
      {
        id: "news-7",
        title: "Re-Registration Open for Next Semester / Year Students",
        link: "#re-registration",
        isNew: false,
        date: "Registration"
      }
    ],
    updatedAt: "2026-10-24T12:00:00.000Z"
  },

  settings: {
    portalName: "Edukyu x IGNOU Portal",
    supportPhone: "+91 83368 89553",
    supportEmail: "hi@edukyu.com",
    campusAddress: "IGNOU Maidan Garhi, New Delhi - 110068, India",
    admissionSession: "July 2026-27",
    socialLinks: {
      facebook: "https://facebook.com/ignou",
      twitter: "https://twitter.com/officialignou",
      youtube: "https://youtube.com/ignou",
      linkedin: "https://linkedin.com/school/ignou"
    },
    updatedAt: "2026-10-24T12:00:00.000Z"
  },
  adminUsers: DEFAULT_ADMIN_USERS,
};

// Helper to ensure data directory and file exist
function getStore(): DataStore {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, JSON.stringify(INITIAL_DATA, null, 2), "utf8");
      return INITIAL_DATA;
    }
    const content = fs.readFileSync(DATA_FILE, "utf8");
    const store = JSON.parse(content) as DataStore;
    let storeDirty = false;
    if (!store.adminUsers || store.adminUsers.length === 0) {
      store.adminUsers = [...DEFAULT_ADMIN_USERS];
      storeDirty = true;
    }
    if (!Array.isArray(store.news)) {
      store.news = [...(INITIAL_DATA.news || [])];
      storeDirty = true;
    }
    if (storeDirty) {
      saveStore(store);
    }
    return store;
  } catch (e) {
    console.error("[admin-data] Read Error:", e);
    return INITIAL_DATA;
  }
}

function saveStore(store: DataStore): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), "utf8");
  } catch (e) {
    console.error("[admin-data] Write Error:", e);
  }
}

// Status helper
export async function getDatabaseStatus(): Promise<{
  connected: boolean;
  provider: "Google Cloud Firestore" | "Local File Store";
  projectId: string;
  databaseId: string;
}> {
  const isAvailable = isFirestoreAvailable();
  return {
    connected: isAvailable,
    provider: isAvailable ? "Google Cloud Firestore" : "Local File Store",
    projectId: getFirebaseProjectId(),
    databaseId: "default",
  };
}

// Auto-seed helper to ensure Firestore is never empty (deduplicated + cached reads + backoff)
let isSeededChecked = false;
let seedPromise: Promise<void> | null = null;
let firestoreBackoffUntil = 0;
const FIRESTORE_BACKOFF_MS = 15_000;
const FIRESTORE_READ_TIMEOUT_MS = 8_000;
const CACHE_TTL_MS = 30_000;
const globalCacheStore = globalThis as unknown as {
  __ignouReadCache?: Map<string, { data: unknown; expiresAt: number }>;
  __ignouInFlightCache?: Map<string, Promise<unknown>>;
  __ignouLastKnownArticles?: Partial<Record<"blogs" | "news", Blog[]>>;
};
const readCache =
  globalCacheStore.__ignouReadCache ??
  (globalCacheStore.__ignouReadCache = new Map<string, { data: unknown; expiresAt: number }>());
const inFlightCache =
  globalCacheStore.__ignouInFlightCache ??
  (globalCacheStore.__ignouInFlightCache = new Map<string, Promise<unknown>>());
const lastKnownArticles =
  globalCacheStore.__ignouLastKnownArticles ??
  (globalCacheStore.__ignouLastKnownArticles = {});

function getActiveDb() {
  if (Date.now() < firestoreBackoffUntil) {
    return null;
  }
  return getDb();
}

function logFirestoreFallback(scope: string, err: unknown): void {
  const msg = err instanceof Error ? err.message : String(err);
  // Single query timeouts on cold start should not block other collections from querying Firestore
  if (!msg.includes("Operation timed out")) {
    firestoreBackoffUntil = Date.now() + FIRESTORE_BACKOFF_MS;
  }
  console.warn(`[admin-data:firestore] ${scope} fallback to local store: ${msg}`);
}

async function getCached<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  const hit = readCache.get(key);
  if (hit && hit.expiresAt > Date.now()) {
    return hit.data as T;
  }
  const existing = inFlightCache.get(key);
  if (existing) {
    return existing as Promise<T>;
  }
  const pending = fetcher()
    .then((data) => {
      readCache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
      return data;
    })
    .finally(() => {
      inFlightCache.delete(key);
    });
  inFlightCache.set(key, pending);
  return pending;
}

function invalidateCache(prefix?: string): void {
  if (!prefix) {
    readCache.clear();
    inFlightCache.clear();
    return;
  }
  for (const k of readCache.keys()) {
    if (k.startsWith(prefix)) readCache.delete(k);
  }
  for (const k of inFlightCache.keys()) {
    if (k.startsWith(prefix)) inFlightCache.delete(k);
  }
}

async function ensureFirestoreSeeded(): Promise<void> {
  if (isSeededChecked) return;
  if (seedPromise) return seedPromise;
  const db = getActiveDb();
  if (!db) return;
  seedPromise = (async () => {
    try {
      const snap = await withTimeout(db.collection("programs").limit(1).get(), 2500);
      if (snap.empty) {
        console.log("[admin-data:firestore] Seeding initial data to Firestore...");
        const store = getStore();
        const pBatch = db.batch();
        store.programs.forEach((p) => {
          pBatch.set(db.collection("programs").doc(p.id), p);
        });
        await pBatch.commit();

        const bBatch = db.batch();
        store.blogs.forEach((b) => {
          bBatch.set(db.collection("blogs").doc(b.id), b);
        });
        await bBatch.commit();

        const rBatch = db.batch();
        store.studentResources.forEach((r) => {
          rBatch.set(db.collection("studentResources").doc(r.id), r);
        });
        await rBatch.commit();

        await db.collection("homePage").doc("default").set(store.homePage);
        await db.collection("settings").doc("default").set(store.settings);

        const uBatch = db.batch();
        (store.adminUsers || DEFAULT_ADMIN_USERS).forEach((u) => {
          uBatch.set(db.collection("adminUsers").doc(u.id), u);
        });
        await uBatch.commit();
        console.log("[admin-data:firestore] Seeding completed!");
      }
      isSeededChecked = true;
    } catch (err) {
      logFirestoreFallback("ensureFirestoreSeeded", err);
    } finally {
      seedPromise = null;
    }
  })();
  return seedPromise;
}

// PROGRAM CRUD
function sanitizeProgram(p: Program): Program {
  return {
    ...p,
    title: stripDecorativeIcons(p.title),
    shortDescription: p.shortDescription
      ? stripDecorativeIcons(p.shortDescription)
      : p.shortDescription,
    overview: p.overview ? stripDecorativeIcons(p.overview) : p.overview,
    ...(p.heroImage ? { heroImage: sanitizeSafeUrl(p.heroImage) || "" } : {}),
    ...(p.canonicalUrl !== undefined
      ? { canonicalUrl: sanitizeSafeUrl(p.canonicalUrl) || "" }
      : {}),
    ...(p.heroImageAlt ? { heroImageAlt: stripDecorativeIcons(p.heroImageAlt) } : {}),
    ...(Array.isArray(p.admissionHighlights)
      ? {
        admissionHighlights: p.admissionHighlights
          .map((item) => stripDecorativeIcons(item))
          .filter((item) => item.trim().length > 0),
      }
      : {}),
    ...(Array.isArray(p.customSections)
      ? { customSections: sanitizeCustomSections(p.customSections) }
      : {}),
  };
}

export async function getPrograms(type?: "ug" | "pg"): Promise<Program[]> {
  const all = await getCached("programs:all", async () => {
    await ensureFirestoreSeeded();
    const db = getActiveDb();
    if (db) {
      try {
        const snap = await withTimeout(db.collection("programs").get(), 2500);
        if (!snap.empty) {
          const list = snap.docs.map((d: QueryDocumentSnapshot) =>
            sanitizeProgram(d.data() as Program)
          );
          list.sort((a, b) => {
            if (a.displayOrder !== undefined && b.displayOrder !== undefined) {
              return a.displayOrder - b.displayOrder;
            }
            return new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime();
          });
          return list;
        }
      } catch (err) {
        logFirestoreFallback("getPrograms", err);
      }
    }
    return getStore().programs.map(sanitizeProgram);
  });

  if (type) {
    return all.filter((p) => p.type === type);
  }
  return all.filter((p) => p.type === "ug" || p.type === "pg");
}

export async function getProgramById(id: string): Promise<Program | null> {
  await ensureFirestoreSeeded();
  const db = getActiveDb();
  if (db) {
    try {
      const docSnap = await withTimeout(db.collection("programs").doc(id).get(), 2500);
      if (docSnap.exists) {
        return sanitizeProgram(docSnap.data() as Program);
      }
      const slugSnap = await withTimeout(
        db.collection("programs").where("slug", "==", id).limit(1).get(),
        2500
      );
      if (!slugSnap.empty) {
        return sanitizeProgram(slugSnap.docs[0].data() as Program);
      }
    } catch (err) {
      logFirestoreFallback("getProgramById", err);
    }
  }

  const store = getStore();
  const found = store.programs.find((p) => p.id === id || p.slug === id);
  return found ? sanitizeProgram(found) : null;
}

export async function getProgramBySlug(slug: string): Promise<Program | null> {
  const all = await getPrograms();
  const cleanSlug = slug.toLowerCase().trim();

  // 1. Exact match on slug, id, or code
  const exact = all.find(
    (item) =>
      item.slug.toLowerCase() === cleanSlug ||
      item.id.toLowerCase() === cleanSlug ||
      item.code?.toLowerCase() === cleanSlug
  );
  if (exact) return exact;

  // 2. Flexible match (e.g. mba, bca, meg, mcom)
  return (
    all.find(
      (item) =>
        (item.code && cleanSlug.split("-").includes(item.code.toLowerCase())) ||
        item.slug.toLowerCase().includes(cleanSlug) ||
        cleanSlug.includes(item.slug.toLowerCase())
    ) || null
  );
}

export async function saveProgram(program: Program): Promise<Program> {
  const now = new Date().toISOString();
  const id = program.id || `program-${Date.now()}`;
  const toSave: Program = sanitizeProgram({
    ...program,
    id,
    createdAt: program.createdAt || now,
    updatedAt: now,
  });

  const db = getDb();
  if (db) {
    try {
      await db.collection("programs").doc(id).set(toSave, { merge: true });
    } catch (err) {
      console.error("[admin-data:firestore] saveProgram error:", err);
    }
  }

  const store = getStore();
  const idx = store.programs.findIndex((p) => p.id === id);
  if (idx >= 0) {
    store.programs[idx] = toSave;
  } else {
    store.programs.unshift(toSave);
  }
  saveStore(store);
  invalidateCache("programs:");

  return toSave;
}

export async function deleteProgram(id: string): Promise<boolean> {
  let deleted = false;
  const db = getDb();
  if (db) {
    try {
      await db.collection("programs").doc(id).delete();
      deleted = true;
    } catch (err) {
      console.error("[admin-data:firestore] deleteProgram error:", err);
    }
  }

  const store = getStore();
  const initialLen = store.programs.length;
  store.programs = store.programs.filter((p) => p.id !== id);
  if (store.programs.length !== initialLen) {
    saveStore(store);
    deleted = true;
  }
  invalidateCache("programs:");
  return deleted;
}

// BLOG CRUD
function sanitizeBlog(b: Blog): Blog {
  return {
    ...b,
    title: stripDecorativeIcons(b.title),
    excerpt: b.excerpt ? stripDecorativeIcons(b.excerpt) : b.excerpt,
    content: b.content ? sanitizePublicHtml(b.content) : b.content,
    ...(Array.isArray(b.sections)
      ? {
        sections: b.sections.map((s) => ({
          ...s,
          content: s.content ? sanitizePublicHtml(s.content) : s.content,
        })),
      }
      : {}),
    ...(b.customFormHtml ? { customFormHtml: sanitizePublicHtml(b.customFormHtml) } : {}),
    ...(b.googleFormUrl ? { googleFormUrl: sanitizeSafeUrl(b.googleFormUrl) || "" } : {}),
    ...(b.headerBgImage ? { headerBgImage: sanitizeSafeUrl(b.headerBgImage) || "" } : {}),
    ...(b.headerFgImage ? { headerFgImage: sanitizeSafeUrl(b.headerFgImage) || "" } : {}),
    ...(typeof b.isCanonical === "boolean" ? { isCanonical: b.isCanonical } : {}),
    ...(b.canonicalUrl ? { canonicalUrl: sanitizeSafeUrl(b.canonicalUrl) || "" } : {}),
    ...(b.redirectUrl
      ? { redirectUrl: sanitizeSafeUrl(b.redirectUrl, { allowHash: false }) || "" }
      : {}),
  };
}

function sanitizeResource(r: StudentResource): StudentResource {
  return {
    ...r,
    title: stripDecorativeIcons(r.title),
    description: r.description ? stripDecorativeIcons(r.description) : r.description,
    linkUrl: sanitizeResourceLinkUrl(r.linkUrl, r.slug),
  };
}

function sortBlogsList(list: Blog[]): Blog[] {
  return [...list].sort((a, b) => {
    const aHasOrder = typeof a.displayOrder === "number" && Number.isFinite(a.displayOrder);
    const bHasOrder = typeof b.displayOrder === "number" && Number.isFinite(b.displayOrder);
    if (aHasOrder && bHasOrder && a.displayOrder !== b.displayOrder) {
      return (a.displayOrder as number) - (b.displayOrder as number);
    }
    if (aHasOrder !== bHasOrder) {
      return aHasOrder ? -1 : 1;
    }
    return new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime();
  });
}

async function getArticleCollection(
  collectionName: "blogs" | "news",
  cacheKey: string,
  storeKey: "blogs" | "news"
): Promise<Blog[]> {
  return getCached(cacheKey, async () => {
    await ensureFirestoreSeeded();
    const db = getActiveDb();
    if (db) {
      try {
        const snap = await withTimeout(
          db.collection(collectionName).get(),
          FIRESTORE_READ_TIMEOUT_MS
        );
        if (!snap.empty) {
          const list = sortBlogsList(
            snap.docs.map((d: QueryDocumentSnapshot) => sanitizeBlog(d.data() as Blog))
          );
          lastKnownArticles[storeKey] = list;
          const store = getStore();
          if ((store[storeKey] || []).length !== list.length) {
            store[storeKey] = list;
            saveStore(store);
          }
          return list;
        }
        if (collectionName === "news") {
          return [];
        }
      } catch (err) {
        logFirestoreFallback(`get${collectionName}`, err);
        // Schedule quick retry instead of caching an empty fallback for 30s
        setTimeout(() => invalidateCache(`${collectionName}:`), 2000);
      }
    }

    const memFallback = lastKnownArticles[storeKey];
    if (memFallback && memFallback.length > 0) {
      return memFallback;
    }

    const store = getStore();
    const localList = store[storeKey] || [];
    return sortBlogsList(localList.map(sanitizeBlog));
  });
}

async function getArticleByIdFromCollection(
  collectionName: "blogs" | "news",
  storeKey: "blogs" | "news",
  id: string
): Promise<Blog | null> {
  await ensureFirestoreSeeded();
  const db = getActiveDb();
  if (db) {
    try {
      const docSnap = await withTimeout(db.collection(collectionName).doc(id).get(), 2500);
      if (docSnap.exists) {
        return sanitizeBlog(docSnap.data() as Blog);
      }
      const slugSnap = await withTimeout(
        db.collection(collectionName).where("slug", "==", id).limit(1).get(),
        2500
      );
      if (!slugSnap.empty) {
        return sanitizeBlog(slugSnap.docs[0].data() as Blog);
      }
    } catch (err) {
      logFirestoreFallback(`get${collectionName}ById`, err);
    }
  }

  const store = getStore();
  const found = (store[storeKey] || []).find((b) => b.id === id || b.slug === id);
  return found ? sanitizeBlog(found) : null;
}

export async function getBlogs(): Promise<Blog[]> {
  return getArticleCollection("blogs", "blogs:all", "blogs");
}

export async function getBlogById(id: string): Promise<Blog | null> {
  return getArticleByIdFromCollection("blogs", "blogs", id);
}

export class BlogValidationError extends Error {
  statusCode: number;
  constructor(message: string, statusCode: number = 400) {
    super(message);
    this.name = "BlogValidationError";
    this.statusCode = statusCode;
  }
}

export const NewsValidationError = BlogValidationError;

export async function getBlogBySlug(slug: string): Promise<Blog | null> {
  const all = await getBlogs();
  const cleanSlug = slug.toLowerCase().trim();

  return (
    all.find(
      (item) =>
        item.slug.toLowerCase() === cleanSlug ||
        item.id.toLowerCase() === cleanSlug
    ) || null
  );
}

async function getCollectionRedirectBySlug(
  all: Blog[],
  prefix: "blogs" | "news",
  slug: string
): Promise<{ to: string; type: "301" | "302" } | null> {
  const cleanSlug = slug.toLowerCase().trim().replace(/^\/+|\/+$/g, "");
  const cleanWithPrefix = `${prefix}/${cleanSlug}`;

  for (const item of all) {
    if (!Array.isArray(item.urlRedirects)) continue;
    for (const rule of item.urlRedirects) {
      const fromNorm = (rule.from || "").toLowerCase().trim().replace(/^\/+|\/+$/g, "");
      if (!fromNorm || !rule.to?.trim()) continue;
      if (fromNorm === cleanSlug || fromNorm === cleanWithPrefix) {
        const rawTo = rule.to.trim();
        const safeTo = rawTo.startsWith("http")
          ? sanitizeSafeUrl(rawTo)
          : rawTo.startsWith("/")
            ? rawTo
            : `/${prefix}/${slugify(rawTo)}`;
        if (safeTo) {
          return {
            to: safeTo,
            type: item.redirectType === "302" ? "302" : "301",
          };
        }
      }
    }
  }
  return null;
}

export async function getBlogRedirectBySlug(slug: string): Promise<{ to: string; type: "301" | "302" } | null> {
  const all = await getBlogs();
  return getCollectionRedirectBySlug(all, "blogs", slug);
}

async function saveArticleToCollection(
  article: Blog,
  options: {
    collectionName: "blogs" | "news";
    storeKey: "blogs" | "news";
    cachePrefix: "blogs:" | "news:";
    idPrefix: "blog" | "news";
    entityLabel: "Article" | "News";
    duplicateLabel: "blog" | "news item";
    existingList: Blog[];
  }
): Promise<Blog> {
  const cleanTitle = article.title?.trim() || "";
  if (!cleanTitle) {
    throw new BlogValidationError(`${options.entityLabel} title is required.`, 400);
  }

  const normalizedSlug = slugify(article.slug || cleanTitle);
  if (!normalizedSlug) {
    throw new BlogValidationError(
      "A valid URL slug (using letters, numbers, or hyphens) is required.",
      400
    );
  }

  const now = new Date().toISOString();
  const id =
    article.id || `${options.idPrefix}-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

  const existing = options.existingList.find((b) => b.id === id);
  const duplicate = options.existingList.find(
    (b) => b.slug.toLowerCase() === normalizedSlug && b.id !== id
  );
  if (duplicate) {
    throw new BlogValidationError(
      `A ${options.duplicateLabel} with the URL slug "${normalizedSlug}" already exists. Please choose a unique slug.`,
      409
    );
  }

  const normalizedDisplayOrder =
    article.displayOrder !== undefined &&
      article.displayOrder !== null &&
      String(article.displayOrder).trim() !== "" &&
      Number.isFinite(Number(article.displayOrder))
      ? Number(article.displayOrder)
      : undefined;

  const toSave: Blog = {
    ...article,
    id,
    title: stripDecorativeIcons(cleanTitle),
    slug: normalizedSlug,
    excerpt: article.excerpt ? stripDecorativeIcons(article.excerpt) : article.excerpt,
    content: article.content ? sanitizePublicHtml(article.content) : article.content,
    ...(Array.isArray(article.sections)
      ? {
        sections: article.sections.map((s) => ({
          ...s,
          content: s.content ? sanitizePublicHtml(s.content) : s.content,
        })),
      }
      : {}),
    coverImage: article.coverImage ? sanitizeSafeUrl(article.coverImage) || "" : article.coverImage,
    coverImageAlt: article.coverImageAlt?.trim() || "",
    headerBgImage: article.headerBgImage ? sanitizeSafeUrl(article.headerBgImage) || "" : "",
    headerBgAlt: article.headerBgAlt?.trim() || "",
    headerFgImage: article.headerFgImage ? sanitizeSafeUrl(article.headerFgImage) || "" : "",
    headerFgAlt: article.headerFgAlt?.trim() || "",
    contentImages: Array.isArray(article.contentImages)
      ? article.contentImages
        .map((img) => ({
          ...(img.id ? { id: img.id } : {}),
          url: sanitizeSafeUrl(img.url) || "",
          alt: img.alt?.trim() || "",
        }))
        .filter((img) => Boolean(img.url))
      : [],
    youtubeVideos: Array.isArray(article.youtubeVideos)
      ? article.youtubeVideos
        .map((v) => ({
          ...(v.id ? { id: v.id } : {}),
          url: sanitizeSafeUrl(v.url) || "",
          title: v.title?.trim() || "",
        }))
        .filter((v) => Boolean(v.url))
      : [],
    uploadedVideos: Array.isArray(article.uploadedVideos)
      ? article.uploadedVideos
        .map((v) => ({
          ...(v.id ? { id: v.id } : {}),
          url: sanitizeSafeUrl(v.url) || "",
          alt: v.alt?.trim() || "",
          ...(v.name ? { name: v.name } : {}),
          ...(v.mimeType ? { mimeType: v.mimeType } : {}),
        }))
        .filter((v) => Boolean(v.url))
      : [],
    faqs: Array.isArray(article.faqs)
      ? article.faqs
        .map((f) => ({
          question: f.question?.trim() || "",
          answer: f.answer?.trim() || "",
        }))
        .filter((f) => Boolean(f.question && f.answer))
      : [],
    customFormHtml: article.customFormHtml ? sanitizePublicHtml(article.customFormHtml) : "",
    googleFormUrl: article.googleFormUrl ? sanitizeSafeUrl(article.googleFormUrl) || "" : "",
    metaKeywords: article.metaKeywords?.trim() || "",
    isCanonical: Boolean(article.isCanonical),
    canonicalUrl: article.canonicalUrl ? sanitizeSafeUrl(article.canonicalUrl) || "" : "",
    redirectType:
      article.redirectType === "301" || article.redirectType === "302" ? article.redirectType : "none",
    redirectUrl: article.redirectUrl ? sanitizeSafeUrl(article.redirectUrl) || "" : "",
    urlRedirects: Array.isArray(article.urlRedirects)
      ? article.urlRedirects
        .map((r) => ({
          from: r.from?.trim() || "",
          to: r.to?.trim() || "",
        }))
        .filter((r) => Boolean(r.from && r.to))
      : [],
    schemaMarkup: article.schemaMarkup ? sanitizeSchemaMarkup(article.schemaMarkup) || "" : "",
    createdAt: article.createdAt || existing?.createdAt || now,
    updatedAt: now,
  };

  if (normalizedDisplayOrder !== undefined) {
    toSave.displayOrder = normalizedDisplayOrder;
  } else {
    delete toSave.displayOrder;
  }

  const db = getDb();
  if (db) {
    try {
      await withTimeout(db.collection(options.collectionName).doc(id).set(toSave), 4000);
      if (options.collectionName === "news") {
        await db.collection("settings").doc("news_seeded").set({
          seededAt: now,
        });
      }
    } catch (err) {
      console.error(`[admin-data:firestore] save${options.collectionName} error:`, err);
      throw new Error(
        `Failed to save ${options.duplicateLabel} to Cloud Firestore. Local fallback was skipped to prevent out-of-sync data.`
      );
    }
  }

  const store = getStore();
  const list = [...(store[options.storeKey] || [])];
  const idx = list.findIndex((b) => b.id === id);
  if (idx >= 0) {
    list[idx] = toSave;
  } else {
    list.unshift(toSave);
  }
  store[options.storeKey] = list;
  saveStore(store);
  invalidateCache(options.cachePrefix);

  return toSave;
}

async function deleteArticleFromCollection(
  id: string,
  collectionName: "blogs" | "news",
  storeKey: "blogs" | "news",
  cachePrefix: "blogs:" | "news:"
): Promise<boolean> {
  let deleted = false;
  const db = getDb();
  if (db) {
    try {
      await db.collection(collectionName).doc(id).delete();
      deleted = true;
    } catch (err) {
      console.error(`[admin-data:firestore] delete${collectionName} error:`, err);
    }
  }

  const store = getStore();
  const currentList = store[storeKey] || [];
  const nextList = currentList.filter((b) => b.id !== id);
  if (nextList.length !== currentList.length) {
    store[storeKey] = nextList;
    saveStore(store);
    deleted = true;
  }
  invalidateCache(cachePrefix);
  return deleted;
}

export async function saveBlog(blog: Blog): Promise<Blog> {
  const existingList = await getBlogs();
  return saveArticleToCollection(blog, {
    collectionName: "blogs",
    storeKey: "blogs",
    cachePrefix: "blogs:",
    idPrefix: "blog",
    entityLabel: "Article",
    duplicateLabel: "blog",
    existingList,
  });
}

export async function deleteBlog(id: string): Promise<boolean> {
  return deleteArticleFromCollection(id, "blogs", "blogs", "blogs:");
}

// NEWS CRUD
export async function getNews(): Promise<NewsArticle[]> {
  return getArticleCollection("news", "news:all", "news");
}

export async function getNewsById(id: string): Promise<NewsArticle | null> {
  return getArticleByIdFromCollection("news", "news", id);
}

export async function getNewsBySlug(slug: string): Promise<NewsArticle | null> {
  const all = await getNews();
  const cleanSlug = slug.toLowerCase().trim();

  return (
    all.find(
      (item) =>
        item.slug.toLowerCase() === cleanSlug ||
        item.id.toLowerCase() === cleanSlug
    ) || null
  );
}

export async function getNewsRedirectBySlug(
  slug: string
): Promise<{ to: string; type: "301" | "302" } | null> {
  const all = await getNews();
  return getCollectionRedirectBySlug(all, "news", slug);
}

export async function saveNews(newsItem: NewsArticle): Promise<NewsArticle> {
  const existingList = await getNews();
  return saveArticleToCollection(newsItem, {
    collectionName: "news",
    storeKey: "news",
    cachePrefix: "news:",
    idPrefix: "news",
    entityLabel: "News",
    duplicateLabel: "news item",
    existingList,
  });
}

export async function deleteNews(id: string): Promise<boolean> {
  return deleteArticleFromCollection(id, "news", "news", "news:");
}

// STUDENT RESOURCE CRUD
export async function getStudentResources(category?: string): Promise<StudentResource[]> {
  await ensureFirestoreSeeded();
  const db = getActiveDb();
  if (db) {
    try {
      let query: Query = db.collection("studentResources");
      if (category) {
        query = query.where("category", "==", category);
      }
      const snap = await withTimeout(query.get(), 2500);
      if (!snap.empty) {
        const list = snap.docs.map((d: QueryDocumentSnapshot) =>
          sanitizeResource(d.data() as StudentResource)
        );
        list.sort((a, b) => {
          if (a.displayOrder !== undefined && b.displayOrder !== undefined) {
            return a.displayOrder - b.displayOrder;
          }
          return new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime();
        });
        return list;
      }
    } catch (err) {
      logFirestoreFallback("getStudentResources", err);
    }
  }

  const store = getStore();
  const list = category
    ? store.studentResources.filter((r) => r.category === category)
    : store.studentResources;
  return list.map(sanitizeResource);
}

export async function getStudentResourceById(id: string): Promise<StudentResource | null> {
  await ensureFirestoreSeeded();
  const db = getActiveDb();
  if (db) {
    try {
      const docSnap = await withTimeout(db.collection("studentResources").doc(id).get(), 2500);
      if (docSnap.exists) {
        return sanitizeResource(docSnap.data() as StudentResource);
      }
      const slugSnap = await withTimeout(
        db.collection("studentResources").where("slug", "==", id).limit(1).get(),
        2500
      );
      if (!slugSnap.empty) {
        return sanitizeResource(slugSnap.docs[0].data() as StudentResource);
      }
    } catch (err) {
      logFirestoreFallback("getStudentResourceById", err);
    }
  }

  const store = getStore();
  const found = store.studentResources.find((r) => r.id === id || r.slug === id);
  return found ? sanitizeResource(found) : null;
}

export async function saveStudentResource(resource: StudentResource): Promise<StudentResource> {
  const now = new Date().toISOString();
  const id = resource.id || `res-${Date.now()}`;
  const toSave: StudentResource = {
    ...resource,
    id,
    createdAt: resource.createdAt || now,
    updatedAt: now,
  };

  const db = getDb();
  if (db) {
    try {
      await db.collection("studentResources").doc(id).set(toSave, { merge: true });
    } catch (err) {
      console.error("[admin-data:firestore] saveStudentResource error:", err);
    }
  }

  const store = getStore();
  const idx = store.studentResources.findIndex((r) => r.id === id);
  if (idx >= 0) {
    store.studentResources[idx] = toSave;
  } else {
    store.studentResources.unshift(toSave);
  }
  saveStore(store);
  invalidateCache("resources:");

  return toSave;
}

export async function deleteStudentResource(id: string): Promise<boolean> {
  let deleted = false;
  const db = getDb();
  if (db) {
    try {
      await db.collection("studentResources").doc(id).delete();
      deleted = true;
    } catch (err) {
      console.error("[admin-data:firestore] deleteStudentResource error:", err);
    }
  }

  const store = getStore();
  const initialLen = store.studentResources.length;
  store.studentResources = store.studentResources.filter((r) => r.id !== id);
  if (store.studentResources.length !== initialLen) {
    saveStore(store);
    deleted = true;
  }
  invalidateCache("resources:");
  return deleted;
}

function isActiveAllowedCmsPage(p: CmsPage): boolean {
  const groupStr = String(p.group || "");
  const navStr = String(p.navbarGroup || "");
  if (groupStr === "mba") return false;
  if (navStr === "online-ug" || navStr === "online-pg" || navStr === "mba") {
    return false;
  }
  return !isRemovedOnlineOrMbaRoute(p.route) && !isRemovedOnlineOrMbaRoute(p.id);
}

// UNIFIED CMS PAGES (Course Guides, Student Zone & Custom Pages)
async function getCmsPageOverrides(): Promise<CmsPage[]> {
  return getCached("cmsPages:overrides", async () => {
    await ensureFirestoreSeeded();
    const db = getActiveDb();
    if (db) {
      try {
        const snap = await withTimeout(db.collection("cmsPages").get(), 2500);
        if (!snap.empty) {
          return snap.docs
            .map((d: QueryDocumentSnapshot) => sanitizeCmsPage(d.data() as CmsPage))
            .filter(isActiveAllowedCmsPage);
        }
      } catch (err) {
        logFirestoreFallback("getCmsPageOverrides", err);
      }
    }

    const store = getStore();
    return (store.cmsPages || [])
      .map(sanitizeCmsPage)
      .filter(isActiveAllowedCmsPage);
  });
}

export async function getCmsPages(): Promise<CmsPage[]> {
  const [overrides, staticTemplates] = await Promise.all([
    getCmsPageOverrides(),
    Promise.resolve(getAllStaticPageTemplates()),
  ]);

  const overrideByRoute = new Map<string, CmsPage>();
  const overrideById = new Map<string, CmsPage>();
  for (const item of overrides) {
    overrideByRoute.set(item.route.toLowerCase(), item);
    overrideById.set(item.id.toLowerCase(), item);
  }

  const mergedStatic: CmsPage[] = staticTemplates.map((tpl) => {
    const match =
      overrideByRoute.get(tpl.route.toLowerCase()) ||
      overrideById.get(tpl.id.toLowerCase());
    if (!match) return tpl;
    return {
      ...tpl,
      ...match,
      id: match.id || tpl.id,
      route: tpl.route,
      isCustomPage: false,
      isCustomized: true,
    };
  });

  const staticRoutes = new Set(staticTemplates.map((t) => t.route.toLowerCase()));
  const customPages = overrides
    .filter((item) => !staticRoutes.has(item.route.toLowerCase()))
    .map((item) => ({
      ...item,
      isCustomPage: true,
      isCustomized: true,
    }));

  return [...customPages, ...mergedStatic];
}

export async function getCmsPageById(id: string): Promise<CmsPage | null> {
  const cleanId = id.trim().toLowerCase();
  if (isRemovedOnlineOrMbaRoute(cleanId)) return null;
  const overrides = await getCmsPageOverrides();
  const foundOverride = overrides.find(
    (p) => p.id.toLowerCase() === cleanId || p.route.toLowerCase() === `/${cleanId}`
  );
  const staticTpl = getStaticPageTemplateById(cleanId);

  if (foundOverride) {
    return {
      ...(staticTpl || {}),
      ...foundOverride,
      isCustomPage: !staticTpl,
      isCustomized: true,
    };
  }

  return staticTpl;
}

export async function getCmsPageByRoute(route: string): Promise<CmsPage | null> {
  const normalized = route.startsWith("/") ? route.toLowerCase() : `/${route.toLowerCase()}`;
  if (isRemovedOnlineOrMbaRoute(normalized)) return null;
  const overrides = await getCmsPageOverrides();
  const foundOverride = overrides.find(
    (p) =>
      p.route.toLowerCase() === normalized ||
      p.id.toLowerCase() === routeToCmsId(normalized)
  );
  const staticTpl = getStaticPageTemplateByRoute(normalized);

  if (foundOverride) {
    return {
      ...(staticTpl || {}),
      ...foundOverride,
      isCustomPage: !staticTpl,
      isCustomized: true,
    };
  }

  return staticTpl;
}

export async function saveCmsPage(page: CmsPage): Promise<CmsPage> {
  const now = new Date().toISOString();
  const sanitized = sanitizeCmsPage(page);
  const staticTpl = getStaticPageTemplateByRoute(sanitized.route);
  const id = sanitized.id || routeToCmsId(sanitized.route);
  const toSave: CmsPage = {
    ...sanitized,
    id,
    isCustomPage: !staticTpl,
    isCustomized: true,
    isDeleted: sanitized.isDeleted === true,
    createdAt: sanitized.createdAt || now,
    updatedAt: now,
  };

  const db = getDb();
  if (db) {
    try {
      await db.collection("cmsPages").doc(id).set(toSave, { merge: true });
    } catch (err) {
      console.error("[admin-data:firestore] saveCmsPage error:", err);
    }
  }

  const store = getStore();
  if (!Array.isArray(store.cmsPages)) {
    store.cmsPages = [];
  }
  const idx = store.cmsPages.findIndex(
    (p) => p.id === id || p.route.toLowerCase() === toSave.route.toLowerCase()
  );
  if (idx >= 0) {
    store.cmsPages[idx] = toSave;
  } else {
    store.cmsPages.unshift(toSave);
  }
  saveStore(store);
  invalidateCache("cmsPages:");

  return toSave;
}

export async function deleteCmsPage(id: string): Promise<boolean> {
  let deleted = false;
  const cleanId = id.trim();
  const db = getDb();
  if (db) {
    try {
      await db.collection("cmsPages").doc(cleanId).delete();
      deleted = true;
    } catch (err) {
      console.error("[admin-data:firestore] deleteCmsPage error:", err);
    }
  }

  const store = getStore();
  const prevLen = (store.cmsPages || []).length;
  store.cmsPages = (store.cmsPages || []).filter(
    (p) => p.id !== cleanId && routeToCmsId(p.route) !== cleanId
  );
  if (store.cmsPages.length !== prevLen) {
    saveStore(store);
    deleted = true;
  }
  invalidateCache("cmsPages:");
  return deleted;
}

export async function softDeleteOrDeleteCmsPage(
  id: string
): Promise<{ deleted: boolean; mode: "hard" | "soft" }> {
  const existing = await getCmsPageById(id);
  if (!existing) {
    return { deleted: false, mode: "hard" };
  }

  const staticTpl = getStaticPageTemplateByRoute(existing.route);
  if (!staticTpl) {
    const ok = await deleteCmsPage(existing.id);
    return { deleted: ok, mode: "hard" };
  }

  await saveCmsPage({
    ...existing,
    isDeleted: true,
    status: "draft",
  });
  return { deleted: true, mode: "soft" };
}

// HOME PAGE DATA
export async function getHomePageData(): Promise<HomePageData> {
  return getCached("homePage:default", async () => {
    await ensureFirestoreSeeded();
    const store = getStore();
    const db = getActiveDb();
    let result: HomePageData = store.homePage;
    if (db) {
      try {
        const snap = await withTimeout(
          db.collection("homePage").doc("default").get(),
          2500
        );
        if (snap.exists) {
          const firestoreData = snap.data() as HomePageData;
          result = {
            ...store.homePage,
            ...firestoreData,
            metaTitle: firestoreData.metaTitle || store.homePage.metaTitle,
            metaDescription: firestoreData.metaDescription || store.homePage.metaDescription,
            guide: firestoreData.guide || store.homePage.guide,
            aboutTitle: firestoreData.aboutTitle || store.homePage.aboutTitle,
            aboutParagraphs:
              firestoreData.aboutParagraphs && firestoreData.aboutParagraphs.length > 0
                ? firestoreData.aboutParagraphs
                : store.homePage.aboutParagraphs,
            latestNews:
              firestoreData.latestNews && firestoreData.latestNews.length > 0
                ? firestoreData.latestNews
                : store.homePage.latestNews,
          };
        }
      } catch (err) {
        logFirestoreFallback("getHomePageData", err);
      }
    }

    if (result.guide?.howToApply) {
      result = {
        ...result,
        guide: {
          ...result.guide,
          howToApply: {
            ...result.guide.howToApply,
            linkUrl: sanitizeGuideLinkUrl(result.guide.howToApply.linkUrl),
          },
        },
      };
    }

    return {
      ...result,
      ...(result.canonicalUrl !== undefined
        ? { canonicalUrl: sanitizeSafeUrl(result.canonicalUrl) || "" }
        : {}),
      ...(result.heroImage ? { heroImage: sanitizeSafeUrl(result.heroImage) || "" } : {}),
      ...(result.heroImageAlt ? { heroImageAlt: stripDecorativeIcons(result.heroImageAlt) } : {}),
      ...(result.certificateImage
        ? { certificateImage: sanitizeSafeUrl(result.certificateImage) || "" }
        : {}),
      ...(result.certificateImageAlt
        ? { certificateImageAlt: stripDecorativeIcons(result.certificateImageAlt) }
        : {}),
      ...(Array.isArray(result.customSections)
        ? { customSections: sanitizeCustomSections(result.customSections) }
        : {}),
    };
  });
}

export async function saveHomePageData(data: Partial<HomePageData>): Promise<HomePageData> {
  const store = getStore();
  const updated: HomePageData = {
    ...store.homePage,
    ...data,
    ...(data.canonicalUrl !== undefined
      ? { canonicalUrl: sanitizeSafeUrl(data.canonicalUrl) || "" }
      : {}),
    ...(data.heroImage !== undefined
      ? { heroImage: data.heroImage ? sanitizeSafeUrl(data.heroImage) || "" : "" }
      : {}),
    ...(data.certificateImage !== undefined
      ? {
        certificateImage: data.certificateImage
          ? sanitizeSafeUrl(data.certificateImage) || ""
          : "",
      }
      : {}),
    ...(Array.isArray(data.customSections)
      ? { customSections: sanitizeCustomSections(data.customSections) }
      : {}),
    updatedAt: new Date().toISOString(),
  };

  const db = getDb();
  if (db) {
    try {
      await db.collection("homePage").doc("default").set(updated, { merge: true });
    } catch (err) {
      console.error("[admin-data:firestore] saveHomePageData error:", err);
    }
  }

  store.homePage = updated;
  saveStore(store);
  invalidateCache("homePage:");
  return updated;
}

// SETTINGS
export async function getSiteSettings(): Promise<SiteSettings> {
  return getCached("settings:default", async () => {
    await ensureFirestoreSeeded();
    const db = getActiveDb();
    if (db) {
      try {
        const snap = await withTimeout(
          db.collection("settings").doc("default").get(),
          2500
        );
        if (snap.exists) {
          return snap.data() as SiteSettings;
        }
      } catch (err) {
        logFirestoreFallback("getSiteSettings", err);
      }
    }

    const store = getStore();
    return store.settings;
  });
}

export async function saveSiteSettings(data: Partial<SiteSettings>): Promise<SiteSettings> {
  const store = getStore();
  const updated: SiteSettings = {
    ...store.settings,
    ...data,
    updatedAt: new Date().toISOString(),
  };

  const db = getDb();
  if (db) {
    try {
      await db.collection("settings").doc("default").set(updated, { merge: true });
    } catch (err) {
      console.error("[admin-data:firestore] saveSiteSettings error:", err);
    }
  }

  store.settings = updated;
  saveStore(store);
  invalidateCache("settings:");
  return updated;
}

// DASHBOARD STATS
export async function getDashboardStats(): Promise<DashboardStats> {
  const [programs, blogs, news, resources, media, leads] = await Promise.all([
    getPrograms(),
    getBlogs(),
    getNews(),
    getStudentResources(),
    getMediaList(),
    getLeads({ limit: 250 }),
  ]);

  const totalUg = programs.filter((p) => p.type === "ug").length;
  const totalPg = programs.filter((p) => p.type === "pg").length;
  const totalBlogs = blogs.length;
  const totalNews = news.length;
  const totalStudentResources = resources.length;
  const totalMedia = media.length;

  const todayStr = new Date().toISOString().split("T")[0];
  const totalLeads = leads.length;
  const todayLeads = leads.filter((l) => {
    const d = (l.created_at_iso || l.created_at || "").toString().split("T")[0];
    return d === todayStr;
  }).length;
  const contactedLeads = leads.filter((l) => l.status === "contacted").length;
  const convertedLeads = leads.filter((l) => l.status === "enrolled").length;

  const activityList: DashboardStats["recentActivity"] = [];

  programs
    .filter((p) => p.type === "ug" || p.type === "pg")
    .slice(0, 4)
    .forEach((p) => {
      activityList.push({
        id: p.id,
        type: p.type === "ug" ? "ug" : "pg",
        title: p.title,
        href: `/admin/${p.type === "ug" ? "ug-programs" : "pg-programs"}/${p.id}`,
        status: p.status,
        updatedAt: p.updatedAt,
      });
    });

  blogs.slice(0, 3).forEach((b) => {
    activityList.push({
      id: b.id,
      type: "blog",
      title: b.title,
      href: `/admin/blogs/${b.id}`,
      status: b.status,
      updatedAt: b.updatedAt,
    });
  });

  news.slice(0, 3).forEach((n) => {
    activityList.push({
      id: n.id,
      type: "news",
      title: n.title,
      href: `/admin/news/${n.id}`,
      status: n.status,
      updatedAt: n.updatedAt,
    });
  });

  activityList.sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );

  return {
    totalUg,
    totalPg,
    totalBlogs,
    totalNews,
    totalStudentResources,
    totalMedia,
    totalLeads,
    todayLeads,
    contactedLeads,
    convertedLeads,
    recentLeads: leads.slice(0, 6),
    recentActivity: activityList.slice(0, 6),
  };
}

// MEDIA CRUD
export async function getMediaList(): Promise<MediaItem[]> {
  const db = getActiveDb();
  if (db) {
    try {
      const snap = await withTimeout(db.collection("media").get(), 2500);
      if (!snap.empty) {
        const list = snap.docs.map((d: QueryDocumentSnapshot) => d.data() as MediaItem);
        list.sort((a, b) => new Date(b.uploadedAt || 0).getTime() - new Date(a.uploadedAt || 0).getTime());
        return list;
      }
    } catch (err) {
      logFirestoreFallback("getMediaList", err);
    }
  }

  const store = getStore();
  return store.media || [];
}

export async function addMediaItem(item: MediaItem): Promise<MediaItem> {
  const db = getDb();
  if (db) {
    try {
      await db.collection("media").doc(item.id).set(item, { merge: true });
    } catch (err) {
      console.error("[admin-data:firestore] addMediaItem error:", err);
    }
  }

  const store = getStore();
  if (!store.media) store.media = [];
  store.media.unshift(item);
  saveStore(store);
  return item;
}

export async function deleteMediaItem(id: string): Promise<boolean> {
  let deleted = false;
  const db = getDb();
  if (db) {
    try {
      await db.collection("media").doc(id).delete();
      deleted = true;
    } catch (err) {
      console.error("[admin-data:firestore] deleteMediaItem error:", err);
    }
  }

  const store = getStore();
  if (!store.media) return deleted;
  const initialLen = store.media.length;
  store.media = store.media.filter((m) => m.id !== id);
  if (store.media.length !== initialLen) {
    saveStore(store);
    deleted = true;
  }
  return deleted;
}

// ADMIN USER & PASSWORD MANAGEMENT
export async function getAdminUsers(): Promise<StoredAdminUser[]> {
  const db = getActiveDb();
  if (db) {
    try {
      const snap = await withTimeout(db.collection("adminUsers").get(), 2500);
      if (!snap.empty) {
        return snap.docs.map((d: QueryDocumentSnapshot) => d.data() as StoredAdminUser);
      }
    } catch (err) {
      logFirestoreFallback("getAdminUsers", err);
    }
  }

  const store = getStore();
  return store.adminUsers || DEFAULT_ADMIN_USERS;
}

export async function getAdminByEmail(email: string): Promise<StoredAdminUser | null> {
  const users = await getAdminUsers();
  const clean = email.trim().toLowerCase();
  return users.find((u) => u.email.toLowerCase() === clean) || null;
}

export async function upgradeStoredAdminPasswordHash(
  email: string,
  plainPassword: string
): Promise<void> {
  const clean = email.trim().toLowerCase();
  const users = await getAdminUsers();
  const user = users.find((u) => u.email.toLowerCase() === clean);
  if (!user) return;

  const hashed = hashPassword(plainPassword);
  user.password = hashed;
  user.updatedAt = new Date().toISOString();

  const db = getDb();
  if (db) {
    try {
      await db.collection("adminUsers").doc(user.id).set(user, { merge: true });
    } catch (err) {
      console.error("[admin-data:firestore] upgradeStoredAdminPasswordHash error:", err);
    }
  }

  const store = getStore();
  if (store.adminUsers) {
    const sIdx = store.adminUsers.findIndex((u) => u.email.toLowerCase() === clean);
    if (sIdx >= 0) {
      store.adminUsers[sIdx] = user;
      saveStore(store);
    }
  }
}

export async function updateAdminPassword(
  email: string,
  oldPassword: string,
  newPassword: string
): Promise<{ success: boolean; error?: string }> {
  const clean = email.trim().toLowerCase();
  const users = await getAdminUsers();
  const user = users.find((u) => u.email.toLowerCase() === clean);

  if (!user) {
    return { success: false, error: "Administrator account not found." };
  }

  if (!verifyPassword(oldPassword, user.password)) {
    return { success: false, error: "Current password is incorrect." };
  }

  if (newPassword.trim().length < 6) {
    return { success: false, error: "New password must be at least 6 characters long." };
  }

  user.password = hashPassword(newPassword.trim());
  user.updatedAt = new Date().toISOString();

  const db = getDb();
  if (db) {
    try {
      await db.collection("adminUsers").doc(user.id).set(user, { merge: true });
    } catch (err) {
      console.error("[admin-data:firestore] updateAdminPassword error:", err);
    }
  }

  const store = getStore();
  if (!store.adminUsers || store.adminUsers.length === 0) {
    store.adminUsers = [...DEFAULT_ADMIN_USERS];
  }
  const sIdx = store.adminUsers.findIndex((u) => u.email.toLowerCase() === clean);
  if (sIdx >= 0) {
    store.adminUsers[sIdx] = user;
  } else {
    store.adminUsers.push(user);
  }
  saveStore(store);

  return { success: true };
}

export async function createAdminUser(userData: {
  email: string;
  name: string;
  password?: string;
  role?: "admin" | "superadmin" | "counselor" | "editor";
}): Promise<StoredAdminUser> {
  const cleanEmail = userData.email.trim().toLowerCase();
  const rawPassword = userData.password?.trim();
  if (!rawPassword || rawPassword.length < 6) {
    throw new Error("Password must be at least 6 characters.");
  }
  const id = `user-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const now = new Date().toISOString();
  const newUser: StoredAdminUser = {
    id,
    email: cleanEmail,
    name: userData.name.trim(),
    password: hashPassword(rawPassword),
    role: userData.role || "admin",
    createdAt: now,
    updatedAt: now,
  };

  const db = getDb();
  if (db) {
    try {
      await db.collection("adminUsers").doc(id).set(newUser);
    } catch (err) {
      console.error("[admin-data:firestore] createAdminUser error:", err);
    }
  }

  const store = getStore();
  if (!store.adminUsers || store.adminUsers.length === 0) {
    store.adminUsers = [...DEFAULT_ADMIN_USERS];
  }
  store.adminUsers.push(newUser);
  saveStore(store);

  return newUser;
}

export async function deleteAdminUser(id: string): Promise<boolean> {
  let deleted = false;
  const db = getDb();
  if (db) {
    try {
      await db.collection("adminUsers").doc(id).delete();
      deleted = true;
    } catch (err) {
      console.error("[admin-data:firestore] deleteAdminUser error:", err);
    }
  }

  const store = getStore();
  if (store.adminUsers) {
    const initialLen = store.adminUsers.length;
    store.adminUsers = store.adminUsers.filter((u) => u.id !== id);
    if (store.adminUsers.length !== initialLen) {
      saveStore(store);
      deleted = true;
    }
  }
  return deleted;
}

function withTimeout<T>(promise: Promise<T>, ms: number = FIRESTORE_READ_TIMEOUT_MS): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      timer = setTimeout(() => reject(new Error(`Operation timed out after ${ms}ms`)), ms);
    }),
  ]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

export async function insertLead(leadData: Partial<Lead>): Promise<{ id: string }> {
  const now = new Date().toISOString();
  const leadId = `lead-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
  const payload: Lead = {
    id: leadId,
    name: leadData.name || "",
    mobile: leadData.mobile || "",
    email: leadData.email || "",
    city: leadData.city || leadData.state || "Delhi",
    state: leadData.state || leadData.city || "Delhi",
    course: leadData.course || leadData.programme || "",
    programme: leadData.programme || leadData.course || "",
    prog_id: leadData.prog_id || "",
    university_name: leadData.university_name || "Indira Gandhi National Open University (IGNOU)",
    university_code: leadData.university_code || "IGNOU",
    source: leadData.source || leadData.source_name || "Website Form",
    source_name: leadData.source_name || "WS_IGNOU_EDU",
    source_id: leadData.source_id || "517",
    supplier_id: leadData.supplier_id || "",
    page_url: leadData.page_url || "",
    data_from: leadData.data_from || leadData.page_url || "",
    selected_challenges: leadData.selected_challenges || "",
    crm_status: leadData.crm_status || "pending",
    crm_lead_id: leadData.crm_lead_id || "",
    crm_response: leadData.crm_response || "",
    status: leadData.status || "new",
    created_at_iso: now,
    created_at: now,
  };

  const db = getDb();
  let createdId = leadId;
  if (db) {
    try {
      const docRef: DocumentReference = await withTimeout(
        db.collection("crm_leads").add(payload),
        2000
      );
      createdId = docRef.id;
      payload.id = createdId;
    } catch (err) {
      console.warn("[admin-data:firestore] insertLead warning (falling back to local):", err);
    }
  }

  // Also sync to local admin store
  try {
    const store = getStore();
    if (!store.crmLeads) {
      store.crmLeads = [];
    }
    store.crmLeads.unshift(payload);
    if (store.crmLeads.length > 500) {
      store.crmLeads = store.crmLeads.slice(0, 500);
    }
    saveStore(store);
  } catch (err) {
    console.warn("[admin-data:local] insertLead saveStore warning:", err);
  }

  return { id: createdId };
}

export async function getLeads(options?: {
  limit?: number;
  search?: string;
  course?: string;
  status?: string;
}): Promise<Lead[]> {
  const limitNum = options?.limit || 250;
  let leads: Lead[] = [];
  const db = getDb();
  if (db) {
    try {
      const snap: QuerySnapshot = await withTimeout(
        db
          .collection("crm_leads")
          .orderBy("created_at_iso", "desc")
          .limit(limitNum)
          .get(),
        2500
      );

      snap.forEach((doc: QueryDocumentSnapshot) => {
        leads.push({ id: doc.id, ...doc.data() } as Lead);
      });
    } catch (err) {
      console.warn("[admin-data:firestore] getLeads fallback to local:", err);
    }
  }

  if (leads.length === 0) {
    const store = getStore();
    leads = store.crmLeads || [];
  }

  // Filter in memory for robust multi-field support
  if (options?.status && options.status !== "all") {
    leads = leads.filter((l) => (l.status || "new") === options.status);
  }
  if (options?.course && options.course !== "all") {
    const c = options.course.toLowerCase();
    leads = leads.filter(
      (l) =>
        (l.course && l.course.toLowerCase().includes(c)) ||
        (l.programme && l.programme.toLowerCase().includes(c))
    );
  }
  if (options?.search) {
    const s = options.search.toLowerCase();
    leads = leads.filter(
      (l) =>
        (l.name && l.name.toLowerCase().includes(s)) ||
        (l.email && l.email.toLowerCase().includes(s)) ||
        (l.mobile && l.mobile.includes(s)) ||
        (l.city && l.city.toLowerCase().includes(s)) ||
        (l.state && l.state.toLowerCase().includes(s))
    );
  }

  return leads.slice(0, limitNum);
}

export async function updateLead(id: string, updates: Partial<Lead>): Promise<boolean> {
  let updated = false;
  const db = getDb();
  if (db) {
    try {
      await withTimeout(
        db.collection("crm_leads").doc(id).set(updates, { merge: true }),
        2000
      );
      updated = true;
    } catch (err) {
      console.warn("[admin-data:firestore] updateLead warning:", err);
    }
  }

  const store = getStore();
  if (store.crmLeads) {
    const idx = store.crmLeads.findIndex((l) => l.id === id);
    if (idx >= 0) {
      store.crmLeads[idx] = { ...store.crmLeads[idx], ...updates };
      saveStore(store);
      updated = true;
    }
  }
  return updated;
}

export async function deleteLead(id: string): Promise<boolean> {
  let deleted = false;
  const db = getDb();
  if (db) {
    try {
      await withTimeout(db.collection("crm_leads").doc(id).delete(), 2000);
      deleted = true;
    } catch (err) {
      console.warn("[admin-data:firestore] deleteLead warning:", err);
    }
  }

  const store = getStore();
  if (store.crmLeads) {
    const initialLen = store.crmLeads.length;
    store.crmLeads = store.crmLeads.filter((l) => l.id !== id);
    if (store.crmLeads.length !== initialLen) {
      saveStore(store);
      deleted = true;
    }
  }
  return deleted;
}

export async function getLeadStats() {
  const leads = await getLeads({ limit: 500 });
  const todayStr = new Date().toISOString().split("T")[0];

  const total = leads.length;
  const today = leads.filter((l) => {
    const d = (l.created_at_iso || l.created_at || "").toString().split("T")[0];
    return d === todayStr;
  }).length;
  const newLeads = leads.filter((l) => !l.status || l.status === "new").length;
  const contacted = leads.filter((l) => l.status === "contacted").length;
  const inProgress = leads.filter((l) => l.status === "in-progress").length;
  const enrolled = leads.filter((l) => l.status === "enrolled").length;

  return {
    total,
    today,
    newLeads,
    contacted,
    inProgress,
    enrolled,
  };
}

export async function getAnalyticsData(period: string = "7d") {
  const [leads, adminUsers] = await Promise.all([
    getLeads({ limit: 500 }),
    getAdminUsers(),
  ]);
  const totalLeads = leads.length;

  // Filter based on period days
  const days = period === "30d" ? 30 : period === "90d" ? 90 : period === "all" ? 180 : 7;
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - days);

  const periodLeads = leads.filter((l) => {
    const d = new Date(l.created_at_iso || l.created_at || 0);
    return isNaN(d.getTime()) || d >= cutoffDate;
  });

  const enrolledCount = periodLeads.filter((l) => l.status === "enrolled").length;
  const contactedCount = periodLeads.filter((l) => l.status === "contacted").length;
  const inProgressCount = periodLeads.filter((l) => l.status === "in-progress").length;

  // Course distribution
  const courseMap: Record<string, number> = {};
  periodLeads.forEach((l) => {
    const c = l.course || l.programme || "General Admission";
    courseMap[c] = (courseMap[c] || 0) + 1;
  });

  const topPrograms = Object.entries(courseMap)
    .map(([name, count]) => ({
      name,
      count,
      percentage: totalLeads > 0 ? Math.round((count / totalLeads) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  // Daily timeline breakdown for trends chart
  const timeline: { date: string; inquiries: number; visitors: number; conversions: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split("T")[0];
    const displayDate = d.toLocaleDateString("en-IN", { month: "short", day: "numeric" });

    const dayLeads = periodLeads.filter((l) => {
      const ld = (l.created_at_iso || l.created_at || "").toString().split("T")[0];
      return ld === dateStr;
    });

    const dayEnrolled = dayLeads.filter((l) => l.status === "enrolled").length;

    timeline.push({
      date: displayDate,
      inquiries: dayLeads.length,
      visitors: dayLeads.length,
      conversions: dayEnrolled,
    });
  }

  // Geographic Breakdown
  const geoMap: Record<string, number> = {};
  periodLeads.forEach((l) => {
    const state = l.state || l.city || "Delhi NCR";
    geoMap[state] = (geoMap[state] || 0) + 1;
  });
  const geographic = Object.entries(geoMap)
    .map(([state, count]) => ({ state, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  // Real Lead Acquisition Source Breakdown
  const sourceMap: Record<string, number> = {};
  periodLeads.forEach((l) => {
    const src = l.source || l.source_name || "Website Form";
    sourceMap[src] = (sourceMap[src] || 0) + 1;
  });
  const trafficSources = Object.entries(sourceMap)
    .map(([name, count]) => ({
      name,
      count,
      percentage: periodLeads.length > 0 ? Math.round((count / periodLeads.length) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const counselorCount = adminUsers.filter((u) => u.role === "counselor").length;
  const activeCounselors = counselorCount > 0 ? counselorCount : adminUsers.length;
  const conversionRate = periodLeads.length > 0
    ? `${((enrolledCount / periodLeads.length) * 100).toFixed(1)}%`
    : "0.0%";

  return {
    period,
    overview: {
      totalVisitors: periodLeads.length,
      totalInquiries: periodLeads.length,
      conversionRate,
      convertedStudents: enrolledCount,
      activeCounselors,
    },
    funnel: [
      { stage: "Total Inquiries", count: periodLeads.length, color: "bg-blue-500" },
      { stage: "Contacted", count: contactedCount, color: "bg-amber-500" },
      { stage: "In Progress", count: inProgressCount, color: "bg-indigo-500" },
      { stage: "Enrolled", count: enrolledCount, color: "bg-emerald-500" },
    ],
    topPrograms,
    timeline,
    geographic,
    trafficSources,
  };
}
