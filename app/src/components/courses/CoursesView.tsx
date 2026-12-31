/**
 * /floral-design-courses — who teaches floral design. Free lessons first,
 * then the courses made for growers. Static content from lib/courses-data.
 */
import { coursesIn } from "../../lib/course-picks";
import { COURSE_GROUPS } from "../../lib/courses";
import { COURSES, COURSES_CHECKED } from "../../lib/courses-data";
import { formatFriendlyDate, plural } from "../../lib/format";
import { JsonLd } from "../../seo/JsonLd";
import { breadcrumbJsonLd } from "../../seo/jsonld";
import { Breadcrumbs } from "../Breadcrumbs";
import { CourseList } from "./CourseList";

const CRUMBS = [
  { name: "Home", href: "/" },
  { name: "Floral design courses", href: "/floral-design-courses" },
];

export function CoursesView() {
  return (
    <article className="basics">
      <JsonLd data={breadcrumbJsonLd(CRUMBS)} />
      <Breadcrumbs items={CRUMBS} />
      <h1 className="page-title">Learn to design with what you grow</h1>
      <p className="basics-lede">
        Every flower has a job in a bouquet. These are the people who teach how the jobs fit together, online and in person.
      </p>
      <p>
        {plural(COURSES.length, "course")} and lessons, last checked {formatFriendlyDate(COURSES_CHECKED)}. Dates and
        openings change, so check the teacher's page before you plan around one. New to all of this? Start with our own{" "}
        <a href="/floral-design-basics">floral design basics</a>.
      </p>
      <nav aria-label="On this page" className="basics-contents">
        <ul>
          {COURSE_GROUPS.map((g) => (
            <li key={g.id}>
              <a href={`#${g.id}`}>
                {g.title} ({coursesIn(g.group).length})
              </a>
            </li>
          ))}
        </ul>
      </nav>
      {COURSE_GROUPS.map((g) => (
        <section key={g.id} aria-labelledby={g.id}>
          <h2 id={g.id}>{g.title}</h2>
          <CourseList courses={coursesIn(g.group)} />
        </section>
      ))}
    </article>
  );
}
