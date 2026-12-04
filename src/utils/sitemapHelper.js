const { SitemapStream, streamToPromise } = require('sitemap');
const { createWriteStream } = require('fs');
const path = require('path');
const fs = require('fs');
const Blog = require('../models/Blog');
const CaseStudy = require('../models/CaseStudy');

const baseLinks = [
    { url: '/', changefreq: 'weekly', priority: 1.0 },
    { url: '/about', changefreq: 'monthly', priority: 0.8 },
    { url: '/services', changefreq: 'monthly', priority: 0.8 },
    { url: '/services/custom-software-development', changefreq: 'monthly', priority: 0.8 },
    { url: '/services/saas-development', changefreq: 'monthly', priority: 0.8 },
    { url: '/services/crm-development', changefreq: 'monthly', priority: 0.8 },
    { url: '/services/inventory-management-software', changefreq: 'monthly', priority: 0.8 },
    { url: '/services/web-application-development', changefreq: 'monthly', priority: 0.8 },
    { url: '/services/website-development', changefreq: 'monthly', priority: 0.7 },
    { url: '/templates', changefreq: 'monthly', priority: 0.6 },
    { url: '/contact', changefreq: 'monthly', priority: 0.7 },
    { url: '/case-studies', changefreq: 'monthly', priority: 0.7 },
    { url: '/blog', changefreq: 'weekly', priority: 0.85 },
];

async function generateSitemap() {
    try {
        // Fetch all published blogs from database
        const [blogs, caseStudies] = await Promise.all([
            Blog.find({ status: 'published', slug: { $exists: true }, noindex: { $ne: true } }).lean(),
            CaseStudy.find({ status: 'published', slug: { $exists: true }, noindex: { $ne: true } }).lean(),
        ]);
        
        const blogLinks = blogs.map(blog => ({
            url: `/blog/${encodeURIComponent(blog.slug)}`,
            changefreq: 'monthly',
            priority: 0.75,
            lastmod: blog.updatedAt || blog.publishedAt,
        }));
        const caseStudyLinks = caseStudies.map(study => ({
            url: `/case-studies/${encodeURIComponent(study.slug)}`,
            changefreq: 'monthly',
            priority: 0.75,
            lastmod: study.updatedAt || study.publishedAt,
        }));

        const links = [...baseLinks, ...blogLinks, ...caseStudyLinks];

        const sitemap = new SitemapStream({
            hostname: 'https://www.anythingventures.in',
        });

        // Write to backend's public directory (primary location)
        let sitemapPath = path.join(__dirname, '../../public/sitemap.xml');
        
        // Create directory if it doesn't exist
        const sitemapDir = path.dirname(sitemapPath);
        if (!fs.existsSync(sitemapDir)) {
            fs.mkdirSync(sitemapDir, { recursive: true });
        }

        const writeStream = createWriteStream(sitemapPath);
        
        sitemap.pipe(writeStream);

        links.forEach(link => sitemap.write(link));
        sitemap.end();

        await streamToPromise(sitemap);
        console.log(`Sitemap generated with ${links.length} URLs (${blogLinks.length} blogs, ${caseStudyLinks.length} case studies)`);
        console.log(`📁 Saved to: ${sitemapPath}`);
        return true;
    } catch (err) {
        console.error(`Error generating sitemap: ${err.message}`);
        return false;
    }
}

module.exports = {
    generateSitemap,
};
