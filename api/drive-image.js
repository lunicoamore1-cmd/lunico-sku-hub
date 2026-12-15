export default async function handler(req, res) {
  const id = (req.query?.id || '').trim();
  if (!id || !/^[a-zA-Z0-9_-]+$/.test(id)) {
    return res.status(400).json({ error: 'Invalid file id' });
  }

  const candidates = [
    `https://lh3.googleusercontent.com/d/${id}=w1200`,
    `https://drive.google.com/thumbnail?id=${id}&sz=w1200`,
    `https://drive.google.com/uc?export=download&id=${id}`
  ];

  for (const url of candidates) {
    try {
      const upstream = await fetch(url, {
        redirect: 'follow',
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; LunicoImageProxy/1.0)'
        }
      });
      const contentType = upstream.headers.get('content-type') || '';
      if (upstream.ok && contentType.startsWith('image/')) {
        const buf = Buffer.from(await upstream.arrayBuffer());
        res.setHeader('Content-Type', contentType);
        res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');
        res.setHeader('Access-Control-Allow-Origin', '*');
        return res.status(200).send(buf);
      }
    } catch {
      // try next candidate
    }
  }

  return res.status(404).json({ error: 'Image not accessible from Google Drive. Check sharing permission.' });
}
