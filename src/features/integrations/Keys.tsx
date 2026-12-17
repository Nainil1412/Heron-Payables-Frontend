import { CustomSelect } from "../../shared/components/CustomSelect";
import { useState } from "react";
import { Plus } from "lucide-react";
import {
  type Obj,
  api,
  Badge,
  Field,
  ErrorBox,
  Empty,
  Modal,
  useData,
  Form,
} from "../../shared";

export function Keys() {
  const { data, error, load } = useData("/manage/keys");
  const [form, setForm] = useState<Obj | null>(null),
    [created, setCreated] = useState(""),
    [err, setErr] = useState("");
  return (
    <>
      <div className="section-actions">
        <span className="muted">
          120 requests per minute per key ·{" "}
          <a href="/api/openapi.json" target="_blank">
            OpenAPI specification
          </a>
        </span>
        <button
          className="primary"
          onClick={() => {
            setForm({ name: "", scope: "read" });
            setErr("");
          }}
        >
          <Plus size={16} /> Create API key
        </button>
      </div>
      <ErrorBox error={error || err} />
      {created && (
        <div className="secret">
          <strong>Copy your key now. It will not be shown again.</strong>
          <code>{created}</code>
          <button className="secondary" onClick={() => setCreated("")}>
            I’ve saved it
          </button>
        </div>
      )}
      <section className="panel">
        {data?.length ? (
          <table>
            <thead>
              <tr>
                <th>NAME</th>
                <th>KEY PREFIX</th>
                <th>ACCESS</th>
                <th>STATUS</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.map((k: Obj) => (
                <tr key={k.id}>
                  <td>
                    <strong>{k.name}</strong>
                  </td>
                  <td>
                    <code>{k.prefix}…</code>
                  </td>
                  <td>{k.scope === "write" ? "Read-write" : "Read-only"}</td>
                  <td>
                    <Badge value={k.revoked ? "Revoked" : "Active"} />
                  </td>
                  <td>
                    {!k.revoked && (
                      <button
                        className="danger"
                        onClick={async () => {
                          if (
                            confirm(
                              "Revoke this key? Partner requests using it will stop working.",
                            )
                          ) {
                            try {
                              await api("/manage/keys/" + k.id, "DELETE");
                              load();
                            } catch (e: any) {
                              setErr(e.message);
                            }
                          }
                        }}
                      >
                        Revoke
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty
            title="No API keys"
            text="Create a key for a trusted partner system."
          />
        )}
      </section>
      {form && (
        <Modal title="Create API key" close={() => setForm(null)}>
          <Form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                const k = await api("/manage/keys", "POST", form);
                setCreated(k.key);
                setForm(null);
                load();
              } catch (e: any) {
                setErr(e.message);
              }
            }}
          >
            <Field label="Key name">
              <input
                required
                maxLength={100}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </Field>
            <Field label="Access">
              <CustomSelect
                value={form.scope}
                onChange={(e) => setForm({ ...form, scope: e.target.value })}
              >
                <option value="read">Read-only</option>
                <option value="write">Read-write</option>
              </CustomSelect>
            </Field>
            <ErrorBox error={err} />
            <div className="form-actions">
              <button className="primary">Create key</button>
            </div>
          </Form>
        </Modal>
      )}
    </>
  );
}
