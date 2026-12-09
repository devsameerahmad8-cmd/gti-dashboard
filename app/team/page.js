// Team & accounts — main dashboard. The create-employee option shows
// ONLY to the admin account info@gulftechnicalinspection.com. Any other
// signed-in user gets this note and no form, no link, nothing to click —
// the option is hidden completely, and the server API refuses a
// non-admin create even if it is called directly.
import { cookies } from 'next/headers';
import { verifyAdminCookie } from '../../lib/auth';
import TeamPage from './TeamPage';

export default function Team() {
  const cookieStore = cookies();
  const isAdmin = verifyAdminCookie(cookieStore.get('gti_session')?.value);
  if (!isAdmin) {
    return (
      <div className="ceo-page">
        <h1>Team &amp; accounts</h1>
        <p className="ceo-note">
          Only info@gulftechnicalinspection.com can create employee logins. You are signed in
          with a different account, so there is no create option here.
        </p>
      </div>
    );
  }
  return <TeamPage />;
}
