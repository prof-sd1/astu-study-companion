import {
  listLectureDocuments,
  getStudentStudyHistory,
} from "@/lib/database";

import {
  retrieveLectureContext,
} from "@/lib/rag";

import {
  createAcademicTools,
} from "./academic";

export function createAgentTools(user) {
  return createAcademicTools({
    user,
    listDocuments: listLectureDocuments,
    retrieveContext: retrieveLectureContext,
    getHistory: getStudentStudyHistory,
  });
}
