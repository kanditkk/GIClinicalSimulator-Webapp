const account = document.querySelector('.account');

document.addEventListener('click', (event) => {
  if (!account.contains(event.target)) {
    account.open = false;
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && account.open) {
    account.open = false;
    account.querySelector('summary').focus();
  }
});
