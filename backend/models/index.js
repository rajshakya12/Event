import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name, required: true, index: true });
const str = { type: String, trim: true, default: '' };
const req = { type: String, trim: true, required: true };
const make = (name, fields) => model(name, new Schema(fields, { timestamps: true }));

export const Organization = make('Organization', {
  name: req, email: { ...req, unique: true, lowercase: true, match: /^\S+@\S+\.\S+$/ },
  phone: req, password: { type: String, required: true, select: false }, logo: str, description: str,
});
export const Event = make('Event', {
  organization: ref('Organization'), name: req, description: req, category: req,
  date: { type: Date, required: true }, startTime: req, endTime: req, venue: req,
  type: { type: String, enum: ['Online', 'Offline'], required: true },
  organizer: req, contact: req, banner: str, logo: str, slug: { ...req, unique: true },
  capacity: { type: Number, required: true, min: 1 }, registeredCount: { type: Number, default: 0 },
  regStart: { type: Date, required: true }, regEnd: { type: Date, required: true },
  status: { type: String, enum: ['draft', 'published', 'cancelled'], default: 'draft' },
  closed: { type: Boolean, default: false },
});
export const LandingPage = make('LandingPage', {
  organization: ref('Organization'), event: { ...ref('Event'), unique: true },
  heading: str, description: str, banner: str,
  color: { type: String, default: '#0f766e', match: /^#[0-9a-f]{6}$/i },
  font: { type: String, enum: ['sans-serif', 'serif', 'monospace'], default: 'sans-serif' },
  sections: [{ _id: false, type: { type: String }, title: str, content: str, image: str }],
});
export const RegistrationForm = make('RegistrationForm', {
  organization: ref('Organization'), event: { ...ref('Event'), unique: true },
  fields: [{ _id: false, key: req, label: req, required: Boolean, options: [String],
    type: { type: String, enum: ['text', 'textarea', 'email', 'tel', 'number', 'select', 'radio', 'checkbox', 'date'] } }],
});
export const TicketCategory = make('TicketCategory', {
  organization: ref('Organization'), event: ref('Event'), name: req, description: str,
  quantity: { type: Number, required: true, min: 1 }, sold: { type: Number, default: 0 },
});
const registrationSchema = new Schema({
  organization: ref('Organization'), event: ref('Event'), ticket: ref('TicketCategory'),
  regId: { ...req, unique: true }, name: req, email: { ...req, lowercase: true }, phone: req,
  answers: [{ _id: false, label: String, value: String }],
}, { timestamps: true });
registrationSchema.index({ event: 1, email: 1 }, { unique: true });
export const Registration = model('Registration', registrationSchema);
