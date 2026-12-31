// El 3 de abril es inclusivo en Torreón, Coahuila (UTC-06).
export const C52_RSVP_LABEL='3 de abril de 2027';
export const C52_RSVP_CUTOFF=Date.parse('2027-04-04T00:00:00-06:00');
export const c52RsvpClosed=(now=Date.now())=>now>=C52_RSVP_CUTOFF;
