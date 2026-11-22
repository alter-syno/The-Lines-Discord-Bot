const fs = require('fs');
const path = require('path');
const { generateMetaTags, generateGoogleVerification } = require('./utils/seo');

const defaultTitle = 'The Lines — Bot & Community Status';
const faviconPaths = {
    icon: '/favicon.ico',
    shortcut: '/public/favicon.ico'
};

function Layout({ title = defaultTitle, children = '', css = '', scripts = '', seoOptions = {}, googleVerificationCode = '' }) {
    const metaTags = generateMetaTags({
        title: title,
        ...seoOptions
    });
    
    const googleVerification = generateGoogleVerification(googleVerificationCode);
    
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title}</title>
    ${metaTags}
    ${googleVerification}
    <link rel="icon" type="image/x-icon" href="${faviconPaths.icon}">
    <link rel="shortcut icon" href="${faviconPaths.shortcut}">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="preload" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" as="style">
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
    <script src="https://cdn.tailwindcss.com"></script>
    <script>
        tailwind.config = {
            theme: {
                extend: {
                    fontFamily: {
                        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
                    }
                }
            }
        }
    </script>
    <style>${css}</style>
    ${scripts.replace(/<script src="([^"]+)"><\/script>/g, '<link rel="preload" fetchPriority="low" href="$1" as="script"/><script src="$1" async=""></script>').replace(/<script src="([^"]+)" defer><\/script>/g, '<link rel="preload" fetchPriority="low" href="$1" as="script"/><script src="$1" async=""></script>')}
</head>
<body class="bg-zinc-950 text-zinc-100 min-h-screen flex flex-col justify-between antialiased overflow-x-hidden">
    ${children}
</body>
</html>`;
    
    return html.replace(/\s+/g, ' ').replace(/>\s+</g, '><').trim();
}

function getGlobalCSS() {
    const cssPath = path.join(__dirname, 'global.css');
    if (fs.existsSync(cssPath)) {
        return fs.readFileSync(cssPath, 'utf-8');
    }
    return '';
}

module.exports = { Layout, getGlobalCSS };
