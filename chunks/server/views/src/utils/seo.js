function generateMetaTags({
    title = 'The Lines Discord Bot The Lines Official Discord Bot The Lines Discord Server',
    description = 'The Lines Discord Bot The Lines Official Discord Bot The Lines Discord Server',
    url = 'https://thelinesdiscordserver.onrender.com/',
    image = '/public/TL-Banner-YT.jpg',
    type = 'website',
    siteName = 'The Lines',
    noIndex = false,
    noFollow = false
} = {}) {
    const tags = [];

    if (description) {
        tags.push(`<meta name="description" content="${escapeHtml(description)}">`);
    }

    const robotsDirectives = [];
    if (noIndex) robotsDirectives.push('noindex');
    if (noFollow) robotsDirectives.push('nofollow');
    if (robotsDirectives.length > 0) {
        tags.push(`<meta name="robots" content="${robotsDirectives.join(', ')}">`);
    } else {
        tags.push(`<meta name="robots" content="index, follow">`);
    }

    if (url) {
        tags.push(`<link rel="canonical" href="${escapeHtml(url)}">`);
    }

    if (title) {
        tags.push(`<meta property="og:title" content="${escapeHtml(title)}">`);
    }
    if (description) {
        tags.push(`<meta property="og:description" content="${escapeHtml(description)}">`);
    }
    if (url) {
        tags.push(`<meta property="og:url" content="${escapeHtml(url)}">`);
    }
    if (image) {
        tags.push(`<meta property="og:image" content="${escapeHtml(image)}">`);
    }
    tags.push(`<meta property="og:type" content="${type}">`);
    tags.push(`<meta property="og:site_name" content="${escapeHtml(siteName)}">`);

    tags.push(`<meta name="twitter:card" content="summary_large_image">`);
    if (title) {
        tags.push(`<meta name="twitter:title" content="${escapeHtml(title)}">`);
    }
    if (description) {
        tags.push(`<meta name="twitter:description" content="${escapeHtml(description)}">`);
    }
    if (image) {
        tags.push(`<meta name="twitter:image" content="${escapeHtml(image)}">`);
    }

    return tags.join('\n    ');
}

function generateStructuredData({ type = 'WebSite', props = {} }) {
    const structuredData = {
        '@context': 'https://schema.org',
        '@type': type,
        ...props
    };

    return `<script type="application/ld+json">
    ${JSON.stringify(structuredData, null, 4)}
</script>`;
}

function generateWebSiteSchema(url, name, description) {
    return generateStructuredData({
        type: 'WebSite',
        props: {
            url: url,
            name: name,
            description: description
        }
    });
}

function generateOrganizationSchema(name, url, description, logo = '') {
    const props = {
        name: name,
        url: url,
        description: description
    };
    if (logo) {
        props.logo = logo;
    }
    return generateStructuredData({
        type: 'Organization',
        props: props
    });
}

function generateGoogleVerification(verificationCode) {
    if (!verificationCode) return '';
    return `<meta name="google-site-verification" content="${escapeHtml(verificationCode)}">`;
}

function escapeHtml(str) {
    if (!str) return '';
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

module.exports = {
    generateMetaTags,
    generateStructuredData,
    generateWebSiteSchema,
    generateOrganizationSchema,
    generateGoogleVerification
};
