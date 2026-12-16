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

export function createAgentTools(user, authorize) {
  return createAcademicTools({
    user,
    authorize,
    listDocuments: listLectureDocuments,
    retrieveContext: retrieveLectureContext,
    getHistory: getStudentStudyHistory,
  });
}
