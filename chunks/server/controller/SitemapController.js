function getSitemap(req, res) {
    const baseUrl = 'https://thelinesdiscordserver.onrender.com';
    const currentDate = new Date().toISOString();

    const urls = [
        {
            loc: `${baseUrl}/`,
            lastmod: currentDate,
            changefreq: 'daily',
            priority: '1.0'
        }
    ];

    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(url => `  <url>
    <loc>${url.loc}</loc>
    <lastmod>${url.lastmod}</lastmod>
    <changefreq>${url.changefreq}</changefreq>
    <priority>${url.priority}</priority>
  </url>`).join('\n')}
</urlset>`;

    res.set('Content-Type', 'application/xml');
    res.send(sitemap);
}

module.exports = { getSitemap };
