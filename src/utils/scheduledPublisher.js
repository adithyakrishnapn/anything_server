const Blog = require("../models/Blog");
const CaseStudy = require("../models/CaseStudy");
const { invalidatePrefix } = require("../middlewares/cache");
const { generateSitemap } = require("./sitemapHelper");

function startScheduledPublisher() {
  let running = false;

  const publishDueContent = async () => {
    if (running) return;
    running = true;
    try {
      const now = new Date();
      const [blogs, caseStudies] = await Promise.all([
        Blog.updateMany(
          { status: "scheduled", scheduledAt: { $lte: now } },
          [{ $set: { status: "published", publishedAt: "$scheduledAt" } }]
        ),
        CaseStudy.updateMany(
          { status: "scheduled", scheduledAt: { $lte: now } },
          [{ $set: { status: "published", publishedAt: "$scheduledAt" } }]
        ),
      ]);

      if (blogs.modifiedCount || caseStudies.modifiedCount) {
        await invalidatePrefix("cache:blogs:");
        await invalidatePrefix("cache:blog:");
        await generateSitemap();
      }
    } catch (error) {
      console.error("Scheduled content publishing failed:", error);
    } finally {
      running = false;
    }
  };

  publishDueContent();
  const timer = setInterval(publishDueContent, 60 * 1000);
  timer.unref();
  return timer;
}

module.exports = { startScheduledPublisher };
