export const roleNames = { student: 'Student', supervisor: 'Supervisor', admin: 'FYP coordinator' };
export const projectStatusNames = { active: 'Active', completed: 'Completed', archived: 'Archived' };

// '2027-01-05' is a calendar day, not a moment, so no time zone may shift it.
const dayFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
export const formatDay = (day) => (day ? dayFormat.format(new Date(`${day}T00:00:00Z`)) : '');

const dayParts = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
export const splitDay = (day) => dayParts.format(new Date(`${day}T00:00:00Z`)).split(' ');
export function daysLeft(day) {
  const days = Math.round((Date.parse(day) - Date.parse(today())) / 86_400_000);
  return days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`;
}

const momentFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
export const formatMoment = (moment) => momentFormat.format(new Date(moment));

export function dayString(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
export const today = () => dayString(new Date());

export const statusNames = {
  draft: 'Draft',
  submitted: 'Waiting for review',
  approved: 'Approved',
  changes_requested: 'Changes requested',
};

export const statusIcons = { draft: 'pencil', submitted: 'clock', approved: 'check', changes_requested: 'back' };

export function mondayOf(date) {
  const monday = new Date(date);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return dayString(monday);
}

export const documentTypeNames = { proposal: 'Proposal', methodology: 'Methodology', report: 'Report', other: 'Other' };
export const formatSize = (bytes) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
