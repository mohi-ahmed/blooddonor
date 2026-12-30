// Task 3.3: edit the last donation, delete a donor and show the 90-day status.
(() => {
  const list = document.getElementById('donorList');
  const filter = document.getElementById('filterBloodGroup');
  const dialog = document.getElementById('editDialog');
  const dateInput = document.getElementById('editDate');
  const form = document.getElementById('editForm');
  const message = document.getElementById('formMessage');
  const day = 86400000;
  let editingId = null;

  function readDonors() {
    try {
      const donors = JSON.parse(localStorage.getItem('donors') || '[]');
      if (Array.isArray(donors)) return donors;
    } catch {
      // Never replace unreadable data with an empty list.
    }
    message.textContent = 'Could not read the saved donors.';
    return null;
  }

  // Compare calendar dates, independent of the time of day or daylight saving.
  function today() {
    const now = new Date();
    return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function updateRows() {
    const donors = readDonors();
    if (!donors) return;
    const byId = new Map(donors.filter(d => d?.id != null).map(d => [String(d.id), d]));
    const cutoff = today() - 90 * day;
    for (const row of list.querySelectorAll('tr[data-id]')) {
      const donor = byId.get(row.dataset.id);
      if (!donor) continue;
      const donated = Date.parse(donor.lastDonation + 'T00:00:00Z');
      const canGive = donated <= cutoff;
      const badge = row.querySelector('.donor-status .status');
      badge.textContent = canGive ? 'Can give' : 'Not yet';
      badge.classList.toggle('can-give', canGive);
      badge.classList.toggle('not-yet', !canGive);
      row.querySelector('.donor-date').textContent = Number.isFinite(donated)
        ? new Date(donated).toLocaleDateString('en-GB', {
            day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'
          })
        : 'Unknown';
    }
  }

  // If list.js failed to load, keep the existing records and actions accessible.
  function showSavedRows() {
    const donors = readDonors();
    if (!donors) return;
    const template = document.getElementById('donorRow');
    list.closest('table').classList.remove('contacts-only');
    list.replaceChildren();
    for (const donor of donors) {
      if (!donor) continue;
      const row = template.content.firstElementChild.cloneNode(true);
      if (donor.id != null) row.dataset.id = donor.id;
      else row.querySelectorAll('button').forEach(button => button.disabled = true);
      row.querySelector('.donor-name').textContent = donor.name;
      row.querySelector('.donor-group').textContent = donor.bloodGroup;
      if (typeof showPhone === 'function') showPhone(row, donor);
      list.append(row);
    }
    document.getElementById('emptyTitle').textContent = 'No donors yet';
    document.getElementById('emptyHint').textContent = 'Add a donor to see them here.';
  }

  function save(donors) {
    try {
      localStorage.setItem('donors', JSON.stringify(donors));
    } catch {
      window.alert('Could not save the change. Check your browser storage and try again.');
      return false;
    }
    if (filter.disabled) showSavedRows();
    else filter.dispatchEvent(new Event('change', { bubbles: true }));
    updateRows();
    return true;
  }

  list.addEventListener('click', event => {
    const button = event.target.closest('button[data-action]');
    const row = button?.closest('tr[data-id]');
    if (!row) return;
    const donors = readDonors();
    const index = donors?.findIndex(d => d?.id != null && String(d.id) === row.dataset.id);
    if (!donors || index < 0) return;
    const donor = donors[index];

    if (button.dataset.action === 'edit') {
      editingId = row.dataset.id;
      dateInput.value = donor.lastDonation;
      dateInput.max = new Date(today()).toISOString().slice(0, 10);
      dialog.showModal();
    } else if (button.dataset.action === 'delete' && window.confirm('Delete ' + donor.name + '?')) {
      donors.splice(index, 1);
      if (save(donors)) row.remove();
    }
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    dateInput.max = new Date(today()).toISOString().slice(0, 10);
    if (!form.reportValidity() || editingId === null) return;

    const donors = readDonors();
    if (!donors) return;
    const donor = donors.find(d => d?.id != null && String(d.id) === editingId);
    if (!donor) {
      dialog.close();
      message.textContent = 'This donor is no longer in the list.';
      return;
    }
    donor.lastDonation = dateInput.value;
    if (save(donors)) dialog.close();
  });

  dialog.addEventListener('close', () => { editingId = null; });
  if (filter.disabled) showSavedRows();
  new MutationObserver(updateRows).observe(list, { childList: true });
  updateRows();
  window.addEventListener('focus', updateRows);

  function scheduleMidnight() {
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    setTimeout(() => {
      refreshPageDate();
      updateRows();
      scheduleMidnight();
    }, midnight - now);
  }
  scheduleMidnight();
})();
