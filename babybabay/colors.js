// Color picker: shows the pictures for the chosen color
document.querySelectorAll('.colors input').forEach((r) => r.addEventListener('change', () => {
  document.querySelectorAll('.pics[data-color]').forEach((p) => { p.hidden = p.dataset.color !== r.value; });
}));
