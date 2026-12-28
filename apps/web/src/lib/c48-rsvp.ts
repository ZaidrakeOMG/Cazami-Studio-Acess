// November 18 is inclusive in Sabinas Hidalgo, Nuevo León (UTC-06).
export const C48_RSVP_LABEL = '18 de noviembre de 2027';
export const C48_RSVP_CUTOFF = Date.parse('2027-11-19T00:00:00-06:00');
export const c48RsvpClosed = (now = Date.now()) => now >= C48_RSVP_CUTOFF;
