// Typing after a click keeps the field quiet. Tab restores keyboard navigation.
document.addEventListener('pointerdown', () => {
  document.documentElement.classList.add('pointer-focus')
}, true)
document.addEventListener('keydown', event => {
  if (event.key === 'Tab') document.documentElement.classList.remove('pointer-focus')
}, true)

const caseMenu = document.querySelector('#case-menu');
const menuTrigger = document.querySelector('#menu-trigger');
if (caseMenu && menuTrigger) {
  document.addEventListener('keydown', (event) => {
    menuTrigger.classList.toggle(
      'quiet-return',
      event.key === 'Escape' && caseMenu.matches(':popover-open'),
    );
  }, true);
  menuTrigger.addEventListener('blur', () => menuTrigger.classList.remove('quiet-return'));
}
