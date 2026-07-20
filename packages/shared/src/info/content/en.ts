import type { InfoPageContentMap } from '../types';
import { lawEn, orderRecommendationsEn, postingRulesEn, privacyEn, termsEn } from './en-legal-pages';

const en: InfoPageContentMap = {
  about: {
    type: 'about',
    meta: {
      title: 'About — Avtoline',
      description:
        'Avtoline is Azerbaijan\'s modern car marketplace. AI price insights, verified dealers, video listings, and transparent buying.',
    },
    hero: {
      title: 'About us',
      subtitle: 'We make car buying and selling more transparent, safer, and smarter.',
    },
    mission: {
      title: 'Our mission',
      paragraphs: [
        'Avtoline connects buyers and sellers across Azerbaijan. We raise marketplace standards through trusted data, quality listings, and verified showrooms.',
        'The platform serves private sellers and official dealers alike — with AI tools, VIN checks, video listings, and smart search.',
      ],
    },
    values: [
      { title: 'Transparency', description: 'Price analysis, VIN data, and dealer verification help you decide with confidence.' },
      { title: 'Safety', description: 'OTP verification, listing rules, and buyer safety guides protect our community.' },
      { title: 'Quality', description: 'Moderation and media standards reduce misleading or low-quality listings.' },
      { title: 'Innovation', description: 'AI search, auto descriptions, and market analytics set us apart from classic classifieds.' },
    ],
  },

  contact: {
    type: 'contact',
    meta: {
      title: 'Contact — Avtoline',
      description: 'Reach the Avtoline support team for technical issues, moderation, dealer verification, and general questions.',
    },
    hero: {
      title: 'Contact us',
      subtitle: 'Our team is ready to help on business days.',
    },
    channels: [
      { id: 'email', label: 'Email', value: 'support.avtoline@gmail.com', href: 'mailto:support.avtoline@gmail.com', hint: 'General and technical support' },
      { id: 'dealers', label: 'Dealer support', value: 'dealers@avtoline.az', href: 'mailto:dealers@avtoline.az', hint: 'Verification and dealer accounts' },
      { id: 'abuse', label: 'Report abuse', value: 'abuse@avtoline.az', href: 'mailto:abuse@avtoline.az?subject=Listing%20report', hint: 'Suspicious listing or fraud' },
      { id: 'hours', label: 'Business hours', value: 'Mon – Fri, 09:00 – 18:00', hint: 'Azerbaijan time (UTC+4)' },
    ],
    topicsTitle: 'Popular topics',
    topics: [
      { label: 'FAQ', href: '/help/popular_questions' },
      { label: 'Rules', href: '/pages/rules' },
      { label: 'Buyer safety', href: '/help/safety' },
      { label: 'Dealer verification', href: '/help/dealers' },
      { label: 'Privacy policy', href: '/pages/privacy' },
    ],
    responseNote: 'We usually reply within 1–2 business days. For urgent safety issues, put "Urgent" in the subject line.',
  },

  faq: {
    type: 'faq',
    meta: {
      title: 'FAQ — Avtoline',
      description: 'Frequently asked questions about accounts, listings, dealer verification, payments, and safety on Avtoline.',
    },
    hero: { title: 'Frequently asked questions', subtitle: 'Can\'t find an answer? Contact us.' },
    categories: [
      {
        id: 'buyers',
        title: 'For buyers',
        items: [
          { id: 'search', question: 'Is browsing free?', answer: 'Yes. Browsing and filtering are free. AI natural-language search is limited to 20 queries per day.' },
          { id: 'favorites', question: 'How do I save listings?', answer: 'Sign in with your phone number and tap the heart icon. You can save up to 50 listings.' },
          { id: 'inquiry', question: 'How do I contact a seller?', answer: 'Use "Contact seller" on the listing page. You can send up to 5 inquiries per day.' },
          { id: 'otp', question: 'Why is SMS OTP required?', answer: 'OTP verifies real users and reduces spam. Your number is not shared with third parties.' },
        ],
      },
      {
        id: 'sellers',
        title: 'For sellers & dealers',
        items: [
          { id: 'post-free', question: 'Is posting free?', answer: 'Yes at launch. Limits on active listings and daily posts prevent spam.' },
          { id: 'limits', question: 'How many listings can I post?', answer: 'Regular dealer: 5 active, 3 per day. Verified salon: 50 active, 10 per day.' },
          { id: 'verification', question: 'How does salon verification work?', answer: 'Apply from Dashboard → Settings. Submit business documents and showroom photos. After review you receive the Salon badge.' },
          { id: 'moderation', question: 'Why was my listing rejected?', answer: 'Usually due to poor photos, inaccurate data, or prohibited content. Check the reason in your dashboard and resubmit.' },
        ],
      },
      {
        id: 'account',
        title: 'Account & privacy',
        items: [
          { id: 'one-phone', question: 'How many accounts per phone?', answer: 'One buyer account per phone number for security and trust.' },
          { id: 'delete', question: 'Can I delete my account?', answer: 'Yes. Email support.avtoline@gmail.com. Data is removed per our Privacy Policy.' },
          { id: 'data', question: 'What data do you collect?', answer: 'Phone, email (dealers), listing content, and usage stats. See Privacy Policy for details.' },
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
      { id: 'essential', title: '2. Essential cookies', paragraphs: ['Required for the platform:'], bullets: ['Authentication session', 'Language preference (az / en / ru)', 'Security and CSRF protection'] },
      { id: 'analytics', title: '3. Analytics', paragraphs: ['Aggregate usage stats may be collected to improve the product. We do not sell data for ad profiling.'] },
      { id: 'manage', title: '4. Managing cookies', paragraphs: ['You can block or delete cookies in browser settings. Disabling essential cookies may break sign-in and other features.'] },
      { id: 'contact', title: '5. Contact', paragraphs: ['Questions: support.avtoline@gmail.com'] },
    ],
  },

  safety: {
    type: 'legal',
    meta: { title: 'Buyer Safety — Avtoline', description: 'Tips for safe car buying: meetings, payments, documents, and scam warning signs.' },
    hero: { title: 'Buyer safety', subtitle: 'Practical tips for in-person and local purchases.' },
    sections: [
      { id: 'basics', title: '1. Basics', paragraphs: ['Avtoline helps you connect; transactions are between buyer and seller.'], bullets: ['Inspect the car in person', 'Compare market price (see AI price badge)', 'Be wary of unusually low prices'] },
      { id: 'meeting', title: '2. Meeting safely', paragraphs: ['When meeting a seller:'], bullets: ['Meet in daylight, public places', 'Don\'t go alone if possible', 'Verify address and seller identity', 'Valid license for test drives'] },
      { id: 'payment', title: '3. Payments', paragraphs: ['To avoid fraud:'], bullets: ['Never pay before seeing the car and documents', 'Avoid unknown transfer requests or "reservation" fees', 'Request official sale contract and invoice', 'Verify identity for cash payments'] },
      { id: 'documents', title: '4. Documents', paragraphs: ['Before buying check:'], bullets: ['Registration certificate — VIN match', 'Ownership matches seller', 'Liens, damage, or legal issues', 'VIN history when available'] },
      { id: 'scams', title: '5. Scam signals', paragraphs: ['Watch for:'], bullets: ['Urgent payment or deposit demands', 'Low-quality or copied photos', 'Seller avoids meeting', 'Price far below market without explanation'] },
      { id: 'report', title: '6. Report abuse', paragraphs: ['For suspicious listings, email abuse@avtoline.az with the listing URL and a short description. We review reports as quickly as possible.'] },
    ],
  },

  'posting-rules': postingRulesEn,

  'dealers-help': {
    type: 'legal',
    meta: { title: 'Dealer Guide — Avtoline', description: 'Dealer registration, salon verification, badges, limits, and profile tips.' },
    hero: { title: 'Dealer & salon guide', subtitle: 'Register, get verified, and reach more buyers.' },
    sections: [
      { id: 'tiers', title: '1. Dealer tiers', paragraphs: ['Two main tiers:'], bullets: ['Regular dealer — instant signup, 5 active listings, basic profile', 'Verified salon — document review, Salon badge, 50 listings, full profile & analytics'] },
      { id: 'register', title: '2. Registration', paragraphs: ['Sign up with company name, email, password, and phone. Verify email to unlock the dashboard.'] },
      { id: 'verification', title: '3. Verification', paragraphs: ['Dashboard → Settings → Apply for verification:'], bullets: ['Tax ID and business registration', 'Showroom address and city', '1–5 showroom photos (min 800px wide)', 'Business license (PDF or image)', 'Optional: brand authorization for Official badge'] },
      { id: 'badges', title: '4. Badges', paragraphs: ['Badges on profile and listings:'], bullets: ['Salon — verified business', 'Official — brand authorization approved', 'On credit — per listing with interest rate', 'Phone verified — OTP confirmed number'] },
      { id: 'profile', title: '5. Profile optimization', paragraphs: ['Verified salons can add cover photo, logo, services, map, and hours. Complete profiles build trust.'] },
      { id: 'support', title: '6. Support', paragraphs: ['Dealer questions: dealers@avtoline.az'] },
    ],
  },

  law: lawEn,

  'order-recommendations': orderRecommendationsEn,
};

export default en;
