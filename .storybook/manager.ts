import { addons } from 'storybook/manager-api';
import { create } from 'storybook/theming/create';
import MitoUITheme from './MitoUITheme';

const mitoBrandSvg = `data:image/svg+xml;utf8,${encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 176 48" width="176" height="48">
    <g transform="translate(26, 24) scale(0.095)">
      <path
        fill="#800020"
        transform="translate(22, 22)"
        d="M120,-157.6C152.7,-141.5,174.3,-102.6,194.8,-58.8C215.3,-14.9,234.6,33.8,228.4,80.8C222.2,127.8,190.4,173.1,148.1,184C105.8,195,52.9,171.5,-2.4,174.8C-57.8,178.2,-115.6,208.4,-137.5,190.9C-159.3,173.3,-145.3,108,-153,56.3C-160.7,4.6,-190.2,-33.4,-178.3,-54.2C-166.4,-75.1,-113.2,-78.8,-76.6,-93.6C-40,-108.3,-20,-134.2,11.9,-150.5C43.7,-166.8,87.4,-173.6,120,-157.6Z"
      />
      <path
        fill="#000000"
        d="M120,-157.6C152.7,-141.5,174.3,-102.6,194.8,-58.8C215.3,-14.9,234.6,33.8,228.4,80.8C222.2,127.8,190.4,173.1,148.1,184C105.8,195,52.9,171.5,-2.4,174.8C-57.8,178.2,-115.6,208.4,-137.5,190.9C-159.3,173.3,-145.3,108,-153,56.3C-160.7,4.6,-190.2,-33.4,-178.3,-54.2C-166.4,-75.1,-113.2,-78.8,-76.6,-93.6C-40,-108.3,-20,-134.2,11.9,-150.5C43.7,-166.8,87.4,-173.6,120,-157.6Z"
      />
    </g>
    <text
      x="56"
      y="32"
      font-family="Mozilla Headline, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
      font-weight="800"
      font-size="24"
      letter-spacing="-0.5"
      fill="#000000"
    >
      MITO <tspan fill="#800020">UI</tspan>
    </text>
  </svg>
`)}`;

const mitoManagerTheme = create({
  ...MitoUITheme,
  base: 'light',

  brandTitle: 'Mito UI • Component Library & AI Context Server',
  brandUrl: '/?path=/docs/introduction--docs',
  brandImage: mitoBrandSvg,
  brandTarget: '_self',

  colorPrimary: '#800020',
  colorSecondary: '#000000',

  appBg: '#fcfbfb',
  appContentBg: '#ffffff',
  appPreviewBg: '#ffffff',
  appBorderColor: 'rgba(0, 0, 0, 0.14)',
  appBorderRadius: 10,

  fontBase: '"Quicksand", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  fontCode: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',

  textColor: '#000000',
  textInverseColor: '#ffffff',
  textMutedColor: '#4a4a52',
  barTextColor: '#4a4a52',
  barHoverColor: '#800020',
  barSelectedColor: '#800020',
  barBg: '#ffffff',

  inputBg: '#ffffff',
  inputBorder: 'rgba(0, 0, 0, 0.2)',
  inputTextColor: '#000000',
  inputBorderRadius: 7,
});

addons.setConfig({
  theme: mitoManagerTheme,
  sidebar: {
    showRoots: true,
  },
});

const FAVICON_DARK_SCHEME = '/me-dev-logo-white.png?v=2';  
const FAVICON_LIGHT_SCHEME = '/me-dev-logo-black.png?v=2'; 

const syncAdaptiveFavicon = (isDarkScheme: boolean) => {
  if (typeof document === 'undefined') return;

  document.querySelectorAll('link[rel*="icon"]').forEach((icon) => icon.remove());

  const activeIcon = document.createElement('link');
  activeIcon.rel = 'icon';
  activeIcon.type = 'image/png';
  activeIcon.href = isDarkScheme ? FAVICON_DARK_SCHEME : FAVICON_LIGHT_SCHEME;

  document.head.appendChild(activeIcon);
};

if (typeof window !== 'undefined') {
  const darkSchemeQuery = window.matchMedia('(prefers-color-scheme: dark)');

  const initFavicon = () => syncAdaptiveFavicon(darkSchemeQuery.matches);

  if (document.readyState === 'complete') {
    initFavicon();
  } else {
    window.addEventListener('load', initFavicon, { once: true });
  }

  darkSchemeQuery.addEventListener('change', (event) => {
    syncAdaptiveFavicon(event.matches);
  });
}