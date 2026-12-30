(function () {
  "use strict";

  const storageKey = "donors";
  const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
  const form = document.getElementById("donorForm");
  const nameInput = document.getElementById("donorName");
  const phoneInput = document.getElementById("donorPhone");
  const bloodGroupInput = document.getElementById("bloodGroup");
  const lastDonationInput = document.getElementById("lastDonation");
  const message = document.getElementById("formMessage");

  if (!form || !nameInput || !phoneInput || !bloodGroupInput || !lastDonationInput || !message) {
    throw new Error("The donor form elements are missing from index.html.");
  }

  function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function showError(text) {
    message.textContent = text;
    message.setAttribute("role", "alert");
  }

  lastDonationInput.max = formatDate(new Date());

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    message.textContent = "";
    message.setAttribute("role", "status");

    const name = nameInput.value.trim();
    const phone = phoneInput.value.trim();
    const bloodGroup = bloodGroupInput.value;
    const lastDonation = lastDonationInput.value;
    const today = formatDate(new Date());
    lastDonationInput.max = today;

    if (!name || !phone || !phoneInput.checkValidity() || !bloodGroups.includes(bloodGroup) || !lastDonation) {
      showError("Please complete every field.");
      return;
    }

    if (lastDonation > today) {
      showError("The last donation date cannot be in the future.");
      return;
    }

    let donors;
    try {
      const savedDonors = localStorage.getItem(storageKey);
      donors = savedDonors === null ? [] : JSON.parse(savedDonors);
    } catch (error) {
      showError("Could not read donors from this browser's storage.");
      return;
    }

    if (!Array.isArray(donors)) {
      showError("Saved donor data is invalid; no donor was added.");
      return;
    }

    donors.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      name: name,
      phone: phone,
      bloodGroup: bloodGroup,
      lastDonation: lastDonation
    });

    try {
      localStorage.setItem(storageKey, JSON.stringify(donors));
    } catch (error) {
      showError("Could not save the donor in this browser's storage.");
      return;
    }

    form.reset();
    lastDonationInput.max = formatDate(new Date());
    message.textContent = "Donor added.";
  });
})();
