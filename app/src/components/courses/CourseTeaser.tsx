/** The homepage's way in to the course list, right under the bouquet roles. */
import { frontCourses } from "../../lib/courses";
import { CourseList } from "./CourseList";

const TEASER_COUNT = 3;

export function CourseTeaser() {
  return (
    <section aria-labelledby="home-courses-title" className="home-section home-courses">
      <h2 id="home-courses-title">Learn to design with what you grow</h2>
      <p className="home-roles-intro">
        Every flower has a job in a bouquet. These are the people who teach how the jobs fit together, online and in person.
      </p>
      <CourseList courses={frontCourses().slice(0, TEASER_COUNT)} />
      <p className="course-more">
        <a href="/floral-design-courses">See every course and teacher →</a>
      </p>
    </section>
  );
}
