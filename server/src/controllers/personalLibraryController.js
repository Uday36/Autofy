import {
  createPersonalAnswer,
  createPersonalLibraryEntry,
  createPersonalQuestion,
  deletePersonalAnswer,
  deletePersonalLibraryEntry,
  deletePersonalQuestion,
  getPersonalAnswerDetail,
  getPersonalLibrarySnapshot,
  getPersonalQuestionDetail,
  linkAnswerToQuestion,
  listPersonalAnswers,
  listPersonalLibraryEntries,
  listPersonalQuestions,
  retrievePersonalLibraryAnswers,
  seedInitialPersonalLibrary,
  unlinkAnswerFromQuestion,
  updatePersonalAnswer,
  updatePersonalLibraryEntry,
  updatePersonalQuestion,
  updateQuestionAnswerLink,
} from '../services/personalLibraryService.js';

export async function handleCreateQuestion(req, res, next) {
  try {
    const question = await createPersonalQuestion({
      userId: req.auth.userId,
      ...req.body,
    });
    res.status(201).json({ ok: true, question });
  } catch (error) {
    next(error);
  }
}

function getAuthEmail(req) {
  return String(
    req?.auth?.email ||
      req?.auth?.user?.email ||
      req?.auth?.publicUser?.email ||
      ''
  )
    .trim()
    .toLowerCase();
}

export async function handleListQuestions(req, res, next) {
  try {
    const result = await listPersonalQuestions({
      userId: req.auth.userId,
      userEmail: getAuthEmail(req),
      q: String(req.query?.q || '').trim().slice(0, 120),
      category: String(req.query?.category || '').trim().slice(0, 80),
      page: Number(req.query?.page) || 1,
      limit: Number(req.query?.limit) || 50,
      includeInactive: req.query?.includeInactive === 'true',
    });
    res.status(200).json({ ok: true, ...result });
  } catch (error) {
    next(error);
  }
}

export async function handleGetQuestionDetail(req, res, next) {
  try {
    const question = await getPersonalQuestionDetail({
      userId: req.auth.userId,
      questionId: req.params.id,
    });
    res.status(200).json({ ok: true, question });
  } catch (error) {
    next(error);
  }
}

export async function handleUpdateQuestion(req, res, next) {
  try {
    const question = await updatePersonalQuestion({
      userId: req.auth.userId,
      questionId: req.params.id,
      patch: req.body,
    });
    res.status(200).json({ ok: true, question });
  } catch (error) {
    next(error);
  }
}

export async function handleDeleteQuestion(req, res, next) {
  try {
    const result = await deletePersonalQuestion({
      userId: req.auth.userId,
      questionId: req.params.id,
    });
    res.status(200).json({ ok: true, ...result });
  } catch (error) {
    next(error);
  }
}

export async function handleCreateAnswer(req, res, next) {
  try {
    const answer = await createPersonalAnswer({
      userId: req.auth.userId,
      ...req.body,
    });
    res.status(201).json({ ok: true, answer });
  } catch (error) {
    next(error);
  }
}

export async function handleListAnswers(req, res, next) {
  try {
    const result = await listPersonalAnswers({
      userId: req.auth.userId,
      userEmail: getAuthEmail(req),
      q: String(req.query?.q || '').trim().slice(0, 120),
      category: String(req.query?.category || '').trim().slice(0, 80),
      answerType: String(req.query?.answerType || '').trim().slice(0, 40),
      page: Number(req.query?.page) || 1,
      limit: Number(req.query?.limit) || 50,
      includeInactive: req.query?.includeInactive === 'true',
      includeUnapproved: req.query?.includeUnapproved !== 'false',
    });
    res.status(200).json({ ok: true, ...result });
  } catch (error) {
    next(error);
  }
}

export async function handleGetAnswerDetail(req, res, next) {
  try {
    const answer = await getPersonalAnswerDetail({
      userId: req.auth.userId,
      answerId: req.params.id,
    });
    res.status(200).json({ ok: true, answer });
  } catch (error) {
    next(error);
  }
}

export async function handleUpdateAnswer(req, res, next) {
  try {
    const answer = await updatePersonalAnswer({
      userId: req.auth.userId,
      answerId: req.params.id,
      patch: req.body,
    });
    res.status(200).json({ ok: true, answer });
  } catch (error) {
    next(error);
  }
}

export async function handleDeleteAnswer(req, res, next) {
  try {
    const result = await deletePersonalAnswer({
      userId: req.auth.userId,
      answerId: req.params.id,
    });
    res.status(200).json({ ok: true, ...result });
  } catch (error) {
    next(error);
  }
}

export async function handleLinkAnswer(req, res, next) {
  try {
    const link = await linkAnswerToQuestion({
      userId: req.auth.userId,
      ...req.body,
    });
    res.status(201).json({ ok: true, link });
  } catch (error) {
    next(error);
  }
}

export async function handleUpdateLink(req, res, next) {
  try {
    const link = await updateQuestionAnswerLink({
      userId: req.auth.userId,
      linkId: req.params.linkId,
      patch: req.body,
    });
    res.status(200).json({ ok: true, link });
  } catch (error) {
    next(error);
  }
}

export async function handleUnlinkAnswer(req, res, next) {
  try {
    const result = await unlinkAnswerFromQuestion({
      userId: req.auth.userId,
      questionId: req.params.questionId,
      answerId: req.params.answerId,
    });
    res.status(200).json({ ok: true, ...result });
  } catch (error) {
    next(error);
  }
}

export async function handleRetrieveAnswers(req, res, next) {
  try {
    const result = await retrievePersonalLibraryAnswers({
      userId: req.auth.userId,
      ...req.body,
    });
    res.status(200).json({ ok: true, ...result });
  } catch (error) {
    next(error);
  }
}

export async function handleGetSnapshot(req, res, next) {
  try {
    const snapshot = await getPersonalLibrarySnapshot({
      userId: req.auth.userId,
      userEmail: getAuthEmail(req),
    });
    res.status(200).json({ ok: true, ...snapshot });
  } catch (error) {
    next(error);
  }
}

export async function handleSeedInitialLibrary(req, res, next) {
  try {
    const result = await seedInitialPersonalLibrary({
      userId: req.auth.userId,
      userEmail: getAuthEmail(req),
    });
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

// ---------- SIMPLE TWO-FIELD ENTRIES (Question + Answer) ----------

export async function handleListEntries(req, res, next) {
  try {
    const result = await listPersonalLibraryEntries({
      userId: req.auth.userId,
      userEmail: getAuthEmail(req),
      q: String(req.query?.q || '').trim().slice(0, 120),
      page: Number(req.query?.page) || 1,
      limit: Number(req.query?.limit) || 500,
    });
    res.status(200).json({ ok: true, ...result });
  } catch (error) {
    next(error);
  }
}

export async function handleCreateEntry(req, res, next) {
  try {
    const entry = await createPersonalLibraryEntry({
      userId: req.auth.userId,
      question: req.body.question,
      answer: req.body.answer,
    });
    res.status(201).json({ ok: true, entry });
  } catch (error) {
    next(error);
  }
}

export async function handleUpdateEntry(req, res, next) {
  try {
    const entry = await updatePersonalLibraryEntry({
      userId: req.auth.userId,
      questionId: req.params.id,
      question: req.body.question,
      answer: req.body.answer,
    });
    res.status(200).json({ ok: true, entry });
  } catch (error) {
    next(error);
  }
}

export async function handleDeleteEntry(req, res, next) {
  try {
    const result = await deletePersonalLibraryEntry({
      userId: req.auth.userId,
      questionId: req.params.id,
    });
    res.status(200).json({ ok: true, ...result });
  } catch (error) {
    next(error);
  }
}
