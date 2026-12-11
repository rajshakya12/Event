import crypto from 'crypto';
import { Event, LandingPage, RegistrationForm, TicketCategory, Registration } from '../models/index.js';
import { fail, ok } from '../middleware/index.js';
import { sendConfirmation } from '../utils/mail.js';

const findPublished = async (slug) => (await Event.findOne({ slug, status: 'published' })) || fail(404, 'Event not found');
const isOpen = (e) => !e.closed && Date.now() >= e.regStart && Date.now() <= e.regEnd && e.registeredCount < e.capacity;

export async function publicEvent(req, res) {
  const event = await findPublished(req.params.slug);
  const filter = { event: event._id };
  const [landing, form, tickets] = await Promise.all([LandingPage.findOne(filter), RegistrationForm.findOne(filter), TicketCategory.find(filter)]);
  ok(res, { event, landing, form, tickets, open: isOpen(event), remaining: Math.max(0, event.capacity - event.registeredCount) });
}
export async function registerParticipant(req, res) {
  const event = await findPublished(req.params.slug);
  if (!isOpen(event)) fail(409, 'Registration is closed');
  const { ticketId, values = {} } = req.body || {};
  const form = await RegistrationForm.findOne({ event: event._id });
  const checks = { email: /^\S+@\S+\.\S+$/, tel: /^\+?\d{7,15}$/, number: /^\d+(\.\d+)?$/, date: /^\d{4}-\d{2}-\d{2}$/ };
  const answers = form.fields.map((f) => {
    const list = [values[f.key] ?? ''].flat().map((v) => String(v).trim().slice(0, 1000)).filter(Boolean);
    if (f.required && !list.length) fail(400, `${f.label} is required`);
    if (list.some((v) => (checks[f.type] && !checks[f.type].test(v)) || (f.options.length && ['select', 'radio', 'checkbox'].includes(f.type) && !f.options.includes(v)))) fail(400, `${f.label} is invalid`);
    return { key: f.key, label: f.label, value: list.join('; ') };
  });
  const get = (key) => answers.find((a) => a.key === key).value;
  const email = get('email').toLowerCase();
  if (await Registration.exists({ event: event._id, email })) fail(409, 'This email is already registered');

  // Reserve seats atomically; each condition and increment is one database operation.
  const seat = await Event.findOneAndUpdate({ _id: event._id, status: 'published', closed: false, $expr: { $lt: ['$registeredCount', '$capacity'] } }, { $inc: { registeredCount: 1 } });
  if (!seat) fail(409, 'The event is full or closed');
  let ticket;
  try {
    ticket = await TicketCategory.findOneAndUpdate({ _id: String(ticketId), event: event._id, $expr: { $lt: ['$sold', '$quantity'] } }, { $inc: { sold: 1 } });
    if (!ticket) fail(409, 'That ticket category is sold out');
    const registration = await Registration.create({ organization: event.organization, event: event._id, ticket: ticket._id,
      regId: `REG-${crypto.randomBytes(5).toString('hex').toUpperCase()}`, name: get('name'), email, phone: get('phone'), answers });
    sendConfirmation(registration, event, ticket).catch((e) => console.error('Email failed:', e.message));
    ok(res, { regId: registration.regId, name: registration.name, ticket: ticket.name }, 201);
  } catch (error) {
    await Event.updateOne({ _id: event._id }, { $inc: { registeredCount: -1 } });
    if (ticket) await TicketCategory.updateOne({ _id: ticket._id }, { $inc: { sold: -1 } });
    throw error;
  }
}
