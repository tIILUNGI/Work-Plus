import { handleAiRequest } from "./_aiHelpers.mts";

export default async (req: Request) => handleAiRequest(req, "assistant");

export const config = {
  path: "/api/v1/ai/assistant",
};
