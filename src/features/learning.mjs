import { curriculum } from "../content/curriculum.mjs";
import { extensions } from "../content/expansion.mjs";

export const assessmentCatalog = new Map(curriculum.map((course, index) => {
  const { questions, ...details } = extensions[course.slug].assessment;
  const assessment = {
    ...details,
    id: course.slug,
    courseSlug: course.slug,
    subject: course.subject,
    questionCount: questions.length,
  };
  return [assessment.id, {
    assessment,
    questions: questions.map((question, i) => ({ ...question, id: (index + 1) * 1000 + i + 1 })),
  }];
}));

export function learningLibrary() {
  const materials = [];
  const topics = [];
  curriculum.forEach((course, index) => {
    const subject = { courseSlug: course.slug, subject: course.subject };
    const extension = extensions[course.slug];
    extension.materials.forEach((material, i) => {
      materials.push({ ...material, ...subject, id: `${course.slug}-${i + 1}` });
    });
    [...course.lessons, ...extension.lessons].forEach((lesson, i) => {
      const lessonId = (index + 1) * 100 + i + 1;
      topics.push({ ...subject, id: String(lessonId), lessonId, title: lesson.title,
        summary: lesson.content.split("\n\n")[0] });
    });
  });
  return { materials, topics };
}
