import type { StudentZonePageData } from "./student-zone-pages";

export const EXTRA_COURSE_GUIDE_PAGES: Record<string, StudentZonePageData> = {
  "/distance-bsw-from-ignou": {
    key: "08-distance-bsw-from-ignou",
    route: "/distance-bsw-from-ignou",
    navLabel: "Distance BSW (Social Work)",
    defaultCourse: "BSW",
    metaTitle: "Distance BSW from IGNOU: Eligibility, Syllabus, Fees & Admission",
    metaDescription:
      "Planning a Distance BSW (Bachelor of Social Work) from IGNOU? Check eligibility, fees, field work, syllabus, and online admission steps.",
    title:
      "Distance BSW from IGNOU: Eligibility, Subjects, Field Work and Admission",
    heroIntro: [
      "If you want to build a meaningful career in social welfare, NGOs, community development, or public policy without attending daily college classes, the Distance BSW (Bachelor of Social Work) from IGNOU is a strong undergraduate choice.",
    ],
    sections: [
      {
        heading: "What Is Distance BSW from IGNOU?",
        blocks: [
          {
            type: "paragraph",
            rich: "The <b>Bachelor of Social Work (BSW)</b> from IGNOU is a three-year UGC-DEB recognised undergraduate programme offered in Open and Distance Learning (ODL) mode. It blends social work theory with practical field work and community engagement.",
          },
        ],
      },
      {
        heading: "Programme Highlights",
        blocks: [
          {
            type: "table",
            hasHeader: true,
            rows: [
              ["Particular", "Details"],
              ["Programme Name", "Bachelor of Social Work (BSW)"],
              ["Mode", "Open & Distance Learning (ODL)"],
              ["Duration", "3 Years (Maximum 6 Years)"],
              ["Eligibility", "10+2 or equivalent from a recognised board"],
              ["Medium", "English and Hindi"],
            ],
          },
        ],
      },
      {
        heading: "Eligibility Criteria",
        blocks: [
          {
            type: "ul",
            items: [
              "Passed 10+2 or equivalent examination from a recognised board.",
              "No upper age limit for admission.",
              "Open to fresh school leavers, NGO volunteers, and working professionals.",
            ],
          },
        ],
      },
      {
        heading: "How to Apply for IGNOU Distance BSW",
        blocks: [
          {
            type: "ol",
            items: [
              "Visit the official IGNOU admission portal and register with a valid email and mobile number.",
              "Select Bachelor of Social Work (BSW) and choose your preferred Regional Centre.",
              "Enter personal and 10+2 educational details accurately.",
              "Upload scanned photograph, signature, ID proof, and marksheets.",
              "Pay the programme fee online and download the confirmation slip.",
            ],
          },
        ],
      },
    ],
    faqs: [
      {
        question: "Is IGNOU Distance BSW valid for government jobs and MSW?",
        answer:
          "Yes, IGNOU BSW is UGC-DEB recognised and valid for Master of Social Work (MSW), NGO roles, and government examinations.",
      },
      {
        question: "Does IGNOU BSW include practical field work?",
        answer:
          "Yes, supervised social work practicum and field work components are an essential part of the BSW curriculum.",
      },
    ],
  },
};
