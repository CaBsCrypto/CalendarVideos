import type { VercelRequest, VercelResponse } from "@vercel/node";
import { handleCronPublishDue } from "./_lib/routes/cron.js";

export const config = {
  maxDuration: 60,
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  await handleCronPublishDue(req, res);
}