import { TimezoneSelect } from "../../shared/components/TimezoneSelect";
import { useState } from "react";
import { api, Field, Form, ErrorBox } from "../../shared";
export function PersonalTimezoneForm({
  timezone,
  reload,
}: {
  timezone: string;
  reload: () => void | Promise<void>;
}) {
  const [zone, setZone] = useState(timezone),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <>
      <h3>Your timezone</h3>
      <Form
        onSubmit={async (event) => {
          event.preventDefault();
          setError("");
          setMessage("");
          try {
            new Intl.DateTimeFormat("en-GB", { timeZone: zone }).format();
          } catch {
            setError(
              "Enter a valid timezone, such as Asia/Kolkata or Europe/London.",
            );
            return;
          }
          setBusy(true);
          try {
            await api("/me", "PATCH", { timezone: zone });
            await reload();
            setMessage("Your timezone was saved.");
          } catch (error: any) {
            setError(error.message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <Field label="Timezone for activity timestamps">
          <TimezoneSelect
            required
            value={zone}
            onChange={(event) => {
              setZone(event.target.value);
              setError("");
              setMessage("");
            }}
          />
        </Field>
        <ErrorBox error={error} />
        {message && <p role="status">{message}</p>}
        <button className="secondary" disabled={busy}>
          Save your timezone
        </button>
      </Form>
    </>
  );
}
