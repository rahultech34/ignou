import { getCmsPages, getPrograms } from "./admin-data";
import {
  CourseNavItem,
  getDefaultNavigationMenu,
  NavigationMenuData,
} from "./navigation-defaults";
import { NavbarMenuGroup } from "./types";

export async function getDynamicNavigationMenu(): Promise<NavigationMenuData> {
  const menu = getDefaultNavigationMenu();

  try {
    const [cmsPages, programs] = await Promise.all([
      getCmsPages(),
      getPrograms(),
    ]);

    const cmsByRoute = new Map(
      cmsPages.map((p) => [p.route.toLowerCase(), p])
    );

    const filterCourseList = (list: CourseNavItem[]) =>
      list
        .filter((item) => {
          const match = cmsByRoute.get(item.href.toLowerCase());
          if (!match) return true;
          if (match.isDeleted || match.status === "draft") return false;
          if (match.showInNavbar === false) return false;
          return true;
        })
        .map((item) => {
          const match = cmsByRoute.get(item.href.toLowerCase());
          return match && match.isCustomized
            ? { ...item, title: match.navLabel || item.title }
            : item;
        });

    menu.distanceUg = filterCourseList(menu.distanceUg);
    menu.distancePg = filterCourseList(menu.distancePg);

    menu.studentZone = menu.studentZone
      .filter((item) => {
        const match = cmsByRoute.get(item.href.toLowerCase());
        if (!match) return true;
        if (match.isDeleted || match.status === "draft") return false;
        if (match.showInNavbar === false) return false;
        return true;
      })
      .map((item) => {
        const match = cmsByRoute.get(item.href.toLowerCase());
        return match && match.isCustomized
          ? { ...item, label: match.navLabel || item.label }
          : item;
      });

    const existingCourseHrefs = new Set(
      [...menu.distanceUg, ...menu.distancePg].map((i) => i.href.toLowerCase())
    );
    const existingStudentHrefs = new Set(
      menu.studentZone.map((i) => i.href.toLowerCase())
    );

    const addCourseToGroup = (
      group: NavbarMenuGroup | undefined,
      item: CourseNavItem
    ) => {
      const hrefLower = item.href.toLowerCase();
      if (existingCourseHrefs.has(hrefLower)) return;
      existingCourseHrefs.add(hrefLower);
      if (group === "distance-ug") menu.distanceUg.push(item);
      else if (group === "distance-pg") menu.distancePg.push(item);
    };

    for (const page of cmsPages) {
      if (page.isDeleted || page.status !== "published") continue;
      if (page.showInNavbar !== true) continue;
      const hrefLower = page.route.toLowerCase();
      const targetGroup: NavbarMenuGroup =
        page.navbarGroup ||
        (page.group === "student-zone" ? "student-zone" : "distance-ug");

      if (targetGroup === "student-zone") {
        if (!existingStudentHrefs.has(hrefLower)) {
          existingStudentHrefs.add(hrefLower);
          menu.studentZone.push({
            label: page.navLabel || page.title,
            href: page.route,
          });
        }
      } else {
        addCourseToGroup(targetGroup, {
          code: page.defaultCourse || "COURSE",
          title: page.navLabel || page.title,
          href: page.route,
        });
      }
    }

    for (const prog of programs) {
      if (prog.status !== "published" || prog.showInNavbar !== true) continue;
      const href =
        prog.type === "ug"
          ? `/ug-programs/${prog.slug}`
          : `/pg-programs/${prog.slug}`;
      const defaultGroup: NavbarMenuGroup =
        prog.navbarGroup === "distance-ug" || prog.navbarGroup === "distance-pg"
          ? prog.navbarGroup
          : prog.type === "ug"
            ? "distance-ug"
            : "distance-pg";
      addCourseToGroup(defaultGroup, {
        code: prog.code || prog.type.toUpperCase(),
        title: prog.title,
        href,
      });
    }
  } catch (err) {
    console.warn("[navigation] Falling back to default navigation:", err);
  }

  return menu;
}
