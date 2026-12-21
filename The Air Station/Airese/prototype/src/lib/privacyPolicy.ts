/**
 * The approved Privacy Policy, word for word from https://snoraire.com/privacy-policy.
 * When Legal updates the page, update this to match. A paragraph with `contact` starts with a Contact Us link.
 */
export const CONTACT_URL = 'https://snoraire.com/contact';

type Paragraph = string | { contact: string };

export const PRIVACY_POLICY: { intro: string[]; updated: string; sections: { title: string; body: Paragraph[] }[] } = {
  intro: [
    'This policy explains what personal information we handle when you use Snoraire, why we handle it, and the choices you have.',
    'It describes how the current version of Snoraire works. Where sleep recordings are concerned, that means processing on your own phone.',
  ],
  updated: 'Last updated: 17 November 2026',
  sections: [
    {
      title: '1. Introduction',
      body: [
        'The Air Station Pte Ltd is the company responsible for Snoraire. This policy explains how we handle personal information when you visit snoraire.com or use the Snoraire app.',
        'It is written in plain English, and it describes what the current version of Snoraire does. If something here is unclear, please ask us.',
      ],
    },
    {
      title: '2. Information We Collect',
      body: [
        'When you send an enquiry through the contact form on this website, we ask for your full name, contact number, email address, country, the type of enquiry and your message. These details reach our team by email so that we can reply to you.',
        'When you create a Snoraire account, we hold the basic information needed to create and manage it, such as your name, email address and the details used to sign you in.',
        'We do not ask you for medical diagnoses, medical histories, sleep recordings or audio files on this website, and the contact form does not accept file uploads.',
      ],
    },
    {
      title: '3. Sleep Recordings and Sleep Data',
      body: [
        'Sleep recordings and audio processing take place locally on your phone. Snoraire does not collect your snoring recordings through this local processing, and those recordings are not uploaded to our servers as part of it.',
        'Sleep-related information is confidential, and we treat it that way. While the app analyses a recording, the audio stays on your device.',
        'This section covers the audio processing only. Account information, such as your name and email address, is handled as described in the other sections of this policy.',
      ],
    },
    {
      title: '4. Usage Analytics',
      body: [
        'To understand how Snoraire is used and where it can improve, the app collects usage analytics. This is on by default. You can turn it off at any time with Share usage analytics, in the app’s onboarding and under Profile, Help improve Snoraire.',
        'We collect the screens you open and the buttons you tap, from a fixed list; recording, processing and report steps, such as a recording starting or a report being viewed; basic device information, such as battery level, memory and free storage, and on iPhone, summaries of the app’s battery and performance use; and which link brought you to the app, if you arrived through one of our campaigns.',
        'We also record the app’s screens so we can see where people get stuck. In these recordings all text, typed entries and images are hidden, so we see the layout of a screen but not your words, numbers or personal details. The sign-in, password, check-in and account deletion screens are never recorded. Touch positions, network activity and app logs are not recorded.',
        'Usage analytics never includes your sleep recordings or audio, your results and scores, your check-in answers, your contact details, your email address or your name.',
        'Usage analytics is tied to a random ID created by our servers, not to your email or name. We can connect that ID to your account when we need to, for example to answer a privacy request, so it is not anonymous.',
        'Switching usage analytics off stops new collection and screen recording and clears usage data still waiting on your phone. It does not delete data we have already received; to ask for that, see Your Rights and Privacy Requests. Using Erase everything in the app also switches usage analytics off.',
        'If the app crashes or hits an error, it sends a technical report so we can fix the problem. These reports leave out your personal details and are sent even when usage analytics is off.',
      ],
    },
    {
      title: '5. How We Use Personal Information',
      body: [
        'Account information is used to create and manage your account, sign you in, provide the app’s features and keep the service secure.',
        'Enquiry details you send through this website are used to read, answer and keep a record of your question.',
        'We do not use your enquiry to send you marketing messages.',
      ],
    },
    {
      title: '6. Data Sharing',
      body: [
        'We do not sell personal information.',
        'Because your snoring recordings are not collected through the local processing described above, we have no recordings to share with anyone.',
        'This website runs on a hosting platform that also delivers the emails sent from it. Enquiry details pass through that platform so that your message can reach our team.',
        'Usage analytics and crash reports from the app are processed on our behalf by our analytics provider, which stores them in the United States.',
        'We may disclose information where the law requires us to.',
      ],
    },
    {
      title: '7. Data Security',
      body: [
        'We take reasonable steps to protect the personal information we hold, including limiting access to the people who need it to run the service and answer you.',
        'No method of sending or storing information is completely secure, so we cannot promise absolute security.',
      ],
    },
    {
      title: '8. Data Retention',
      body: [
        'We keep personal information only for as long as we need it for the purpose it was collected for, or for as long as the law requires.',
        'Account information is kept while your account is in use. Enquiries sent through this website are kept long enough for us to handle your request and for our own records.',
      ],
    },
    {
      title: '9. Your Rights and Privacy Requests',
      body: [
        'You can ask us what personal information we hold about you, ask us to correct it, or ask us to delete it.',
        'You can turn usage analytics on or off at any time under Profile, Help improve Snoraire, in the app.',
        { contact: 'For a privacy request, send a message with General Enquiry selected and mention privacy, and we will pass it to the person who handles these requests.' },
      ],
    },
    {
      title: '10. Children’s Privacy',
      body: [
        'Snoraire is not intended for children to use on their own. A child should use the app only with the involvement of a parent or guardian.',
        'We do not knowingly ask children for personal information through this website. If you believe a child has sent us personal information, tell us and we will delete it.',
      ],
    },
    {
      title: '11. International Users',
      body: [
        'Snoraire is used in several countries, including Singapore, Malaysia, Thailand, Indonesia and the Philippines, and this policy applies to everyone who uses the website or the app.',
        'We do not claim that this policy meets every country’s privacy law in full. Our providers may handle information in other countries while the service is operated: our website hosting provider may do so, and our analytics provider stores the app’s usage analytics and crash reports in the United States.',
      ],
    },
    {
      title: '12. Changes to This Policy',
      body: [
        'We may update this policy from time to time. The date at the top of this page shows when it last changed, and we will make significant changes clear here.',
      ],
    },
    {
      title: '13. Contact',
      body: [
        'The Air Station Pte Ltd is responsible for Snoraire.',
        { contact: 'For any question about this policy or your personal information, use the Contact Us page and we will pass it to the right person.' },
      ],
    },
  ],
};
