import { handleAiRequest } from "./_aiHelpers.mts";

export default async (req: Request) => handleAiRequest(req, "project_summary");

export const config = {
  path: "/api/v1/ai/project-summary",
};
