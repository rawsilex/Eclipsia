export type SetupDeviceId =
  | 'android-mobile'
  | 'android-tv'
  | 'ios'
  | 'windows'
  | 'linux'
  | 'webos'
  | 'tizen';

export interface SetupActionLink {
  label: string;
  sublabel?: string;
  href: string;
  primary?: boolean;
}

export interface SetupStepItem {
  id: string;
  title: string;
  summary: string;
  bullets?: readonly string[];
  pathCrumbs?: readonly string[];
  codeSnippet?: string;
  links?: readonly SetupActionLink[];
  note?: string;
  kind?: 'standard' | 'tmdb' | 'push';
}

export interface SetupMethod {
  id: string;
  label: string;
  tag?: string;
  description: string;
  steps: readonly SetupStepItem[];
}

export interface SetupTroubleshootItem {
  question: string;
  answer: string;
}

export interface SetupDeviceGuide {
  id: SetupDeviceId;
  label: string;
  subtitle: string;
  intro: string;
  methods: readonly SetupMethod[];
  troubleshooting: readonly SetupTroubleshootItem[];
  wikiUrl?: string;
}

export const TMDB_SETUP_STEP: SetupStepItem = {
  id: 'tmdb-key',
  title: 'Add your free TMDB API key',
  summary:
    'Nuvio needs a free TMDB API key to match movie and show metadata cleanly so Eclipsia plugins can find streams reliably.',
  pathCrumbs: ['Nuvio', 'Settings', 'Integrations', 'TMDB Enrichment'],
  bullets: [
    'Create a free account at themoviedb.org and open Settings → API to request a Developer key (takes about 1 minute).',
    'Copy your API Key (v3 auth) and paste it into Nuvio under Settings → Integrations → TMDB Enrichment.',
    'Turn on TMDB Enrichment and restart Nuvio once if streams do not appear immediately.',
  ],
  links: [
    {
      label: 'Get a free TMDB API key',
      sublabel: 'themoviedb.org',
      href: 'https://www.themoviedb.org/settings/api',
    },
  ],
  kind: 'tmdb',
};

export const PUSH_ECLIPSIA_STEP: SetupStepItem = {
  id: 'push-eclipsia',
  title: 'Send Eclipsia straight to Nuvio',
  summary:
    'Sign in or create your free Nuvio account right here to push Eclipsia directly into your profile — or copy your link to paste manually.',
  kind: 'push',
};

const ANDROID_TV_SIGNIN_STEP: SetupStepItem = {
  id: 'tv-signin',
  title: 'Sign in on your TV',
  summary:
    'Open Nuvio on your Android TV or Fire TV and sign in with the same Nuvio account — your Eclipsia lineup syncs over automatically.',
  pathCrumbs: ['Nuvio TV', 'Settings', 'Account', 'Sign In'],
  note: 'Using the same Nuvio account keeps your plugins, watch history, and custom Eclipsia updates synced across phone and TV.',
};

export const SETUP_DEVICES: readonly SetupDeviceGuide[] = [
  {
    id: 'android-mobile',
    label: 'Android Mobile',
    subtitle: 'Phones & tablets',
    intro:
      'Download the official Nuvio Android APK directly from GitHub, install it, and connect Eclipsia.',
    methods: [
      {
        id: 'direct-apk',
        label: 'Direct GitHub APK',
        tag: 'Recommended',
        description: 'Grab the official signed release directly — includes built-in auto-updates.',
        steps: [
          {
            id: 'download-apk',
            title: 'Download Nuvio for Android',
            summary:
              'Tap below to download the official Nuvio Mobile APK straight from NuvioMedia on GitHub.',
            links: [
              {
                label: 'Download Android APK',
                sublabel: 'GitHub Releases · arm64',
                href: 'https://github.com/NuvioMedia/NuvioMobile/releases/latest/download/androidApp-full-arm64-v8a-release.apk',
                primary: true,
              },
              {
                label: 'All Android releases',
                sublabel: 'Universal & older builds',
                href: 'https://github.com/NuvioMedia/NuvioMobile/releases/latest',
              },
            ],
            note: 'If your phone is an older 32-bit device, open All Android releases and pick the universal APK.',
          },
          {
            id: 'allow-unknown',
            title: 'Allow installs from your browser',
            summary: 'Android asks once before installing apps downloaded outside the Play Store.',
            pathCrumbs: ['Settings', 'Apps', 'Install Unknown Apps'],
            bullets: [
              'Pick your browser or file manager and enable Allow from this source.',
              'Open the downloaded APK file and tap Install.',
              'When Nuvio opens for the first time, allow its update permission so future Nuvio updates install automatically.',
            ],
          },
          TMDB_SETUP_STEP,
          PUSH_ECLIPSIA_STEP,
        ],
      },
    ],
    troubleshooting: [
      {
        question: '"Blocked by Play Protect" warning',
        answer:
          'This appears because Nuvio is distributed directly on GitHub instead of the Play Store. Tap More details → Install anyway.',
      },
      {
        question: '"App not installed" error',
        answer:
          'Check that you have enough free storage and downloaded the NuvioMobile APK (not the Android TV APK).',
      },
      {
        question: 'No streams showing up after adding Eclipsia',
        answer:
          'Open Nuvio Settings → Integrations → TMDB Enrichment and confirm your free TMDB API key is saved and enabled.',
      },
    ],
  },
  {
    id: 'android-tv',
    label: 'Android TV',
    subtitle: 'Google TV, Shield & Fire TV',
    intro:
      'Sideload Nuvio TV wirelessly from your phone with LocalSend — no USB sticks, no typing long URLs with a remote.',
    methods: [
      {
        id: 'localsend',
        label: 'Send from phone (LocalSend)',
        tag: 'Easiest',
        description:
          'Transfer the Nuvio TV APK over Wi-Fi in seconds using free, open-source LocalSend.',
        steps: [
          {
            id: 'tv-localsend',
            title: 'Install LocalSend on phone & TV',
            summary:
              'Install LocalSend on both your phone and your TV (from the TV Play Store or Downloader on Fire TV).',
            pathCrumbs: ['TV Settings', 'Apps', 'Security & Restrictions', 'Unknown sources'],
            bullets: [
              'Enable Unknown sources for LocalSend on your TV (one-time step — Nuvio updates itself after this).',
              'Make sure both your phone and TV are connected to the same Wi-Fi network.',
            ],
            links: [
              {
                label: 'LocalSend on Google Play',
                href: 'https://play.google.com/store/apps/details?id=org.localsend.localsend_app',
              },
              {
                label: 'LocalSend on App Store',
                href: 'https://apps.apple.com/us/app/localsend/id1661733229',
              },
            ],
          },
          {
            id: 'tv-download',
            title: 'Download & send the Nuvio TV APK',
            summary:
              'Download the universal Nuvio TV APK onto your phone, then send it to your TV via LocalSend and tap Install.',
            links: [
              {
                label: 'Download Nuvio TV APK',
                sublabel: 'GitHub Releases · Universal',
                href: 'https://github.com/NuvioMedia/NuvioTV/releases/latest/download/app-full-universal-release.apk',
                primary: true,
              },
              {
                label: 'All Nuvio TV releases',
                href: 'https://github.com/NuvioMedia/NuvioTV/releases/latest',
              },
            ],
            note: 'After installing, switch Unknown sources off for LocalSend and on for Nuvio so Nuvio can update itself.',
          },
          TMDB_SETUP_STEP,
          PUSH_ECLIPSIA_STEP,
          ANDROID_TV_SIGNIN_STEP,
        ],
      },
    ],
    troubleshooting: [
      {
        question: 'My phone cannot find my TV in LocalSend',
        answer:
          'Confirm both devices are on the exact same Wi-Fi network (not Guest Wi-Fi) and that LocalSend is open on the Receive tab on your TV.',
      },
      {
        question: 'I prefer not to use a Nuvio account on TV',
        answer:
          'Generate your Eclipsia link in the Builder, then open TV QR to scan the code with your phone or TV remote app.',
      },
    ],
  },
  {
    id: 'ios',
    label: 'iOS',
    subtitle: 'iPhone & iPad',
    intro:
      'Apple requires sideloading Nuvio to support community plugins. SideStore is the easiest long-term choice because it refreshes automatically without a computer.',
    methods: [
      {
        id: 'sidestore',
        label: 'SideStore',
        tag: 'Recommended',
        description:
          'Set up once with a PC/Mac — afterwards it refreshes Nuvio right on your iPhone over Wi-Fi.',
        steps: [
          {
            id: 'ios-sidestore-install',
            title: 'Install SideStore & download Nuvio IPA',
            summary:
              'Follow SideStore’s quick setup if you do not have it yet, then grab the latest Nuvio iOS .ipa file in Safari.',
            links: [
              {
                label: 'Download Nuvio iOS IPA',
                sublabel: 'GitHub Releases',
                href: 'https://github.com/NuvioMedia/NuvioMobile/releases/latest',
                primary: true,
              },
              {
                label: 'SideStore setup guide',
                sublabel: 'sidestore.io',
                href: 'https://sidestore.io/',
              },
            ],
          },
          {
            id: 'ios-sidestore-load',
            title: 'Install Nuvio inside SideStore',
            summary:
              'Open SideStore on your iPhone, go to My Apps, tap the + button, and choose the Nuvio .ipa file you downloaded.',
            pathCrumbs: ['iPhone Settings', 'General', 'VPN & Device Management', 'Trust'],
            note: 'Tip: Pick the "iOS Safe" preset in our Builder so incompatible plugins are automatically hidden on iPhone & iPad.',
          },
          TMDB_SETUP_STEP,
          PUSH_ECLIPSIA_STEP,
        ],
      },
      {
        id: 'sideloadly',
        label: 'Sideloadly / AltStore',
        description: 'Classic PC or Mac sideloading if you already use Sideloadly or AltStore.',
        steps: [
          {
            id: 'ios-alt-ipa',
            title: 'Download the Nuvio iOS IPA',
            summary:
              'Grab the latest .ipa from GitHub, drag it into Sideloadly (or open via AltStore → My Apps → +), and trust your Apple ID in Settings.',
            links: [
              {
                label: 'Download Nuvio iOS IPA',
                sublabel: 'GitHub Releases',
                href: 'https://github.com/NuvioMedia/NuvioMobile/releases/latest',
                primary: true,
              },
              {
                label: 'Nuvio official site',
                sublabel: 'nuvio.tv',
                href: 'https://nuvio.tv',
              },
            ],
          },
          TMDB_SETUP_STEP,
          PUSH_ECLIPSIA_STEP,
        ],
      },
    ],
    troubleshooting: [
      {
        question: 'Why does the App Store build not show plugins?',
        answer:
          'App Store rules restrict third-party plugin loading. Use the sideloaded GitHub IPA build so Eclipsia plugins work cleanly.',
      },
      {
        question: 'Some sources say "No iOS" in Eclipsia',
        answer:
          'Turn on Hide Non-iOS (or pick the iOS Safe preset) in the Builder so only verified iPhone & iPad sources are included.',
      },
    ],
  },
  {
    id: 'windows',
    label: 'Windows',
    subtitle: 'Windows 10 & 11',
    intro: 'Install Nuvio Desktop in under a minute using the official Windows installer.',
    methods: [
      {
        id: 'windows-msi',
        label: 'Windows Installer (.msi / .exe)',
        tag: 'Recommended',
        description: 'Official desktop build from NuvioMedia on GitHub.',
        steps: [
          {
            id: 'win-download',
            title: 'Download & install Nuvio Desktop',
            summary:
              'Download the latest Windows installer from NuvioDesktop on GitHub and run it.',
            links: [
              {
                label: 'Download for Windows',
                sublabel: 'GitHub Releases',
                href: 'https://github.com/NuvioMedia/NuvioDesktop/releases/latest',
                primary: true,
              },
            ],
            note: 'If Windows SmartScreen appears on an unsigned build, click More info → Run anyway.',
          },
          TMDB_SETUP_STEP,
          PUSH_ECLIPSIA_STEP,
        ],
      },
    ],
    troubleshooting: [
      {
        question: 'Windows SmartScreen says "Windows protected your PC"',
        answer:
          'Open-source releases without a paid EV code-signing certificate trigger SmartScreen. Click More info → Run anyway.',
      },
    ],
  },
  {
    id: 'linux',
    label: 'Linux',
    subtitle: 'AppImage, Flatpak & DEB',
    intro: 'Choose the package format that fits your Linux distribution.',
    methods: [
      {
        id: 'flatpak',
        label: 'Flatpak',
        tag: 'Recommended',
        description: 'Works cleanly across Ubuntu, Fedora, Arch, SteamOS, and most distros.',
        steps: [
          {
            id: 'linux-flatpak',
            title: 'Download & install the Flatpak bundle',
            summary:
              'Download the .flatpak file from NuvioDesktop on GitHub, then install it in your terminal:',
            codeSnippet: 'flatpak install --user ./Nuvio-*.flatpak',
            links: [
              {
                label: 'Download Linux Flatpak',
                sublabel: 'GitHub Releases',
                href: 'https://github.com/NuvioMedia/NuvioDesktop/releases/latest',
                primary: true,
              },
            ],
          },
          TMDB_SETUP_STEP,
          PUSH_ECLIPSIA_STEP,
        ],
      },
      {
        id: 'native-pkg',
        label: 'DEB / RPM / AppImage',
        description: 'Native packages for Debian/Ubuntu, Fedora/openSUSE, or portable AppImage.',
        steps: [
          {
            id: 'linux-pkg',
            title: 'Install your distro package',
            summary: 'Download the .deb, .rpm, or .AppImage asset from NuvioDesktop Releases:',
            codeSnippet:
              '# Debian / Ubuntu\nsudo apt install ./Nuvio-*.deb\n\n# AppImage\nchmod +x Nuvio-*.AppImage && ./Nuvio-*.AppImage',
            links: [
              {
                label: 'Download Linux Releases',
                sublabel: 'GitHub Releases',
                href: 'https://github.com/NuvioMedia/NuvioDesktop/releases/latest',
                primary: true,
              },
            ],
          },
          TMDB_SETUP_STEP,
          PUSH_ECLIPSIA_STEP,
        ],
      },
    ],
    troubleshooting: [
      {
        question: 'AppImage will not open on Ubuntu 24.04+',
        answer:
          'Install libfuse2t64 (sudo apt install libfuse2t64) or use the Flatpak / .deb build instead.',
      },
    ],
  },
  {
    id: 'webos',
    label: 'LG webOS',
    subtitle: 'LG Smart TVs',
    intro:
      'Install Nuvio Smart TV on LG webOS using Homebrew Channel or webOS Dev Manager, then push Eclipsia straight from your phone.',
    wikiUrl: 'https://nuvio.wiki/installation/webos',
    methods: [
      {
        id: 'webos-guide',
        label: 'LG webOS Install',
        tag: 'Smart TV',
        description: 'Uses the official NuvioTVSmart release and Nuvio account sync.',
        steps: [
          {
            id: 'webos-install',
            title: 'Install Nuvio on LG webOS',
            summary:
              'Grab the latest LG webOS package from NuvioTVSmart and follow the official Nuvio Wiki walkthrough for webOS Dev Manager.',
            links: [
              {
                label: 'Open webOS Wiki Guide',
                sublabel: 'nuvio.wiki',
                href: 'https://nuvio.wiki/installation/webos',
                primary: true,
              },
              {
                label: 'NuvioTVSmart Releases',
                sublabel: 'GitHub Releases',
                href: 'https://github.com/NuvioMedia/NuvioTVSmart/releases/latest',
              },
            ],
          },
          TMDB_SETUP_STEP,
          PUSH_ECLIPSIA_STEP,
        ],
      },
    ],
    troubleshooting: [
      {
        question: 'How do I avoid typing URLs with an LG Magic Remote?',
        answer:
          'Push Eclipsia directly to your Nuvio account in the final step here, then simply sign in once on your LG TV.',
      },
    ],
  },
  {
    id: 'tizen',
    label: 'Samsung Tizen',
    subtitle: 'Samsung Smart TVs',
    intro:
      'Install Nuvio Smart TV on Samsung Tizen using the official NuvioTVSmart package, then sync Eclipsia via your Nuvio account.',
    wikiUrl: 'https://nuvio.wiki/installation/tizen',
    methods: [
      {
        id: 'tizen-guide',
        label: 'Samsung Tizen Install',
        tag: 'Smart TV',
        description: 'Uses the official NuvioTVSmart package with zero remote URL typing.',
        steps: [
          {
            id: 'tizen-install',
            title: 'Install Nuvio on Samsung Tizen',
            summary:
              'Follow the official Nuvio Wiki walkthrough to sideload the NuvioTVSmart package onto your Samsung TV.',
            links: [
              {
                label: 'Open Tizen Wiki Guide',
                sublabel: 'nuvio.wiki',
                href: 'https://nuvio.wiki/installation/tizen',
                primary: true,
              },
              {
                label: 'NuvioTVSmart Releases',
                sublabel: 'GitHub Releases',
                href: 'https://github.com/NuvioMedia/NuvioTVSmart/releases/latest',
              },
            ],
          },
          TMDB_SETUP_STEP,
          PUSH_ECLIPSIA_STEP,
        ],
      },
    ],
    troubleshooting: [
      {
        question: 'Tip for Samsung TV performance',
        answer:
          'Build a lean lineup (like Fast Minimal or Recommended) in the Builder before pushing so streams load rapidly on TV hardware.',
      },
    ],
  },
];
