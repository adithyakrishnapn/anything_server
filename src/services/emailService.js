const emailjs = require("@emailjs/nodejs");
const {
  emailjsPrivateKey,
  emailjsPublicKey,
  emailjsServiceId,
  emailjsTemplateId,
} = require("../config/env");

function sendTemplateEmail(templateParams, emailClient = emailjs) {
  const missing = [];
  if (!emailjsPublicKey) missing.push("EMAILJS_PUBLIC_KEY");
  if (!emailjsServiceId) missing.push("EMAILJS_SERVICE_ID");
  if (!emailjsTemplateId) missing.push("EMAILJS_TEMPLATE_ID");

  if (missing.length) {
    throw new Error(`Missing EmailJS configuration: ${missing.join(", ")}`);
  }

  const options = { publicKey: emailjsPublicKey };
  if (emailjsPrivateKey) {
    options.privateKey = emailjsPrivateKey;
  }

  return emailClient.send(emailjsServiceId, emailjsTemplateId, templateParams, options);
}

function buildTemplateParams({ name, email, company, industry, message, subject, senderName }) {
  return {
    from_name: `Anything Ventures -- ${senderName || name}`,
    to_name: "Anything Ventures Team",
    message,
    reply_to: email,
    industry,
    subject,
    lead_name: name,
    lead_company: company,
  };
}

function sendLeadNotification(lead, emailClient) {
  return sendTemplateEmail(
    buildTemplateParams({
      name: lead.name,
      email: lead.email,
      company: lead.company,
      industry: lead.industry,
      message: lead.message,
      subject: "New website enquiry - Anything Ventures",
    }),
    emailClient
  );
}

function sendLeadFollowup(lead, data, emailClient) {
  return sendTemplateEmail(
    buildTemplateParams({
      name: lead.name,
      email: lead.email,
      company: lead.company,
      industry: lead.industry,
      message: data.message,
      subject: data.subject || "Follow-up from Anything Ventures",
      senderName: "Anything Ventures Team",
    }),
    emailClient
  );
}

module.exports = { sendLeadNotification, sendLeadFollowup };
