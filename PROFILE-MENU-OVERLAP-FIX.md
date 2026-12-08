# RIHULA profile menu overlap fix

## Symptom
On the member dashboard's Profile tab, menu cards such as Personal information
and Profile completeness appeared as extremely narrow vertical strips. The
profile card also grew unusually tall, leaving a large green empty-looking area.

## Root cause
`#profileScreen > .card` is a two-column CSS grid for the profile photo and
photo-upload controls. `#profileMenu` is also a direct child of that same grid,
but it had no `grid-column` placement. The browser therefore placed the entire
two-column menu inside the first, narrow profile-photo column.

## Fix
`rihula-layout-stability.css` now forces the menu to span the full width:
`grid-column: 1 / -1`, with a two-column menu layout and constrained card widths.
The profile stylesheet query and service-worker cache name were versioned so
the corrected CSS is fetched after deployment.

## Preserved
No HTML IDs, profile links, login behavior, JavaScript handlers, Supabase
configuration, database SQL, M-Pesa/payment code, or contribution calculations
were changed for this targeted correction.
