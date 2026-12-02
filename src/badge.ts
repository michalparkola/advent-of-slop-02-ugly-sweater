// <advent-badge day="1" name="Living fishtank">: the label in the top right corner, "Advent of AI Slop [Day 1]
// Living fishtank". Its first part links to the calendar, the rest to the door of the day this was made for.
// It draws itself in a shadow root, so its styles and the page's never touch.
const site = 'https://advent-of-slop.quesma.com';

const css = `
  nav { display:flex; flex-wrap:wrap; justify-content:flex-end; gap:.3em .85em; font: .83rem/1.35 Georgia,serif; }
  a { color:#e4cda9; text-decoration:none; }
  a + a { border-left:1px solid #977b55; padding-left:.85em; }
  a:hover, a:focus-visible { color:white; text-decoration:underline; }
  @media(max-width:520px){ nav {font-size:.77rem} }
`;

const link = (href: string, text: string): HTMLAnchorElement => {
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.textContent = text;
  return anchor;
};

class AdventBadge extends HTMLElement {
  connectedCallback(): void {
    const day = Number(this.getAttribute('day'));
    if (!Number.isInteger(day) || day < 1 || day > 24) {
      throw new Error(`<advent-badge> needs day="1" to day="24", got ${this.getAttribute('day')}`);
    }
    const name = this.getAttribute('name');
    if (name === null || name.trim() === '') {
      throw new Error('<advent-badge> needs name="...", the title of its day, such as name="Living fishtank"');
    }
    const style = document.createElement('style');
    style.textContent = css;
    const label = document.createElement('nav');
    label.append(link(`${site}/`, 'Advent of AI Slop'), link(`${site}/day/${day}/`, `Day ${day} · ${name}`));
    this.attachShadow({ mode: 'open' }).append(style, label);
  }
}

customElements.define('advent-badge', AdventBadge);
