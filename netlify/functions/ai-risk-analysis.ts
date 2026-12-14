import { handleAiRequest } from "./_aiHelpers.mts";

export default async (req: Request) => handleAiRequest(req, "risk_analysis");

export const config = {
  path: "/api/v1/ai/risk-analysis",
};
