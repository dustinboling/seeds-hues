/**
 * Course cards: the course (a link out to the teacher's own page), who
 * teaches it, what it covers, and the facts its page states. The course
 * name is the card's one link, so its name and its target stay clear.
 */
import { courseFacts, courseTiming, type Course } from "../../lib/courses";

export function CourseList({ courses, level = 3 }: { courses: readonly Course[]; level?: 3 | 4 }) {
  const Heading = level === 3 ? "h3" : "h4";
  return (
    <ul className="course-list">
      {courses.map((c) => {
        const timing = courseTiming(c);
        return (
          <li key={c.id} className="card course-card">
            <p className={c.cost === "free" ? "course-facts course-facts-free" : "course-facts"}>{courseFacts(c)}</p>
            <Heading className="course-name">
              <a href={c.url} target="_blank" rel="noopener noreferrer">
                {c.course}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </Heading>
            <p className="course-teacher">{c.teacher}</p>
            <p>{c.covers}</p>
            {timing ? <p className="course-when">{timing}</p> : null}
            {c.seller ? <p className="course-when">Also a seed seller in this directory.</p> : null}
          </li>
        );
      })}
    </ul>
  );
}
