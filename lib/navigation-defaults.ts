export interface CourseNavItem {
  code: string;
  title: string;
  href: string;
}

export interface NavigationMenuData {
  distanceUg: CourseNavItem[];
  distancePg: CourseNavItem[];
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

export function getDefaultNavigationMenu(): NavigationMenuData {
  return {
    distanceUg: [...DEFAULT_DISTANCE_UG_COURSES],
    distancePg: [...DEFAULT_DISTANCE_PG_COURSES],
  };
}
