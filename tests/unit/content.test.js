import { describe, it, expect } from 'vitest';
import { resume, clips, linkedinUrl } from '../../desk/js/content.js';

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i, PHONE = /(\+?\d[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}/;
describe('CV and desktop content (public)', () => {
  const all = JSON.stringify(resume);
  it('has no email address or phone number', () => { expect(all).not.toMatch(EMAIL); expect(all).not.toMatch(PHONE); });
  it('names no instructor or other private third party', () => { expect(all).not.toMatch(/Instructor:/i); });
  it('offers LinkedIn as the contact route', () => { expect(resume.contact.join(' ')).toContain('linkedin.com/in/'); expect(linkedinUrl).toMatch(/^https:\/\/www\.linkedin\.com\/in\//); });
  it('clips are local files', () => { clips.forEach((c) => expect(JSON.stringify(c)).not.toMatch(/https?:/)); });
});
