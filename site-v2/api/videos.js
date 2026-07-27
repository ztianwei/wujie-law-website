/* GET /api/videos — 法律视界全量视频列表（页面动态渲染，管理页 CRUD） */
import { readCol } from './_blob.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    res.status(200).json(await readCol('videos'));
  } catch {
    res.status(200).json([]);
  }
}
