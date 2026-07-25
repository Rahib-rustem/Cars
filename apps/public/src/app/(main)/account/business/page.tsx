import { redirect } from 'next/navigation';

/** Business applications temporarily disabled in the public app. */
export default function AccountBusinessPage() {
  redirect('/account');
}
