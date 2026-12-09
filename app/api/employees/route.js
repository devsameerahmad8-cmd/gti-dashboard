import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyAdminCookie, hashPassword } from '../../../lib/auth';
import {
  RULES_NEEDED,
  getEmployee,
  createEmployee,
  listEmployees,
  setEmployeeActive,
  deleteEmployee,
} from '../../../lib/firestore-rest';
import { EMPLOYEES_RULES_SNIPPET } from '../../../lib/employee-setup';

// Team & accounts — ONLY info@gulftechnicalinspection.com (the admin).
// This is where the admin creates employee
// logins. No account is created anywhere else, and no account is created
// by this code on its own: every write here comes from the CEO's form.
//
// If the Firestore rule for `employees` has not been added yet (Firebase
// console > Firestore > Rules), every call answers 503 with rulesNeeded
// and the exact snippet to paste — the Team page shows it.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function adminOnly() {
  const store = await cookies();
  return verifyAdminCookie(store.get('gti_session')?.value);
}

function rulesNeededResponse() {
  return NextResponse.json(
    {
      error:
        'Employee accounts are not set up yet. Add the rule below in Firebase console > Firestore Database > Rules, then try again.',
      rulesNeeded: true,
      rulesSnippet: EMPLOYEES_RULES_SNIPPET,
    },
    { status: 503 },
  );
}

function isRulesError(e) {
  return e && e.code === RULES_NEEDED;
}

export async function GET() {
  if (!(await adminOnly())) {
    return NextResponse.json({ error: 'Only info@gulftechnicalinspection.com can manage employee accounts.' }, { status: 403 });
  }
  try {
    const employees = await listEmployees();
    return NextResponse.json({ employees });
  } catch (e) {
    if (isRulesError(e)) return rulesNeededResponse();
    return NextResponse.json({ error: 'Could not load employee accounts. Try again.' }, { status: 500 });
  }
}

export async function POST(req) {
  if (!(await adminOnly())) {
    return NextResponse.json({ error: 'Only info@gulftechnicalinspection.com can manage employee accounts.' }, { status: 403 });
  }
  let body = null;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Send name, email and password.' }, { status: 400 });
  }
  const name = String((body && body.name) || '').trim();
  const email = String((body && body.email) || '').trim().toLowerCase();
  const password = String((body && body.password) || '');
  if (name.length < 2 || name.length > 80) {
    return NextResponse.json({ error: 'Enter the employee’s full name.' }, { status: 400 });
  }
  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json({ error: 'Password must be at least 8 characters. Use 12 or more.' }, { status: 400 });
  }
  try {
    const existing = await getEmployee(email);
    if (existing) {
      return NextResponse.json(
        { error: 'An employee login with this email already exists.' },
        { status: 409 },
      );
    }
    const { salt, hash } = hashPassword(password);
    const employee = await createEmployee({ name, email, salt, hash });
    return NextResponse.json({ employee }, { status: 201 });
  } catch (e) {
    if (isRulesError(e)) return rulesNeededResponse();
    return NextResponse.json({ error: 'Could not create the login. Try again.' }, { status: 500 });
  }
}

export async function PATCH(req) {
  if (!(await adminOnly())) {
    return NextResponse.json({ error: 'Only info@gulftechnicalinspection.com can manage employee accounts.' }, { status: 403 });
  }
  let body = null;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Send email and active.' }, { status: 400 });
  }
  const email = String((body && body.email) || '').trim().toLowerCase();
  const active = (body && body.active) === true;
  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
  }
  try {
    const employee = await setEmployeeActive(email, active);
    return NextResponse.json({ employee });
  } catch (e) {
    if (isRulesError(e)) return rulesNeededResponse();
    return NextResponse.json({ error: 'Could not update the login. Try again.' }, { status: 500 });
  }
}

// Delete an employee login — admin only, same rule as creating one.
// This removes ONLY the login document in `employees`, so the person
// can no longer sign in. The cards and certificates they created live
// in `records` and are not touched. The admin account itself can never
// be deleted through here.
export async function DELETE(req) {
  if (!(await adminOnly())) {
    return NextResponse.json({ error: 'Only info@gulftechnicalinspection.com can manage employee accounts.' }, { status: 403 });
  }
  let email = '';
  try {
    const body = await req.json();
    email = String((body && body.email) || '').trim().toLowerCase();
  } catch {
    return NextResponse.json({ error: 'Send the email of the login to delete.' }, { status: 400 });
  }
  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
  }
  if (email === 'info@gulftechnicalinspection.com') {
    return NextResponse.json({ error: 'The admin account cannot be deleted.' }, { status: 400 });
  }
  try {
    const existing = await getEmployee(email);
    if (!existing) {
      return NextResponse.json({ error: 'No employee login with this email.' }, { status: 404 });
    }
    await deleteEmployee(email);
    return NextResponse.json({ deleted: email });
  } catch (e) {
    if (isRulesError(e)) return rulesNeededResponse();
    return NextResponse.json({ error: 'Could not delete the login. Try again.' }, { status: 500 });
  }
}
