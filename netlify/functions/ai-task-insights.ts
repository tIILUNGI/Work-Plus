import { handleAiRequest } from "./_aiHelpers.mts";

export default async (req: Request) => handleAiRequest(req, "task_insights");

export const config = {
  path: "/api/v1/ai/task-insights",
};
