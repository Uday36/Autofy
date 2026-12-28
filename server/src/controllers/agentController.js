import { runGeminiAgentDecision } from '../services/aiProviderService.js';

export async function handleAgentReason(req, res, next) {
  try {
    const result = await runGeminiAgentDecision({
      observation: req.body.observation,
      jobContext: req.body.jobContext,
      history: req.body.history,
    });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}
