const assert = require("node:assert/strict");
const { test } = require("node:test");

process.env.DB_URL = process.env.DB_URL || "mongodb://127.0.0.1:27017/email-service-test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret";
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || "test-refresh-secret";
process.env.CORS_ORIGIN = process.env.CORS_ORIGIN || "http://localhost:3000";
process.env.EMAILJS_PUBLIC_KEY = "test-public-key";
process.env.EMAILJS_PRIVATE_KEY = "test-private-key";
process.env.EMAILJS_SERVICE_ID = "test-service";
process.env.EMAILJS_TEMPLATE_ID = "test-template";

const { sendLeadFollowup, sendLeadNotification } = require("../src/services/emailService");

test("sends contact notifications with server credentials and reply details", async () => {
  const calls = [];
  const emailClient = {
    send: async (...args) => {
      calls.push(args);
      return { status: 200 };
    },
  };

  await sendLeadNotification({
    name: "Test lead",
    email: "lead@example.com",
    company: "Example Co",
    industry: "Healthcare",
    message: "We need help improving our workflow.",
  }, emailClient);

  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], "test-service");
  assert.equal(calls[0][1], "test-template");
  assert.deepEqual(calls[0][2], {
    from_name: "Anything Ventures -- Test lead",
    to_name: "Anything Ventures Team",
    message: "We need help improving our workflow.",
    reply_to: "lead@example.com",
    industry: "Healthcare",
    subject: "New website enquiry - Anything Ventures",
    lead_name: "Test lead",
    lead_company: "Example Co",
  });
  assert.deepEqual(calls[0][3], {
    publicKey: "test-public-key",
    privateKey: "test-private-key",
  });
});

test("sends admin follow-ups through the backend EmailJS client", async () => {
  const calls = [];
  const emailClient = {
    send: async (...args) => {
      calls.push(args);
      return { status: 200 };
    },
  };

  await sendLeadFollowup(
    {
      name: "Test lead",
      email: "lead@example.com",
      company: "Example Co",
      industry: "Healthcare",
    },
    { subject: "Project next steps", message: "Can we schedule a short call?" },
    emailClient
  );

  assert.equal(calls.length, 1);
  assert.equal(calls[0][2].from_name, "Anything Ventures -- Anything Ventures Team");
  assert.equal(calls[0][2].reply_to, "lead@example.com");
  assert.equal(calls[0][2].subject, "Project next steps");
  assert.equal(calls[0][2].message, "Can we schedule a short call?");
});
