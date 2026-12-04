const express = require("express");
const { SitemapStream, streamToPromise } = require("sitemap");
const Blog = require("../models/Blog");
const CaseStudy = require("../models/CaseStudy");

const router = express.Router();

const baseLinks = [
  { url: "/", changefreq: "weekly", priority: 1.0 },
  { url: "/about", changefreq: "monthly", priority: 0.8 },
  { url: "/services", changefreq: "monthly", priority: 0.8 },
  { url: "/services/custom-software-development", changefreq: "monthly", priority: 0.8 },
  { url: "/services/saas-development", changefreq: "monthly", priority: 0.8 },
  { url: "/services/crm-development", changefreq: "monthly", priority: 0.8 },
  { url: "/services/inventory-management-software", changefreq: "monthly", priority: 0.8 },
  { url: "/services/web-application-development", changefreq: "monthly", priority: 0.8 },
  { url: "/services/website-development", changefreq: "monthly", priority: 0.7 },
  { url: "/templates", changefreq: "monthly", priority: 0.6 },
  { url: "/contact", changefreq: "monthly", priority: 0.7 },
  { url: "/case-studies", changefreq: "monthly", priority: 0.7 },
  { url: "/blog", changefreq: "weekly", priority: 0.85 },
];

router.get("/sitemap.xml", async (req, res) => {
  try {
    res.header("Content-Type", "application/xml");

    const [blogs, caseStudies] = await Promise.all([Blog.find({
      status: "published",
      slug: { $exists: true },
      noindex: { $ne: true },
    }).lean(), CaseStudy.find({
      status: "published",
      slug: { $exists: true },
      noindex: { $ne: true },
    }).lean()]);

    const blogLinks = blogs.map((blog) => ({
      url: `/blog/${encodeURIComponent(blog.slug)}`,
      changefreq: "monthly",
      priority: 0.75,
      lastmod: blog.updatedAt || blog.publishedAt,
    }));
    const caseStudyLinks = caseStudies.map((study) => ({
      url: `/case-studies/${encodeURIComponent(study.slug)}`,
      changefreq: "monthly",
      priority: 0.75,
      lastmod: study.updatedAt || study.publishedAt,
    }));

    const links = [...baseLinks, ...blogLinks, ...caseStudyLinks];

    const sitemap = new SitemapStream({
      hostname: "https://www.anythingventures.in",
    });

    links.forEach((link) => sitemap.write(link));
    sitemap.end();

    const xml = await streamToPromise(sitemap);
    res.send(xml);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

module.exports = router;
