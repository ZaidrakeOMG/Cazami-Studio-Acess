// The 7th is inclusive, in Ciudad Juárez (UTC-07 in January).
export const C47_RSVP_LABEL = '7 de enero de 2027';
export const C47_RSVP_CUTOFF = Date.parse('2027-01-08T00:00:00-07:00');
export const c47RsvpClosed = (now = Date.now()) => now >= C47_RSVP_CUTOFF;
