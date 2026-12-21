// Blank rows are editable examples in profile.json, never public placeholders.
export function validateProfile(input) {
  const p = { ...input };
  const error = (path, message) => { throw new Error('profile.json → ' + path + ' — ' + message); };
  function required(s, path) {
    if (typeof s !== 'string' || !s.trim()) error(path, 'isi dengan teks');
    return s.trim();
  }
  function url(s, path) {
    if (!URL.canParse(s) || !/^https?:\/\//i.test(s)) error(path, 'gunakan URL lengkap dengan https://');
  }
  for (const key of ['name', 'handle', 'headline']) p[key] = required(p[key], key);
  if (!/^[a-z\d-]+$/i.test(p.handle)) error('handle', 'gunakan username GitHub tanpa @');
  for (const key of ['website', 'blog']) if (p[key]) url(p[key], key);
  if (p.cv && !/^assets\/[\w-]+\.pdf$/i.test(p.cv)) url(p.cv, 'cv');
  if (p.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email)) error('email', 'alamat email tidak valid');
  if (p.wakatime && !/^[\w.-]+$/.test(p.wakatime)) error('wakatime', 'gunakan username tanpa @');
  const fields = {
    experience: ['role', 'company'], education: ['school'], certifications: ['name'],
    projects: ['name'], blog_posts: ['title', 'url'], socials: ['label', 'url']
  };
  for (const [key, keys] of Object.entries(fields)) {
    const rows = p[key] ?? [];
    if (!Array.isArray(rows)) error(key, 'gunakan daftar [...]');
    p[key] = rows.filter((item, i) => {
      const path = key + '[' + i + ']';
      if (!item || typeof item !== 'object') error(path, 'gunakan objek {...}');
      if (!Object.values(item).some(v => String(v ?? '').trim())) return false;
      for (const field of keys) required(item[field], path + '.' + field);
      if (item.url) url(item.url, path + '.url');
      if (key === 'experience' || key === 'education') {
        if (item.highlights && !Array.isArray(item.highlights)) error(path + '.highlights', 'gunakan daftar [...]');
      }
      if (key === 'experience') {
        for (const k of ['start', 'end']) if (item[k] && !/^\d{4}(-(0[1-9]|1[0-2]))?$/.test(item[k])) error(path + '.' + k, 'gunakan YYYY atau YYYY-MM');
      }
      if (key === 'blog_posts' && item.date && !/^\d{4}-\d{2}-\d{2}$/.test(item.date)) error(path + '.date', 'gunakan YYYY-MM-DD');
      if (key === 'projects') {
        if (item.repo && !/^[\w.-]+\/[\w.-]+$/.test(item.repo)) error(path + '.repo', 'gunakan pemilik/repo');
        if (!item.url && !item.repo) error(path, 'isi repo atau url');
        if (item.stack && !Array.isArray(item.stack)) error(path + '.stack', 'gunakan daftar [...]');
      }
      return true;
    });
  }
  for (const [group, tools] of Object.entries(p.stack || {})) {
    if (!Array.isArray(tools)) error('stack.' + group, 'gunakan daftar [...]');
    tools.forEach((s, i) => required(s, 'stack.' + group + '[' + i + ']'));
  }
  const limit = p.recent_repos?.limit ?? 6;
  if (!Number.isInteger(limit) || limit < 0 || limit > 12) error('recent_repos.limit', 'pilih angka 0–12');
  if (!Array.isArray(p.recent_repos?.exclude ?? [])) error('recent_repos.exclude', 'gunakan daftar nama repo');
  return p;
}
