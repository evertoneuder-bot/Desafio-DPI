// Public build fingerprint only. No account or environment secrets.
module.exports = function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).json({error:'Method not allowed'}); }
  const sha = process.env.VERCEL_GIT_COMMIT_SHA;
  return res.status(200).json({release: /^[a-f0-9]{40}$/i.test(sha || '') ? sha : null});
};
