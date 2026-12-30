# blooddonor

## Donor list integration

`list.js` reads donor records from the browser's `donors` local-storage key. Store an array of records with an `id`, `name`, `phone`, `bloodGroup`, and `lastDonation` (`YYYY-MM-DD`) so the list and the edit/delete actions can use the same data. After changing records in the current tab, call `window.renderDonorList()` or dispatch a `donors:updated` event.