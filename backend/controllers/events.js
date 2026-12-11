import crypto from 'crypto';
import { Event, LandingPage, RegistrationForm, TicketCategory, Registration } from '../models/index.js';
import { fail, ok } from '../middleware/index.js';

const pick = (body = {}, keys) => Object.fromEntries(keys.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]));
const eventKeys = ['name', 'description', 'category', 'date', 'startTime', 'endTime', 'venue', 'type', 'organizer', 'contact', 'banner', 'logo', 'capacity', 'regStart', 'regEnd'];
const checkDates = (e) => {
  if (e.endTime <= e.startTime) fail(400, 'End time must be after start time');
  if (e.regEnd <= e.regStart) fail(400, 'Registration end must be after its start');
  if (e.capacity < e.registeredCount) fail(400, 'Capacity is below current registrations');
};
const defaultFields = [['name', 'Full Name', 'text', true], ['email', 'Email', 'email', true], ['phone', 'Phone Number', 'tel', true],
  ['college', 'College / University'], ['course', 'Course / Branch'], ['year', 'Year of Study'], ['company', 'Company'],
  ['designation', 'Designation'], ['age', 'Age', 'number'], ['gender', 'Gender', 'select', false, ['Female', 'Male', 'Other', 'Prefer not to say']], ['address', 'Address', 'textarea']]
  .map(([key, label, type = 'text', required = false, options = []]) => ({ key, label, type, required, options }));

export async function dashboard(req, res) {
  const organization = req.orgId;
  const [events, totalRegistrations, recent] = await Promise.all([
    Event.find({ organization }).sort('date'),
    Registration.countDocuments({ organization }),
    Registration.find({ organization }).sort('-createdAt').limit(5).populate('event', 'name'),
  ]);
  const today = new Date(new Date().toISOString().slice(0, 10));
  ok(res, { totalEvents: events.length, activeEvents: events.filter((e) => e.status === 'published' && e.date >= today).length,
    totalRegistrations, recent, upcoming: events.filter((e) => e.date >= today), past: events.filter((e) => e.date < today) });
}
export async function createEvent(req, res) {
  const data = pick(req.body, eventKeys);
  const base = String(data.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'event';
  const slug = (await Event.exists({ slug: base })) ? `${base}-${crypto.randomBytes(3).toString('hex')}` : base;
  const event = new Event({ ...data, slug, organization: req.orgId });
  await event.validate();
  checkDates(event);
  await event.save();
  const owner = { organization: req.orgId, event: event._id };
  await LandingPage.create({ ...owner, heading: event.name, description: event.description,
    sections: [{ type: 'About the Event', title: 'About the event', content: event.description }] });
  await RegistrationForm.create({ ...owner, fields: defaultFields });
  ok(res, event, 201);
}
export async function getEvent(req, res) {
  const event = req.event._id;
  const [landing, form, tickets] = await Promise.all([
    LandingPage.findOne({ event }), RegistrationForm.findOne({ event }), TicketCategory.find({ event })]);
  ok(res, { event: req.event, landing, form, tickets });
}
export async function updateEvent(req, res) {
  req.event.set(pick(req.body, eventKeys));
  await req.event.validate();
  checkDates(req.event);
  ok(res, await req.event.save());
}
export async function eventAction(req, res) {
  const changes = { publish: { status: 'published' }, unpublish: { status: 'draft' }, cancel: { status: 'cancelled' },
    close: { closed: true }, reopen: { closed: false } }[req.params.action];
  if (!changes) fail(400, 'Unknown action');
  if (req.params.action === 'publish' && !(await TicketCategory.exists({ event: req.event._id }))) fail(400, 'Add a ticket category before publishing');
  ok(res, await req.event.set(changes).save());
}
export async function deleteEvent(req, res) {
  const filter = { event: req.event._id };
  await Promise.all([LandingPage, RegistrationForm, TicketCategory, Registration].map((M) => M.deleteMany(filter)));
  await req.event.deleteOne();
  ok(res, null);
}
export const saveLanding = async (req, res) => ok(res, await LandingPage.findOneAndUpdate({ event: req.event._id },
  pick(req.body, ['heading', 'description', 'banner', 'color', 'font', 'sections']), { new: true, runValidators: true }));

export async function saveForm(req, res) {
  const fields = Array.isArray(req.body?.fields) ? req.body.fields : [];
  const keys = new Set(fields.map((f) => f.key));
  if (keys.size !== fields.length || !['name', 'email', 'phone'].every((k) => keys.has(k))) fail(400, 'Name, email and phone are required, with unique keys');
  if (fields.some((f) => ['select', 'radio', 'checkbox'].includes(f.type) && !f.options?.length)) fail(400, 'Choice fields need options');
  const fixed = { name: 'text', email: 'email', phone: 'tel' };
  const safe = fields.map((f) => (fixed[f.key] ? { ...f, type: fixed[f.key], required: true } : f));
  ok(res, await RegistrationForm.findOneAndUpdate({ event: req.event._id }, { fields: safe }, { new: true, runValidators: true }));
}
export async function saveTicket(req, res) {
  const data = pick(req.body, ['name', 'description', 'quantity']);
  if (!req.params.ticketId) return ok(res, await TicketCategory.create({ ...data, organization: req.orgId, event: req.event._id }), 201);
  const ticket = await TicketCategory.findOne({ _id: req.params.ticketId, event: req.event._id });
  if (!ticket) fail(404, 'Ticket not found');
  ticket.set(data);
  if (ticket.quantity < ticket.sold) fail(400, 'Quantity is below tickets already issued');
  ok(res, await ticket.save());
}
export async function deleteTicket(req, res) {
  const done = await TicketCategory.findOneAndDelete({ _id: req.params.ticketId, event: req.event._id, sold: 0 });
  if (!done) fail(400, 'Tickets with registrations cannot be deleted');
  ok(res, null);
}
function participantFilter(req) {
  const { search, ticket, from, to } = req.query;
  const filter = { event: req.event._id };
  if (search) {
    const rx = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
  }
  if (ticket) filter.ticket = String(ticket);
  if (from || to) filter.createdAt = { ...(from && { $gte: new Date(from) }), ...(to && { $lte: new Date(`${to}T23:59:59.999Z`) }) };
  return filter;
}
const find = (req) => Registration.find(participantFilter(req)).sort('-createdAt').populate('ticket', 'name');
export const participants = async (req, res) => ok(res, await find(req));

export async function exportCsv(req, res) {
  const rows = await find(req);
  const labels = [...new Set(rows.flatMap((r) => r.answers.map((a) => a.label)))];
  // Prefix formula characters so spreadsheets do not execute participant input.
  const cell = (v = '') => `"${String(v).replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
  const lines = [['Registration ID', 'Ticket', 'Registered At', ...labels],
    ...rows.map((r) => [r.regId, r.ticket?.name, r.createdAt.toISOString(), ...labels.map((l) => r.answers.find((a) => a.label === l)?.value)])];
  res.type('text/csv').attachment('participants.csv').send(lines.map((line) => line.map(cell).join(',')).join('\n'));
}
