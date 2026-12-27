import { deleteUserAccount, exportUserData } from '../services/accountService.js';

export async function handleExportUserData(req, res, next) {
  try {
    const payload = await exportUserData({ userId: req.auth.userId });
    const body = JSON.stringify(payload, null, 2);

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="autofy-data-export.json"');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');

    return res.status(200).send(body);
  } catch (error) {
    return next(error);
  }
}

export async function handleDeleteUserAccount(req, res, next) {
  try {
    const result = await deleteUserAccount({ userId: req.auth.userId });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}
