// pages/api/documents.js
// GET: list documents | DELETE: delete a document

import { getDocuments, deleteDocument } from '../../lib/localDB';

export default async function handler(req, res) {
  const userId = 'demo-user';

  if (req.method === 'GET') {
    const docs = getDocuments(userId);
    return res.status(200).json({ documents: docs });
  }

  if (req.method === 'DELETE') {
    const { documentId } = req.body || {};
    if (!documentId) return res.status(400).json({ error: 'documentId required' });
    deleteDocument(documentId, userId);
    return res.status(200).json({ success: true });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
