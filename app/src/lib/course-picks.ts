/** Selections over the full course list (the course page, and the role pages' server read). */
import type { ApiRoleSlug } from "../data/types";
import type { Course, CourseGroup } from "./courses";
import { COURSES } from "./courses-data";

export function coursesIn(group: CourseGroup): Course[] {
  return COURSES.filter((c) => c.group === group);
}

/** Courses whose own page teaches the role: free first, then the most focused. */
export function coursesForRole(role: ApiRoleSlug): Course[] {
  return COURSES.filter((c) => c.roles?.includes(role)).sort(
    (a, b) => Number(b.cost === "free") - Number(a.cost === "free") || (a.roles?.length ?? 0) - (b.roles?.length ?? 0),
  );
}
