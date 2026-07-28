import type { LawPageContent, LegalPageContent } from '../types';

export const termsEn: LegalPageContent = {
  type: 'legal',
  meta: {
    title: 'Terms of Use — Avtoline',
    description: 'Terms, rights, and obligations for using the Avtoline platform.',
  },
  hero: {
    title: 'Terms of Use',
    subtitle: 'By using the platform you accept these terms.',
    lastUpdated: '2026-07-15',
  },
  sections: [
    {
      id: 'general',
      title: '1. General provisions',
      variant: 'section',
      paragraphs: [
        '1.1. This document sets the rules for using Avtoline (the "Platform").',
        '1.2. The following terms apply in this agreement:',
        '1.2.1. Platform — the avtoline.az website, mobile interfaces, and related software.',
        '1.2.2. Operator — the legal entity that operates the Platform.',
        '1.2.3. User — anyone who signs in or browses listings on the Platform.',
        '1.2.4. Seller — a user who posts a vehicle listing on the Platform.',
        '1.2.5. Dashboard — the user\'s personal area (listings, inquiries, settings).',
        '1.3. Use of the Platform is governed by the laws of Azerbaijan and this agreement.',
        '1.4. The service is a public offer; acceptance occurs through registration or SMS code verification.',
        '1.5. The Operator may amend this agreement; the updated version applies once published on the site.',
      ],
    },
    {
      id: 'accounts',
      title: '2. Accounts and authentication',
      variant: 'section',
      paragraphs: [
        '2.1. Sign in with your mobile number and SMS code. The same account lets you browse listings and post your own.',
        '2.2. One account per mobile number.',
        '2.3. Users are responsible for accurate information and account security.',
        '2.4. Sharing SMS codes or login credentials with third parties can lead to unauthorized access and loss of your account information.',
        '2.5. The Operator may restrict or close fake accounts, bots, and accounts that violate the rules.',
      ],
    },
    {
      id: 'listings',
      title: '3. Listings and content',
      variant: 'section',
      paragraphs: [
        '3.1. Sellers are fully responsible for listing accuracy, photo authenticity, and legality.',
        '3.2. Transactions between buyers and sellers are their responsibility; the Platform is not a party to the sale.',
        '3.3. Detailed posting rules are on the Rules page.',
        '3.4. The Operator may moderate, reject, or remove low-quality, misleading, or illegal listings.',
        // TEMP: AI marketing paused — restore with PUBLIC_AI_FEATURES_ENABLED
        // '3.5. Automated AI listing moderation helps enforce content rules; admin review may still apply.',
      ],
    },
    {
      id: 'prohibited',
      title: '4. Prohibited conduct',
      variant: 'section',
      paragraphs: [
        '4.1. Strictly forbidden: fraud and phishing; excessive inquiries and abuse of inquiry limits; unauthorized use of others\' photos or data; malware and attacks on the system; content that violates law or third-party rights.',
        '4.2. Redirecting users to off-platform payments in the Platform\'s name is prohibited.',
      ],
    },
    {
      id: 'liability',
      title: '5. Liability',
      variant: 'section',
      paragraphs: [
        '5.1. The Operator does not guarantee listing content, user communications, or third-party services.',
        '5.2. The Platform is provided "as is"; planned or unplanned outages may occur.',
        '5.3. Liability is limited to the extent permitted by law.',
      ],
    },
    {
      id: 'contact',
      title: '6. Contact',
      variant: 'section',
      paragraphs: [
        '6.1. Agreement questions: support.avtoline@gmail.com',
        '6.2. Privacy matters: support.avtoline@gmail.com (subject: Privacy)',
      ],
    },
  ],
};

export const privacyEn: LegalPageContent = {
  type: 'legal',
  meta: {
    title: 'Privacy Policy — Avtoline',
    description: 'How Avtoline collects, stores, and protects personal data.',
  },
  hero: {
    title: 'Privacy Policy',
    subtitle: 'An integral part of the Terms of Use',
    lastUpdated: '2026-07-15',
  },
  sections: [
    {
      id: 'intro',
      title: '1. General provisions',
      variant: 'section',
      paragraphs: [
        '1.1. This Privacy Policy is part of the Avtoline Terms of Use.',
        '1.2. It explains when personal data is collected, why it is used, and how it is protected.',
        '1.3. Request deletion or correction from your account profile (Personal info). Remove active listings first if any. For other questions, email support.avtoline@gmail.com.',
      ],
    },
    {
      id: 'collected',
      title: '2. Data we collect',
      variant: 'section',
      paragraphs: [
        '2.1. Account data: mobile number (SMS verification), optional email.',
        '2.2. Listing data: photos, video, specifications, price, city.',
        '2.3. Service data: IP address, browser type, session, language, cookies.',
        '2.4. Usage statistics: views, favorites, inquiries.',
      ],
    },
    {
      id: 'purpose',
      title: '3. Purposes of use',
      variant: 'section',
      paragraphs: [
        '3.1. Account creation and SMS code verification.',
        '3.2. Publishing listings, search display, and moderation.',
        '3.3. Delivering buyer–seller inquiries.',
        '3.4. Support, security monitoring, and platform improvement.',
        // TEMP: AI marketing paused — restore with PUBLIC_AI_FEATURES_ENABLED
        // '3.5. AI listing moderation with anonymized statistics.',
      ],
    },
    {
      id: 'sharing',
      title: '4. Sharing and retention',
      variant: 'section',
      paragraphs: [
        '4.1. Personal data is not sold or used for ad profiling.',
        '4.2. Limited sharing with essential providers (SMS, hosting, media storage).',
        '4.3. Data is kept while the account is active; deleted or anonymized on valid deletion requests.',
      ],
    },
    {
      id: 'rights',
      title: '5. Your rights',
      variant: 'section',
      paragraphs: [
        '5.1. You may request access, correction, or deletion of your data.',
        '5.2. See our Cookie Policy for cookie management.',
      ],
    },
    {
      id: 'changes',
      title: '6. Changes',
      variant: 'section',
      paragraphs: [
        '6.1. The Operator may update this policy; the current version is always published on this page.',
      ],
    },
  ],
};

export const postingRulesEn: LegalPageContent = {
  type: 'legal',
  meta: {
    title: 'Rules — Avtoline',
    description: 'Posting, media, pricing, and moderation rules on Avtoline.',
  },
  hero: {
    title: 'Rules',
    subtitle: 'Quality listings create a fair marketplace for everyone.',
    lastUpdated: '2026-07-15',
  },
  sections: [
    {
      id: 'general-rules',
      title: 'General principles',
      variant: 'group',
      paragraphs: [
        'On Avtoline every listing must meet the same quality standards. Violations may lead to rejection, removal, or account restrictions. Read this page before posting.',
      ],
    },
    {
      id: 'placement',
      title: '1. Posting and limits',
      variant: 'section',
      paragraphs: [
        '1.1. Core features are free. Account limits are listed below.',
        '1.2. Each account may create up to 5 new listings per hour and up to 10 per day.',
        '1.3. At most 5 listings may be pending review at the same time. If you hit the limit, wait until current listings are reviewed.',
        // TEMP: showroom / dealer tiers paused
        // '1.2. Regular dealer: 5 active listings, 3 new per day, 30-day duration.',
        // TEMP: showroom program paused — restore with PUBLIC_SHOWROOM_PROGRAM_ENABLED
        // '1.3. Verified salon: 50 active listings, 10 new per day, 90-day duration.',
        '1.4. Multiple active listings for the same car are not allowed.',
        '1.5. Sold or unavailable cars must not remain active.',
        '1.6. Replacing listing content with a completely different car is prohibited — create a new listing.',
      ],
    },
    {
      id: 'photos',
      title: '2. Photos',
      variant: 'section',
      paragraphs: [
        '2.1. At least 3 photos are required: front, rear, and interior (interior optional for damaged cars, but the overall minimum remains 3).',
        '2.2. Maximum 25 photos.',
        '2.3. Photos must be of your real car; clear, focused, and well lit.',
        '2.4. Prohibited: screenshots, frames, watermarks, copies from other sites, or heavily edited images.',
        // TEMP: showroom / AI marketing paused
        // '2.2. Maximum: regular dealer — 10 photos; verified salon — 20.',
        // '2.4. … AI-generated …',
        '2.5. Stickers or emojis hiding license plates or people are prohibited.',
        '2.6. No ads, mobile numbers, or other platform logos in photos.',
        '2.7. Disclose accidents or serious defects clearly in the listing.',
      ],
    },
    {
      id: 'video',
      title: '3. Video',
      variant: 'section',
      paragraphs: [
        '3.1. Video is optional. Each listing may include at most one video.',
        // TEMP: showroom program paused
        // '3.1. Video recommended: regular dealer — 1; verified salon — 2.',
        '3.2. Video must show the real car; no ad overlays or third-party logos.',
      ],
    },
    {
      id: 'price',
      title: '4. Price',
      variant: 'section',
      paragraphs: [
        '4.1. The price field must show the full sale price.',
        '4.2. Price must be the full sale price — deposit-only or misleading amounts are forbidden.',
      ],
    },
    {
      id: 'description',
      title: '5. Description and accuracy',
      variant: 'section',
      paragraphs: [
        '5.1. Make, model, year, mileage, fuel, transmission, and other fields must be correct.',
        '5.2. No offensive language, ads, or direct contact numbers in the description.',
        '5.3. Description must match the form fields.',
      ],
    },
    {
      id: 'moderation',
      title: '6. Moderation',
      variant: 'section',
      paragraphs: [
        '6.1. All listings are reviewed. Listings that do not comply with the rules on this page are not published.',
        '6.2. Rejection reasons appear in the dashboard; you may fix and resubmit.',
        '6.3. Repeat violations may lead to restrictions or account closure.',
      ],
    },
    {
      id: 'restrictions',
      title: '7. Account restrictions',
      variant: 'section',
      paragraphs: [
        '7.1. Disrespect toward moderators, fake pricing, stolen photos, or systematic violations may lead to blocking.',
        '7.2. Appeals: support.avtoline@gmail.com',
      ],
    },
    {
      id: 'support',
      title: '8. Support',
      variant: 'section',
      paragraphs: [
        '8.1. Support and moderation: support.avtoline@gmail.com (business days, 09:00–18:00 UTC+4).',
        '8.2. Include the listing number or your mobile number in your message.',
      ],
    },
  ],
  footnotes: [
    'Listings may be removed without prior notice if rules are violated.',
    'Avtoline rules are updated periodically; the current version is always on this page.',
  ],
};

export const lawEn: LawPageContent = {
  type: 'law',
  meta: {
    title: 'Useful legislation — Avtoline',
    description: 'Official links to traffic and related legislation in Azerbaijan.',
  },
  hero: {
    title: 'Useful legislation',
    subtitle: 'For reference only — always check the official source.',
  },
  links: [
    { label: 'Law on road traffic of the Republic of Azerbaijan', href: 'https://e-qanun.az/framework/3423' },
    { label: 'Code of Administrative Offences of the Republic of Azerbaijan', href: 'https://e-qanun.az/framework/32184' },
    {
      label: 'Transport services — official government portal',
      href: 'https://www.e-gov.az/az/services',
      description: 'Registration, fines, and other public services.',
    },
  ],
};

export const orderRecommendationsEn: LegalPageContent = {
  type: 'legal',
  meta: {
    title: 'Remote & pre-order buying tips — Avtoline',
    description: 'Buyer tips for cars not in stock, imported, or ordered remotely.',
  },
  hero: {
    title: 'Remote & pre-order buying tips',
    subtitle: 'Take extra care when you cannot inspect the car in person first.',
  },
  sections: [
    {
      id: 'intro',
      title: 'When this applies',
      variant: 'group',
      paragraphs: [
        'These tips apply to cars not in stock, ordered for import, or purchased from another city. Avtoline helps you connect; contract and payment are directly between buyer and seller.',
      ],
    },
    {
      id: 'seller',
      title: '1. Verify the seller',
      variant: 'section',
      paragraphs: [
        '1.1. Check the seller\'s contact details and chat history.',
        '1.2. Verify the seller or company identity yourself.',
        '1.3. Ask in writing what the price includes (customs, delivery, registration).',
      ],
    },
    {
      id: 'contract',
      title: '2. Contract',
      variant: 'section',
      paragraphs: [
        '2.1. Sign a written contract before any advance payment.',
        '2.2. Delivery time, configuration, color, and refund terms must be in the contract.',
        '2.3. Pay only to the seller\'s official bank details.',
      ],
    },
    {
      id: 'delivery',
      title: '3. On delivery',
      variant: 'section',
      paragraphs: [
        '3.1. Check VIN, configuration, color, and documents when you take delivery.',
        '3.2. Record any mismatch on the handover document before signing.',
        '3.3. Test drive or independent inspection when possible.',
      ],
    },
  ],
};
