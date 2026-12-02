export function navbarHasUsableDestination(navbar) {
  if (!navbar?.isConnected || navbar.hidden || navbar.preview
    || navbar.hasAttribute('data-empty') || navbar.hasAttribute('data-configuration-error')) return false;
  const destinations = navbar.shadowRoot?.querySelectorAll(
    '.nav [data-route]:not([disabled]):not([aria-disabled="true"]), .nav [data-overflow][data-usable-overflow]:not([disabled])'
  );
  return [...destinations || []].some(control => !control.hidden && control.getClientRects().length > 0);
}
