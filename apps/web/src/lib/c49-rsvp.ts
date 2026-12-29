// El 13 de febrero es inclusivo en Ciudad Juárez, Chihuahua (UTC−07).
export const C49_RSVP_LABEL = '13 de febrero de 2027';
export const C49_RSVP_CUTOFF = Date.parse('2027-02-14T00:00:00-07:00');
export const c49RsvpClosed=(now=Date.now())=>now>=C49_RSVP_CUTOFF;
