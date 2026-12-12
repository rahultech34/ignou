export interface CourseNavItem {
  code: string;
  title: string;
  href: string;
}

export interface StudentZoneNavItem {
  label: string;
  href: string;
}

export interface NavigationMenuData {
  distanceUg: CourseNavItem[];
  distancePg: CourseNavItem[];
  studentZone: StudentZoneNavItem[];
}

export const DEFAULT_DISTANCE_UG_COURSES: CourseNavItem[] = [
  { code: "BA", title: "Distance BA (Arts)", href: "/distance-ba-from-ignou" },
  { code: "BBA", title: "Distance BBA", href: "/distance-bba-from-ignou" },
  { code: "BCA", title: "Distance BCA", href: "/distance-bca-from-ignou" },
  { code: "B.Com", title: "Distance B.Com", href: "/distance-bcom-from-ignou" },
  { code: "B.Sc", title: "Distance B.Sc", href: "/distance-bsc-from-ignou" },
  { code: "B.Ed", title: "Distance B.Ed", href: "/distance-bed-from-ignou" },
  { code: "BLIS", title: "Distance BLIS", href: "/distance-blis-from-ignou" },
  { code: "BSW", title: "Social Work", href: "/distance-bsw-from-ignou" },
];

export const DEFAULT_DISTANCE_PG_COURSES: CourseNavItem[] = [
  { code: "MBA", title: "Distance MBA", href: "/distance-mba-from-ignou" },
  { code: "M.Sc", title: "Distance M.Sc", href: "/distance-msc-from-ignou" },
  { code: "MA", title: "Distance MA", href: "/distance-ma-from-ignou" },
  { code: "MCA", title: "Distance MCA", href: "/distance-mca-from-ignou" },
  { code: "M.Com", title: "Distance M.Com", href: "/distance-mcom-from-ignou" },
  { code: "MJMC", title: "Distance MJMC", href: "/distance-mjmc-from-ignou" },
  { code: "MLIS", title: "Distance MLIS", href: "/distance-mlis-from-ignou" },
];

export const DEFAULT_STUDENT_ZONE_ITEMS: StudentZoneNavItem[] = [
  { label: "IGNOU Admission", href: "/ignou-admission" },
  { label: "IGNOU BEd Admission", href: "/ignou-bed-admission" },
  { label: "IGNOU Admission Status", href: "/ignou-admission-status" },
  { label: "IGNOU Re-Registration", href: "/ignou-re-registration" },
  { label: "IGNOU Hall Ticket", href: "/ignou-hall-ticket" },
  { label: "IGNOU Grade Card", href: "/ignou-gradecard" },
  { label: "IGNOU Exam Date Sheet", href: "/ignou-exam-date-sheet" },
  { label: "IGNOU Exam Result", href: "/ignou-exam-result" },
  { label: "IGNOU Courses Fees", href: "/ignou-courses-fees-list" },
  { label: "IGNOU Assignment PDF", href: "/ignou-assignment" },
  { label: "IGNOU DEB ID", href: "/ignou-deb-id" },
  { label: "IGNOU Study Material", href: "/ignou-study-material" },
  { label: "IGNOU Helpline Number", href: "/ignou-helpline-number" },
  { label: "IGNOU Previous Year Question Papers", href: "/ignou-previous-year-question-paper" },
  { label: "IGNOU Regional Centers", href: "/ignou-regional-center" },
  { label: "IGNOU Degree Download", href: "/ignou-digital-degree-download-process" },
];

export function getDefaultNavigationMenu(): NavigationMenuData {
  return {
    distanceUg: [...DEFAULT_DISTANCE_UG_COURSES],
    distancePg: [...DEFAULT_DISTANCE_PG_COURSES],
    studentZone: [...DEFAULT_STUDENT_ZONE_ITEMS],
  };
}
