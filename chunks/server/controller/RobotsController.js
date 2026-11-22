function getRobots(req, res) {
    const robots = `User-agent: *
Allow: /

Sitemap: https://thelinesdiscordserver.onrender.com/sitemap.xml`;

    res.set('Content-Type', 'text/plain');
    res.send(robots);
}

module.exports = { getRobots };
