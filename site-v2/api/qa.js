/* GET /api/qa — 在线问答列表（页面动态渲染，管理页 CRUD） */
import { readCol } from './_blob.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    res.status(200).json(await readCol('qa'));
  } catch {
    res.status(200).json([]);
  }
}
