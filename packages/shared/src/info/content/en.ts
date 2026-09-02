import type { InfoPageContentMap } from '../types';
import { lawEn, orderRecommendationsEn, postingRulesEn, privacyEn, termsEn } from './en-legal-pages';

const en: InfoPageContentMap = {
  about: {
    type: 'about',
    meta: {
      title: 'About — Avtoline',
      description:
        'Avtoline is Azerbaijan\'s modern car marketplace. Video listings, moderation, and transparent buying.',
    },
    hero: {
      title: 'About us',
      subtitle: 'We make car buying and selling more transparent, safer, and easier.',
    },
    mission: {
      title: 'Our mission',
      paragraphs: [
        'Avtoline connects buyers and sellers across Azerbaijan. We raise marketplace standards through trusted data and quality listings.',
        'The platform is built for private sellers and buyers — with listing moderation, video listings, and convenient filters.',
        // TEMP: AI / salon marketing paused
        // '…smart filters…',
        // '…verified showrooms…',
      ],
    },
    values: [
      { title: 'Transparency', description: 'Clear pricing and VIN data help you decide with confidence.' },
      { title: 'Safety', description: 'SMS code verification, listing rules, and buyer safety guides protect our community.' },
      { title: 'Quality', description: 'Moderation and media standards reduce misleading or low-quality listings.' },
      // TEMP: AI marketing paused — restore with PUBLIC_AI_FEATURES_ENABLED
      // { title: 'Innovation', description: 'Automated AI moderation keeps unethical and off-platform content off the marketplace.' },
    ],
  },

  contact: {
    type: 'contact',
    meta: {
      title: 'Contact — Avtoline',
      description: 'Reach the Avtoline support team for moderation and general questions.',
    },
    hero: {
      title: 'Contact us',
      subtitle: '',
    },
    channels: [
      { id: 'email', label: 'Email', value: 'support@avtoline.az', href: 'mailto:support@avtoline.az', hint: 'General questions and support' },
      { id: 'hours', label: 'Business hours', value: 'Mon – Fri, 09:00 – 18:00' },
    ],
    topicsTitle: 'Popular topics',
    topics: [
      { label: 'FAQ', href: '/komek/tez-tez-verilen-suallar' },
      { label: 'Rules', href: '/sehifeler/qaydalar' },
      { label: 'Buyer safety', href: '/komek/alici-tehlukesizliyi' },
      { label: 'Privacy policy', href: '/sehifeler/mexfilik' },
    ],
    responseNote: '',
  },

  faq: {
    type: 'faq',
    meta: {
      title: 'FAQ — Avtoline',
      description: 'Frequently asked questions about accounts, listings, and safety on Avtoline.',
    },
    hero: { title: 'Frequently asked questions', subtitle: 'Can\'t find an answer? Contact us.' },
    categories: [
      {
        id: 'buyers',
        title: 'For buyers',
        items: [
          { id: 'search', question: 'Is browsing free?', answer: 'Yes. Browsing and filtering are free.' },
          { id: 'favorites', question: 'How do I save listings?', answer: 'Tap the heart icon on a listing card. Without signing in, saved listings stay in this browser; when you sign in with your mobile number, they move to your account and sync across devices. Up to 50 listings.' },
          { id: 'inquiry', question: 'How do I contact a seller?', answer: 'Use the “Call” or “WhatsApp” button on the listing page. WhatsApp opens a prepared message containing the vehicle name and listing link.' },
          { id: 'otp', question: 'Why is an SMS code required?', answer: 'A one-time SMS code verifies real users and reduces fake requests. Your number is not shared with third parties.' },
        ],
      },
      {
        id: 'sellers',
        title: 'For sellers',
        items: [
          { id: 'post-free', question: 'Is posting free?', answer: 'Yes. All core features are free. Limits apply: up to 5 new listings per hour, 10 per day, and at most 5 pending review at once.' },
          { id: 'limits', question: 'How many listings can I post?', answer: 'Up to 5 new listings per hour and 10 per day. At most 5 listings may await moderation at the same time. If you hit a limit, try again later or wait for review. See the Rules page for details.' },
          { id: 'moderation', question: 'Why was my listing rejected?', answer: 'Usually due to poor photos, inaccurate data, or prohibited content. Check the reason in your dashboard and resubmit.' },
        ],
      },
      {
        id: 'business',
        title: 'For showrooms and importers',
        items: [
          { id: 'business-apply', question: 'How do I apply for a business account?', answer: 'Sign in and open Account → Business. Choose “Showroom” or “Importer”, then submit your company details and the required documents. You can track the application from the same section.' },
          { id: 'business-types', question: 'What is the difference between Showroom and Importer accounts?', answer: 'A Showroom account is for businesses with a physical sales location and showroom profile. An Importer account is for businesses bringing vehicles to order; listings for approved makes are marked “By order”.' },
          { id: 'business-cost', question: 'Is a business application paid?', answer: 'No. Applying and business verification are free. For business questions, email businesses@avtoline.az.' },
        ],
      },
      {
        id: 'account',
        title: 'Account & privacy',
        items: [
          { id: 'one-phone', question: 'How many accounts per mobile number?', answer: 'One account per mobile number. The same account lets you browse listings and publish your own. This keeps the platform trustworthy and secure.' },
          { id: 'delete', question: 'Can I delete my account?', answer: 'Yes. Delete it from Personal info in your profile. If you have any in-progress activity (for example, an active listing or one under review), finish that first. Once everything is complete, you can delete your account.' },
          { id: 'data', question: 'What data do you collect?', answer: 'Phone, listing content, and usage stats. See Privacy Policy for details.' },
        ],
      },
    ],
  },

  terms: termsEn,

  privacy: privacyEn,

  cookies: {
    type: 'legal',
    meta: { title: 'Cookie Policy — Avtoline', description: 'Cookies used on Avtoline, their purpose, and how to manage them.' },
    hero: { title: 'Cookie Policy', subtitle: 'What cookies we use and why.', lastUpdated: '2026-07-01' },
    sections: [
      { id: 'what', title: '1. What are cookies?', paragraphs: ['Small text files stored in your browser to run the site, remember language, and support security.'] },
      { id: 'essential', title: '2. Essential cookies', paragraphs: ['Required for the platform:'], bullets: ['Sign-in session', 'Language preference (az / en / ru)', 'Account and form security'] },
      { id: 'analytics', title: '3. Analytics', paragraphs: ['Aggregate usage stats may be collected to improve the product. We do not sell data for ad profiling.'] },
      { id: 'manage', title: '4. Managing cookies', paragraphs: ['You can block or delete cookies in browser settings. Disabling essential cookies may break sign-in and other features.'] },
      { id: 'contact', title: '5. Contact', paragraphs: ['Questions: support@avtoline.az'] },
    ],
  },

  safety: {
    type: 'legal',
    meta: { title: 'Buyer Safety — Avtoline', description: 'Tips for safe car buying: payments, documents, and scam warning signs.' },
    hero: { title: 'Buyer safety', subtitle: 'Practical tips for in-person inspection and local purchases.' },
    sections: [
      { id: 'basics', title: '1. Basics', paragraphs: ['Avtoline helps you connect; transactions are between buyer and seller.'], bullets: [
        'Inspect the car in person',
        // TEMP: AI marketing paused — restore with PUBLIC_AI_FEATURES_ENABLED
        // 'Compare market price (see AI price badge)',
        'Compare the asking price with similar listings',
        'Be wary of unusually low prices',
      ] },
      { id: 'payment', title: '2. Payments', paragraphs: ['To avoid fraud:'], bullets: ['Never pay before seeing the car and documents', 'Avoid unknown transfer requests or "reservation" fees', 'Request official sale contract and invoice', 'Verify identity for cash payments'] },
      { id: 'documents', title: '3. Documents', paragraphs: ['Before buying check:'], bullets: ['Registration certificate — VIN match', 'Ownership matches seller', 'Liens, damage, or legal issues', 'VIN history when available'] },
      { id: 'scams', title: '4. Scam signals', paragraphs: ['Watch for:'], bullets: ['Urgent payment or deposit demands', 'Low-quality or copied photos', 'Seller avoids meeting', 'Price far below market without explanation'] },
      { id: 'report', title: '5. Report abuse', paragraphs: ['For suspicious listings, email complaints@avtoline.az with the listing URL and a short description (subject: “Report”). We review reports as quickly as possible.'] },
    ],
  },

  'posting-rules': postingRulesEn,

  'dealers-help': {
    type: 'legal',
    meta: { title: 'For showrooms — Avtoline', description: 'Showroom business account features and the application process on Avtoline.' },
    hero: { title: 'For showrooms', subtitle: 'Present your vehicles professionally with a verified business profile.' },
    sections: [
      { id: 'benefits', title: '1. Advantages', paragraphs: ['A verified Showroom account gives you:'], bullets: ['A verified “Salon” badge that builds buyer trust', 'A dedicated business dashboard and branded profile page', 'Consistent company and contact details across listings', 'Official representative status when supported by verified documents'] },
      { id: 'apply', title: '2. Application', paragraphs: ['Choose “Showroom” under Account → Business and submit your company details and documents. Once verified, your business status is activated and you can complete your showroom profile from the dashboard.'] },
      { id: 'support', title: '3. Support', paragraphs: ['Business questions: businesses@avtoline.az'] },
    ],
  },

  'importer-help': {
    type: 'legal',
    meta: { title: 'Importer Guide — Avtoline', description: 'The advantages of Importer status and how to build your business on Avtoline.' },
    hero: { title: 'For importers', subtitle: 'Present vehicles you bring to order with a clear and accurate status.' },
    sections: [
      { id: 'benefits', title: '1. Advantages', paragraphs: ['Importer status gives you:'], bullets: ['All listings for your approved makes automatically marked “By order”', 'Full dashboard access and business status', 'A verified company identity for greater buyer transparency'] },
      { id: 'apply', title: '2. Application', paragraphs: ['Apply by choosing "Importer" under Account → Business. Once approved, dashboard access opens right away.'] },
      { id: 'support', title: '3. Support', paragraphs: ['Business questions: businesses@avtoline.az'] },
    ],
  },

  law: lawEn,

  'order-recommendations': orderRecommendationsEn,
};

export default en;
