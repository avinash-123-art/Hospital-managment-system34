document.addEventListener("DOMContentLoaded", () => {
  const printButtons = document.querySelectorAll("[data-print-invoice]");
  printButtons.forEach((btn) => {
    btn.addEventListener("click", () => window.print());
  });
});
