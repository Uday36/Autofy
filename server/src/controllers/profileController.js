import {
  getProfile,
  getResumeProfileComparison,
  syncProfileFromResume,
  updateProfile,
} from '../services/profileService.js';

export async function handleGetProfile(req, res, next) {
  try {
    const result = await getProfile({ userId: req.auth.userId });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function handleUpdateProfile(req, res, next) {
  try {
    const result = await updateProfile({
      userId: req.auth.userId,
      patch: req.body,
    });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function handleGetResumeComparison(req, res, next) {
  try {
    const result = await getResumeProfileComparison({ userId: req.auth.userId });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function handleResumeSync(req, res, next) {
  try {
    const result = await syncProfileFromResume({
      userId: req.auth.userId,
      decisions: req.body.decisions,
    });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}
