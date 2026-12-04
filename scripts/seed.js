require("dotenv").config();

const mongoose = require("mongoose");
const Blog = require("../src/models/Blog");
const CaseStudy = require("../src/models/CaseStudy");
const Category = require("../src/models/Category");
const { dbUrl } = require("../src/config/env");

const starterPosts = [
  {
    title: "How Much Does Custom Software Cost in India?",
    slug: "how-much-does-custom-software-cost-in-india",
    category: "custom-software",
    excerpt: "A practical guide to the factors that shape a custom software estimate, from workflow complexity and integrations to data migration and ongoing support.",
    seoTitle: "Custom Software Cost in India: What Shapes the Estimate",
    seoDescription: "Learn what influences custom software development costs in India, including scope, workflows, integrations, data migration, security, and support needs.",
    content: `## There is no reliable price without a defined problem

The cost of a software project depends on what the system must do, who will use it, what it must connect to, and how it will be operated. A short description such as “we need a CRM” can mean anything from a shared customer list to a multi-team system with approvals, integrations, permissions, migration, and reporting.

An estimate becomes more useful when it describes the workflow and the first release. Write down who starts a process, what information they need, which decisions are made, where work is handed off, and what happens when something does not go as planned. These details explain the work more clearly than a list of screens.

## Factors that change the scope

### Workflow and user roles

One user completing one predictable task is a different project from multiple teams sharing records with different permissions. Approval rules, audit history, exception handling, and reporting add design, implementation, and testing work. The project should identify the roles and actions before the database and interface are finalized.

### Integrations and data migration

Connecting an existing accounting, inventory, email, or payment system depends on its API, access, licensing, data quality, and failure behavior. Moving spreadsheet records also requires decisions about duplicate entries, missing fields, identifiers, and historical data. These are discovery tasks, not just import buttons.

### Security and operations

Authentication, server-side authorization, backups, monitoring, deployment, and support should be part of the scope. The appropriate controls depend on the sensitivity of the information and how the business operates. A lower initial estimate that ignores these responsibilities may not represent the complete cost of running the software.

## Compare a phased build with existing tools

Custom software is not automatically the best choice. Compare the cost of building and maintaining a system with available subscriptions, configuration, integration services, and the cost of manual work. If an existing tool already handles most of the workflow, a small integration or process change may be more practical.

When a custom build is justified, define a first release around one complete workflow. Leave lower-priority reporting and convenience features for later, but do not defer essential access controls, validation, or recovery. A narrow, useful release gives the team a clear basis for reviewing the next investment.

For examples of the decisions involved, read about [custom software development](/services/custom-software-development), [CRM development](/services/crm-development), and [inventory management software](/services/inventory-management-software). Share your current workflow through the [contact page](/contact) if you want to discuss a project.

## Questions to ask before requesting an estimate

Prepare examples of current work, the tools involved, expected users, data that must be migrated, and any required integrations. Decide what must work on day one and how the team will verify it. Ask for assumptions, exclusions, recurring costs, ownership, and support to be stated clearly.

The first conversation should reduce uncertainty. It should not pressure you into a fixed scope before the workflow and constraints are understood.`,
    faqs: [
      { question: "Can a software project be estimated from a feature list?", answer: "A feature list is a starting point, but an estimate also needs users, workflows, permissions, integrations, data, and acceptance criteria. These details expose the work hidden behind each feature." },
      { question: "Should we build everything at once?", answer: "Usually, it is better to prioritize a complete first workflow and leave lower-priority features for later. Essential security, data integrity, and operational requirements still belong in that first release." },
      { question: "What should a custom software proposal include?", answer: "Look for scope, assumptions, exclusions, dependencies, delivery stages, acceptance criteria, ownership, ongoing costs, and the plan for support after launch." }
    ],
    relatedLinks: [
      { label: "Custom software development", href: "/services/custom-software-development" },
      { label: "CRM development", href: "/services/crm-development" },
      { label: "Contact Anything Ventures", href: "/contact" }
    ]
  },
  {
    title: "Custom Software vs Off-the-Shelf SaaS",
    slug: "custom-software-vs-off-the-shelf-saas",
    category: "business-software",
    excerpt: "Compare subscription products, configuration, integrations, and custom development to decide what fits your business workflow and ownership needs.",
    seoTitle: "Custom Software vs SaaS: A Practical Business Guide",
    seoDescription: "Compare custom software with off-the-shelf SaaS by workflow fit, setup cost, integrations, data ownership, ongoing maintenance, and team requirements.",
    content: `## Begin with the workflow that needs attention

Businesses often compare software products before agreeing on the process they want to improve. Start by documenting the current work: the people involved, the information they exchange, repeated entry, approval steps, exceptions, and the output the business needs. This makes it possible to compare tools against the same requirements.

Off-the-shelf software is a product designed for a broad group of customers. It can provide a quick path to common features and may include hosting, updates, support, and integrations in a subscription. Custom software is built for a particular set of workflows and responsibilities. It offers more control over behavior, but the business also takes on design, delivery, maintenance, and operational decisions.

## When an existing SaaS product may be a fit

A subscription tool may work well when its standard process matches how your team operates, the necessary integrations already exist, and its access and reporting options are sufficient. It can also help a team test a process before investing in a build. Configuration and training may be all that is needed.

Review the total cost, user limits, contract terms, data export options, support model, and dependencies on the vendor. Check what happens when a subscription ends and whether the business can retain the records it needs. A low entry price does not by itself answer whether the product will remain a fit as the team changes.

## When a custom build may be worth evaluating

Custom software deserves consideration when a central workflow does not fit available tools, when staff repeatedly move information between systems, or when business-specific rules affect permissions and decisions. The case is stronger when the operational impact can be described and compared with the cost of building and maintaining a system.

A custom application should not reproduce every spreadsheet by default. It should focus on a defined workflow, use existing products where they work, and provide integrations only where the data exchange is supportable. Read more about [custom software development](/services/custom-software-development), [CRM development](/services/crm-development), and [inventory software](/services/inventory-management-software).

## Consider a mixed approach

The decision is not always all-or-nothing. A business may keep its accounting platform, use an existing identity provider, and build a small application that coordinates a specialized workflow. A founder might use a hosted billing service while building the product experience and tenant-specific logic.

For each system, identify the source of truth for each type of data and how updates move between products. Document what happens when an integration is unavailable. This prevents a “quick connection” from creating records that disagree across tools.

## Make the choice with explicit criteria

Compare workflow fit, one-time setup, recurring fees, migration, integrations, access control, data portability, support, and the skills needed to operate the solution. Estimate a realistic period of ownership rather than looking only at the first month. Include the cost of changing direction if the vendor or product requirements change.

If requirements are still unclear, map the workflow and test configuration in an existing tool before commissioning a build. If the gaps are structural and costly, scope a small custom release. The decision should follow evidence from the team’s work, not a general claim that custom software or SaaS is always better. You can [discuss your workflow with us](/contact) to evaluate the options.`,
    faqs: [
      { question: "Is custom software always more expensive than SaaS?", answer: "The cost depends on scope, subscriptions, integrations, support, and the time horizon. Compare implementation and maintenance costs with recurring fees and the operational cost of workflow gaps." },
      { question: "Can we combine custom software with SaaS tools?", answer: "Yes. A focused application can coordinate a specialized workflow while existing products continue to handle functions they already serve well. Integration feasibility and data ownership should be reviewed first." },
      { question: "How do we know when to replace a spreadsheet?", answer: "Look for repeated errors, difficult handoffs, unclear ownership, access concerns, and reporting work that consumes time. These signals justify documenting the process and comparing available tools with a custom option." }
    ],
    relatedLinks: [
      { label: "Custom software development", href: "/services/custom-software-development" },
      { label: "SaaS development", href: "/services/saas-development" },
      { label: "Contact Anything Ventures", href: "/contact" }
    ]
  },
  {
    title: "How to Build a SaaS MVP",
    slug: "how-to-build-a-saas-mvp",
    category: "saas-development",
    excerpt: "A practical sequence for defining a first SaaS product release, planning accounts and tenant boundaries, testing billing assumptions, and learning from users.",
    seoTitle: "How to Build a SaaS MVP: A Founder’s Guide",
    seoDescription: "Plan a SaaS MVP around one user problem, a complete first journey, safe account boundaries, measurable learning, and a maintainable product foundation.",
    content: `## Define the first user and the problem

An MVP is a way to test an important product assumption with a usable release. Start by identifying a specific first user, the situation that brings them to the product, and the task they need to complete. Avoid defining the product only as a collection of features. Describe what the user can do and what evidence would help the team decide what to build next.

Talk to prospective users and review the existing workarounds. Record what you know, what you assume, and what you still need to learn. A clear problem statement gives the team a basis for declining features that do not support the first product journey.

## Scope one complete journey

Map the path from discovery to a useful result. Include account creation or invitation, onboarding, the main task, confirmation, and the next step. Add error handling, empty states, recovery, and support. A narrow release can still feel incomplete if users cannot recover from a failed action or understand what happened to their information.

Write acceptance criteria for important actions. Keep a short list of later ideas and make the reason for deferring them visible. Include enough internal administration to support users and investigate issues, while avoiding a large back office that does not help test the product.

## Design accounts and tenant boundaries

If customers must keep their data separate, define tenant ownership before implementing features. Decide whether each user belongs to one workspace or several, how invitations work, and which actions each role can take. The server must determine and enforce access to every tenant-owned record; a browser-supplied workspace identifier must never be treated as proof of permission.

Test both allowed and denied access. Consider changing roles, removing a member, recovering an account, and support access. Add audit history when the product needs to explain important account actions. These foundations reduce the risk of retrofitting access rules after customer data is already in use.

## Treat billing as a product workflow

Before adding subscriptions, decide which plans exist, what happens when a customer changes plans, and which features each plan enables. Clarify payment failures, cancellations, renewals, refunds, and support. Confirm the payment provider’s availability, fees, tax requirements, and compliance responsibilities for the markets you intend to serve.

The server should react to verified provider events and handle repeated or delayed notifications safely. A checkout redirect is not a complete subscription record. If billing is not needed to test the first assumption, defer it and use a controlled pilot rather than building a complex payment system prematurely.

## Build, measure, and learn

Choose a small set of events that reveal whether users can complete the key journey. Avoid collecting data without a product question and describe analytics accurately in your privacy notice. Release to a limited audience, observe where users need help, and use that evidence to prioritize the next iteration.

The technical foundation should be understandable and maintainable. The options may include [SaaS development](/services/saas-development), [web application development](/services/web-application-development), and [custom software development](/services/custom-software-development). Discuss your first user, constraints, and product assumptions through the [contact page](/contact).

An MVP does not guarantee product-market fit, revenue, or adoption. It creates a disciplined way to test an idea and improve the product based on what users actually do.`,
    faqs: [
      { question: "How many features should a SaaS MVP contain?", answer: "There is no useful universal feature count. Include the smallest set that completes a valuable journey for the first audience, plus the security, support, and operational work needed to run it responsibly." },
      { question: "Should multi-tenancy be added after launch?", answer: "If customer data must be isolated, tenant ownership and authorization should be part of the initial architecture. The first implementation can be simple, but the boundary should not be postponed." },
      { question: "Should billing be included in the MVP?", answer: "Include billing if it is necessary to test the product or operate the pilot. Otherwise, a limited manual process may help validate the core user problem before investing in subscription states and provider integrations." }
    ],
    relatedLinks: [
      { label: "SaaS development", href: "/services/saas-development" },
      { label: "Web application development", href: "/services/web-application-development" },
      { label: "Contact Anything Ventures", href: "/contact" }
    ]
  }
];

async function seed() {
  await mongoose.connect(dbUrl);
  for (const name of ["custom-software", "business-software", "saas-development"]) {
    await Category.updateOne(
      { slug: name },
      { $setOnInsert: { name: name.replace(/-/g, " "), slug: name } },
      { upsert: true }
    );
  }

  for (const post of starterPosts) {
    await Blog.updateOne(
      { slug: post.slug },
      {
        $setOnInsert: {
          ...post,
          authorName: "Anything Ventures Editorial Team",
          status: "draft",
          noindex: true,
        },
      },
      { upsert: true }
    );
  }

  await CaseStudy.updateOne(
    { slug: "case-study-template-add-real-data" },
    {
      $setOnInsert: {
        title: "Case study template — [ADD REAL DATA]",
        slug: "case-study-template-add-real-data",
        summary: "[ADD REAL DATA] Replace this draft with an approved client, business problem, delivered solution, and verified outcomes.",
        clientName: "[ADD REAL DATA]",
        industry: "[ADD REAL DATA]",
        problem: "[ADD REAL DATA]",
        solution: "[ADD REAL DATA]",
        techStack: [],
        results: [],
        status: "draft",
        noindex: true,
      },
    },
    { upsert: true }
  );

  console.log("Seeded three draft blog posts and one unpublished case study template.");
  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error("Seed failed:", error);
  await mongoose.disconnect();
  process.exitCode = 1;
});
