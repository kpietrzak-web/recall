import { InstallButton } from '../components/InstallButton.tsx';
import { ImportForm } from '../components/ImportForm.tsx';
import { NewDeckForm } from '../components/NewDeckForm.tsx';

/** First run: start a deck, or bring words over from another device. */
export function Welcome() {
  return (
    <div className="app welcome">
      <h1>recall</h1>
      <p>Learn vocabulary with spaced repetition: grade yourself 0–5 and each word comes back just before you'd forget it.</p>
      <InstallButton />
      <div className="welcome-options">
        <section>
          <h2>Bring your words</h2>
          <p className="muted">
            Import an export file from the terminal app (<code>recall export recall.json</code>) or from another device.
          </p>
          <ImportForm />
        </section>
        <section>
          <h2>Or start a new deck</h2>
          <NewDeckForm />
        </section>
      </div>
    </div>
  );
}
