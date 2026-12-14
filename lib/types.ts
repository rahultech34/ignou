export type CustomSectionLayout =
  | "rich"
  | "image-top"
  | "image-left"
  | "image-right"
  | "table";

export interface CustomPageSection {
  id: string;
  heading: string;
  layout: CustomSectionLayout;
  contentHtml?: string;
  imageUrl?: string;
  imageAlt?: string;
  tableRows?: string[][];
  hasTableHeader?: boolean;
  visible?: boolean;
  order?: number;
}

export type NavbarMenuGroup =
  | "distance-ug"
  | "distance-pg"
  | "student-zone";

export interface Program {
  id: string;
  type: "ug" | "pg";
  title: string;
  code: string;
  slug: string;
  level: string;
  duration: string;
  fee: string;
  eligibility: string;
  mode: "Distance" | "Online" | "Distance & Online";
  badge?: string;
  heroImage?: string;
  heroImageAlt?: string;
  shortDescription: string;
  overview?: string;
  admissionHighlights?: string[];
  highlights?: string[];
  curriculum?: { semester: string; subjects: string[] }[];
  customSections?: CustomPageSection[];
  faqs?: { question: string; answer: string }[];
  metaTitle?: string;
  metaDescription?: string;
  canonicalUrl?: string;
  showInNavbar?: boolean;
  navbarGroup?: NavbarMenuGroup;
  status: "published" | "draft";
  displayOrder?: number;
  createdAt: string;
  updatedAt: string;
}

export interface BlogSection {
  id: string | number;
  content: string;
  spacing: number;
  innerSpacing: number;
}

export interface BlogContentImage {
  id?: string;
  url: string;
  alt?: string;
}

export interface BlogYouTubeVideo {
  id?: string;
  url: string;
  title?: string;
}

export interface BlogUploadedVideo {
  id?: string;
  url: string;
  alt: string;
  name?: string;
  mimeType?: string;
}

export interface BlogFAQ {
  question: string;
  answer: string;
}

export interface BlogUrlRedirect {
  from: string;
  to: string;
}

export interface Blog {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  sections?: BlogSection[];
  category: string;
  author: string;
  readTime: string;
  coverImage?: string;
  coverImageAlt?: string;
  headerBgImage?: string;
  headerBgAlt?: string;
  headerFgImage?: string;
  headerFgAlt?: string;
  contentImages?: BlogContentImage[];
  youtubeVideos?: BlogYouTubeVideo[];
  uploadedVideos?: BlogUploadedVideo[];
  faqs?: BlogFAQ[];
  customFormHtml?: string;
  googleFormUrl?: string;
  tags?: string[];
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
  isCanonical?: boolean;
  canonicalUrl?: string;
  redirectType?: "none" | "301" | "302";
  redirectUrl?: string;
  urlRedirects?: BlogUrlRedirect[];
  schemaMarkup?: string;
  status: "published" | "draft";
  displayOrder?: number;
  createdAt: string;
  updatedAt: string;
}

export type NewsArticle = Blog;

export interface StudentResource {
  id: string;
  title: string;
  slug: string;
  category: "Exams" | "Assignments" | "Results" | "Admissions" | "Study Material" | "Datesheet";
  badge?: string;
  description: string;
  linkText: string;
  linkUrl: string;
  instructions?: string[];
  heroImage?: string;
  heroImageAlt?: string;
  customSections?: CustomPageSection[];
  iconName?: string;
  status: "published" | "draft";
  displayOrder?: number;
  createdAt: string;
  updatedAt: string;
}

export interface NewsItem {
  id: string;
  title: string;
  link?: string;
  isNew?: boolean;
  date?: string;
}

export interface HomeGuideFAQ {
  question: string;
  answer: string;
}

export interface HomeGuideData {
  metaTitle: string;
  metaDescription: string;
  guideTitle: string;
  guideIntro: string;
  whatIsIgnou: string;
  coursesOffered: {
    intro: string;
    items: string[];
    note: string;
  };
  whyChoose: {
    intro: string;
    items: string[];
  };
  eligibility: {
    intro: string;
    items: string[];
    note: string;
  };
  howToApply: {
    steps: string[];
    linkText: string;
    linkUrl: string;
  };
  documentsRequired: string[];
  studyMaterial: string;
  results: string;
  regionalCentres: string;
  commonMistakes: string;
  tips: string[];
  faqs: HomeGuideFAQ[];
  conclusion: string;
}

export interface HomePageData {
  metaTitle?: string;
  metaDescription?: string;
  canonicalUrl?: string;
  announcementTicker: string;
  heroHeadline: string;
  heroSubtitle: string;
  learnersCount: string;
  programsCount: string;
  naacRating: string;
  centersCount: string;
  admissionFormHeading: string;
  admissionFormSubheading: string;
  aboutTitle?: string;
  aboutParagraphs?: string[];
  latestNews?: NewsItem[];
  guide?: HomeGuideData;
  heroImage?: string;
  heroImageAlt?: string;
  certificateImage?: string;
  certificateImageAlt?: string;
  customSections?: CustomPageSection[];
  customSectionsPlacement?: "after-about" | "after-courses" | "after-guide";
  showUtilitiesStrip?: boolean;
  showAboutSection?: boolean;
  showCertificateSection?: boolean;
  showPopularCourses?: boolean;
  showApplicationProcess?: boolean;
  showHomeGuide?: boolean;
  updatedAt: string;
}

export interface SiteSettings {
  portalName: string;
  supportPhone: string;
  supportEmail: string;
  campusAddress: string;
  admissionSession: string;
  socialLinks?: {
    facebook?: string;
    twitter?: string;
    youtube?: string;
    linkedin?: string;
  };
  updatedAt: string;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: "admin" | "superadmin" | "counselor" | "editor";
}

export interface StoredAdminUser {
  id: string;
  email: string;
  password: string;
  name: string;
  role: "admin" | "superadmin" | "counselor" | "editor";
  updatedAt?: string;
  createdAt?: string;
}

export interface DashboardStats {
  totalUg: number;
  totalPg: number;
  totalBlogs: number;
  totalNews?: number;
  totalStudentResources: number;
  totalMedia: number;
  totalLeads?: number;
  todayLeads?: number;
  contactedLeads?: number;
  convertedLeads?: number;
  recentLeads?: Lead[];
  recentActivity: {
    id: string;
    type: "ug" | "pg" | "blog" | "news" | "student";
    title: string;
    href: string;
    status: "published" | "draft";
    updatedAt: string;
  }[];
}

export interface MediaItem {
  id: string;
  name: string;
  url: string;
  size: number;
  mimeType: string;
  uploadedAt: string;
}

export type CmsPageGroup = "course-guide" | "student-zone" | "custom";

export type CmsContentBlock =
  | { type: "subheading"; text: string }
  | { type: "paragraph"; rich: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "table"; rows: string[][]; hasHeader?: boolean }
  | { type: "image"; src: string; alt?: string; caption?: string }
  | { type: "html"; html: string };

export interface CmsPageSection {
  heading: string;
  blocks: CmsContentBlock[];
}

export interface CmsFaqItem {
  question: string;
  answer: string;
}

export interface CmsPage {
  id: string;
  key: string;
  route: string;
  group: CmsPageGroup;
  navLabel: string;
  defaultCourse: string;
  metaTitle: string;
  metaDescription: string;
  canonicalUrl?: string;
  title: string;
  heroIntro: string[];
  heroImage?: string;
  heroImageAlt?: string;
  sections: CmsPageSection[];
  customSections?: CustomPageSection[];
  faqs: CmsFaqItem[];
  status: "published" | "draft";
  isCustomPage?: boolean;
  isCustomized?: boolean;
  isDeleted?: boolean;
  showInNavbar?: boolean;
  navbarGroup?: NavbarMenuGroup;
  displayOrder?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Lead {
  id: string;
  name: string;
  mobile: string;
  email: string;
  city?: string;
  state?: string;
  course?: string;
  programme?: string;
  prog_id?: string;
  university_name?: string;
  university_code?: string;
  source?: string;
  source_name?: string;
  source_id?: string;
  supplier_id?: string;
  page_url?: string;
  data_from?: string;
  selected_challenges?: string;
  crm_status?: "synced" | "pending" | "failed";
  crm_lead_id?: string;
  crm_response?: string;
  synced_at?: string;
  status?: "new" | "contacted" | "in-progress" | "enrolled" | "closed";
  notes?: string;
  created_at?: string | number | Date;
  created_at_iso?: string;
}


