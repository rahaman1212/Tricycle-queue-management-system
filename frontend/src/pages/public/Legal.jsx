export default function Legal() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-14 sm:px-6">
      <h1 className="section-title">Privacy Policy &amp; Terms of Use</h1>
      <p className="mt-2 text-sm text-muted">Last updated: {new Date().getFullYear()}</p>

      <section id="privacy" className="card card-pad mt-8">
        <h2 className="text-xl font-bold text-ink">Privacy Policy</h2>
        <div className="mt-3 space-y-3 text-sm leading-relaxed text-muted">
          <p>
            Yellow-Yellow Digital Queue Management collects the information you provide when registering, including your
            name, phone number, email address, driver ID, and vehicle details. This information is used solely to operate
            the terminal queue system and to communicate with you about your account and queue activity.
          </p>
          <p>
            Passwords are hashed and never stored in plain text. Access to personal records is restricted by role:
            drivers can only see their own sensitive account information, while administrators can access records for the
            terminals they are authorised to manage.
          </p>
          <p>
            Historical queue and departure records are retained for reporting, dispute resolution, and operational
            transparency. We do not sell your personal information to third parties.
          </p>
        </div>
      </section>

      <section id="terms" className="card card-pad mt-6">
        <h2 className="text-xl font-bold text-ink">Terms &amp; Conditions</h2>
        <div className="mt-3 space-y-3 text-sm leading-relaxed text-muted">
          <p>
            By using this platform you agree to provide accurate registration and vehicle information and to keep your
            login credentials secure. A driver may hold only one active queue entry per terminal at a time.
          </p>
          <p>
            Queue positions are managed by the system and terminal administrators. Manual administrative adjustments are
            recorded in an audit log. Attempting to manipulate the queue, impersonate another driver, or access
            unauthorised records may result in account suspension.
          </p>
          <p>
            Departure records are permanent. Administrators may clear the current display, search, or filters, but this
            never deletes historical database records.
          </p>
        </div>
      </section>
    </div>
  );
}
