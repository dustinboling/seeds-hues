/**
 * The floral design course directory: the row type and the few selections
 * the homepage, the role pages and /floral-design-courses share.
 */
import type { ApiRoleSlug } from "../data/types";
import { COURSES, FRONT_COURSE_IDS } from "./courses-data";

export type CourseGroup = "free" | "farmer" | "design" | "selling" | "school";

export interface Course {
  id: string;
  course: string;
  teacher: string;
  url: string;
  group: CourseGroup;
  /** One line on what it teaches, from the course's own page. */
  covers: string;
  /** Absent when the page doesn't say. */
  format?: string;
  place?: string;
  cost?: string;
  level?: string;
  /** Absent for a course that can start any time. */
  status?: string;
  when?: string;
  /** The bouquet roles the course's own page names; absent for whole-bouquet courses. */
  roles?: readonly ApiRoleSlug[];
  forFarmers?: boolean;
  /** Taught by a seed seller listed in this directory. */
  seller?: boolean;
}

export const COURSE_GROUPS: readonly { group: CourseGroup; id: string; title: string }[] = [
  { group: "free", id: "free", title: "Learn for free" },
  { group: "farmer", id: "flower-farmers", title: "For flower farmers" },
  { group: "selling", id: "sell", title: "Sell what you grow" },
  { group: "design", id: "online", title: "Go deeper online" },
  { group: "school", id: "schools", title: "Schools and certificates" },
];

export function coursesIn(group: CourseGroup): Course[] {
  return COURSES.filter((c) => c.group === group);
}

export function frontCourses(): Course[] {
  return FRONT_COURSE_IDS.map((id) => COURSES.find((c) => c.id === id)).filter((c): c is Course => c !== undefined);
}

/** Courses whose own page teaches the role: free first, then the most focused. */
export function coursesForRole(role: ApiRoleSlug): Course[] {
  return COURSES.filter((c) => c.roles?.includes(role)).sort(
    (a, b) => Number(b.cost === "free") - Number(a.cost === "free") || (a.roles?.length ?? 0) - (b.roles?.length ?? 0),
  );
}

/** "Free · online · beginner" — only what the course's page states. */
export function courseFacts(c: Course): string {
  const where = c.format ? (c.place ? `${c.format}, ${c.place}` : c.format) : c.place;
  const facts = [c.cost, where, c.level].filter((f): f is string => Boolean(f)).join(" · ");
  return facts.charAt(0).toUpperCase() + facts.slice(1);
}

/** When it runs: null for a course that can start any time. */
export function courseTiming(c: Course): string | null {
  if (!c.status) return c.when ?? null;
  if (!c.when) return c.status === "set dates" ? "Runs on set dates" : c.status.charAt(0).toUpperCase() + c.status.slice(1);
  if (c.status === "set date" || c.status === "set dates") return c.when;
  if (c.status.startsWith("closed")) return `Closed now, with a waiting list. ${c.when}`;
  return c.when;
}
