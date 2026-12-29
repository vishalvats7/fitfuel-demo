/* One icon family: 24 px grid, 2 px line, round ends. */
import { html } from './html.js';

const icon = (shape, className = '') => html`<svg class="${['icon', className].filter(Boolean).join(' ')}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shape}</svg>`;

export const menuIcon = () => icon(html`<path class="menu-line-1" d="M4 8h16"/><path class="menu-line-2" d="M4 16h16"/>`);
export const bagIcon = () => icon(html`<path d="M5 8h14l1 12H4L5 8Z"/><path d="M8.5 10.5V7a3.5 3.5 0 0 1 7 0v3.5"/>`);
export const closeIcon = () => icon(html`<path d="M6 6l12 12M18 6 6 18"/>`);
export const checkIcon = () => icon(html`<path d="m5 12.5 4.5 4.5L19 7.5"/>`, 'icon-check');
export const alertIcon = () => icon(html`<path d="M12 4.5v9M12 19v.1"/>`, 'icon-alert');
export const minusIcon = className => icon(html`<path d="M6 12h12"/>`, className);
export const plusIcon = () => icon(html`<path d="M6 12h12M12 6v12"/>`);
export const arrowIcon = className => icon(html`<path d="M5 12h14M13 6l6 6-6 6"/>`, className);

export const star = filled => html`<svg class="${filled ? 'star' : 'star star--empty'}" viewBox="0 0 24 24"><path d="m12 2.8 2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8Z"/></svg>`;
