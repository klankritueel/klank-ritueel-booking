"use client";

import { useEffect, useState } from "react";
import ContactsSection from "./ContactsSection";

function formatDate(dateStr) {
  return new Date(dateStr + "T00:00:00").toLocaleDateString("nl-NL", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function LoginForm({ onLoggedIn }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Inloggen mislukt.");
      return;
    }
    onLoggedIn();
  }

  return (
    <div className="page" style={{ maxWidth: 380 }}>
      <span className="eyebrow">Klank Ritueel</span>
      <h1>Beheerpaneel</h1>
      <form onSubmit={submit}>
        <label>Wachtwoord</label>
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <div style={{ marginTop: "1.1rem" }}>
          <button className="btn btn-primary" type="submit" disabled={submitting}>
            {submitting ? "Even geduld…" : "Inloggen"}
          </button>
        </div>
        {error && <p className="form-error">{error}</p>}
      </form>
    </div>
  );
}

const emptySession = {
  date: "",
  start_time: "",
  end_time: "",
  location: "",
  price: "",
  max_participants: "",
  min_participants: "",
};

function SessionForm({ initial, onSave, onCancel, saving }) {
  const [form, setForm] = useState(initial);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave(form);
      }}
    >
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 1rem" }}>
        <div>
          <label>Datum</label>
          <input type="date" required value={form.date} onChange={set("date")} />
        </div>
        <div>
          <label>Locatie</label>
          <input required value={form.location} onChange={set("location")} />
        </div>
        <div>
          <label>Begintijd</label>
          <input type="time" required value={form.start_time} onChange={set("start_time")} />
        </div>
        <div>
          <label>Eindtijd</label>
          <input type="time" required value={form.end_time} onChange={set("end_time")} />
        </div>
        <div>
          <label>Prijs (€)</label>
          <input type="number" step="0.01" min="0" required value={form.price} onChange={set("price")} />
        </div>
        <div>
          <label>Max. deelnemers</label>
          <input type="number" min="1" required value={form.max_participants} onChange={set("max_participants")} />
        </div>
        <div>
          <label>Min. deelnemers</label>
          <input type="number" min="1" value={form.min_participants} onChange={set("min_participants")} />
        </div>
      </div>
      <div style={{ marginTop: "1rem", display: "flex", gap: "0.6rem" }}>
        <button className="btn btn-primary" type="submit" disabled={saving}>
          {saving ? "Opslaan…" : "Opslaan"}
        </button>
        <button className="btn" type="button" onClick={onCancel}>
          Annuleren
        </button>
      </div>
    </form>
  );
}

function SlotForm({ initial, onSave, onCancel, saving }) {
  const [form, setForm] = useState(initial);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave(form);
      }}
    >
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 1rem" }}>
        <div>
          <label>Datum</label>
          <input type="date" required value={form.date} onChange={set("date")} />
        </div>
        <div>
          <label>Locatie</label>
          <input required value={form.location} onChange={set("location")} />
        </div>
        <div>
          <label>Begintijd</label>
          <input type="time" required value={form.start_time} onChange={set("start_time")} />
        </div>
        <div>
          <label>Eindtijd</label>
          <input type="time" required value={form.end_time} onChange={set("end_time")} />
        </div>
        <div>
          <label>Prijs (€)</label>
          <input type="number" step="0.01" min="0" required value={form.price} onChange={set("price")} />
        </div>
      </div>
      <div style={{ marginTop: "1rem", display: "flex", gap: "0.6rem" }}>
        <button className="btn btn-primary" type="submit" disabled={saving}>
          {saving ? "Opslaan…" : "Opslaan"}
        </button>
        <button className="btn" type="button" onClick={onCancel}>
          Annuleren
        </button>
      </div>
    </form>
  );
}

// Slaat op en toont een melding als dat niet lukt. Geeft true terug bij succes.
async function saveData(url, method, form) {
  try {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) return true;
    const data = await res.json().catch(() => ({}));
    alert(`Opslaan is niet gelukt (${res.status}): ${data.error || "onbekende fout"}`);
  } catch (err) {
    alert(`Opslaan is niet gelukt: ${err.message}`);
  }
  return false;
}

function Dashboard({ onLoggedOut }) {
  const [sessions, setSessions] = useState(null);
  const [slots, setSlots] = useState(null);
  const [addingSession, setAddingSession] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState(null);
  const [addingSlot, setAddingSlot] = useState(false);
  const [editingSlotId, setEditingSlotId] = useState(null);
  const [saving, setSaving] = useState(false);

  async function loadData() {
    const [sessionsRes, slotsRes] = await Promise.all([
      fetch("/api/sessions").then((r) => r.json()),
      fetch("/api/availability").then((r) => r.json()),
    ]);
    setSessions(sessionsRes.sessions || []);
    setSlots(slotsRes.slots || []);
  }

  useEffect(() => {
    loadData();
  }, []);

  async function createSession(form) {
    setSaving(true);
    const ok = await saveData("/api/sessions", "POST", form);
    setSaving(false);
    if (!ok) return;
    setAddingSession(false);
    loadData();
  }

  async function updateSession(id, form) {
    setSaving(true);
    const ok = await saveData(`/api/sessions/${id}`, "PATCH", form);
    setSaving(false);
    if (!ok) return;
    setEditingSessionId(null);
    loadData();
  }

  async function deleteSession(id) {
    if (!confirm("Deze groepssessie verwijderen? Dit kan niet ongedaan worden gemaakt.")) return;
    await fetch(`/api/sessions/${id}`, { method: "DELETE" });
    loadData();
  }

  async function createSlot(form) {
    setSaving(true);
    const ok = await saveData("/api/availability", "POST", form);
    setSaving(false);
    if (!ok) return;
    setAddingSlot(false);
    loadData();
  }

  async function updateSlot(id, form) {
    setSaving(true);
    const ok = await saveData(`/api/availability/${id}`, "PATCH", form);
    setSaving(false);
    if (!ok) return;
    setEditingSlotId(null);
    loadData();
  }

  async function deleteSlot(id) {
    if (!confirm("Dit tijdslot verwijderen?")) return;
    await fetch(`/api/availability/${id}`, { method: "DELETE" });
    loadData();
  }

  async function deleteBooking(booking) {
    if (!confirm(`${booking.name} afmelden en de aanmelding verwijderen? De plek komt weer vrij.`)) return;
    const res = await fetch(`/api/bookings/${booking.id}`, { method: "DELETE" });
    if (!res.ok) alert("Verwijderen is niet gelukt. Probeer het opnieuw.");
    loadData();
  }

  async function deleteIndividualBooking(booking) {
    if (!confirm(`De boeking van ${booking.name} verwijderen? Het tijdslot komt weer vrij.`)) return;
    const res = await fetch(`/api/individual-bookings/${booking.id}`, { method: "DELETE" });
    if (!res.ok) alert("Verwijderen is niet gelukt. Probeer het opnieuw.");
    loadData();
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    onLoggedOut();
  }

  return (
    <div className="page" style={{ maxWidth: 820 }}>
      <div className="card-row">
        <div>
          <span className="eyebrow">Klank Ritueel</span>
          <h1 style={{ marginBottom: 0 }}>Beheerpaneel</h1>
        </div>
        <button className="btn" onClick={logout}>Uitloggen</button>
      </div>

      <section style={{ marginTop: "2.5rem" }}>
        <div className="card-row">
          <h2>Groepssessies</h2>
          {!addingSession && (
            <button className="btn" onClick={() => setAddingSession(true)}>+ Nieuwe sessie</button>
          )}
        </div>

        {addingSession && (
          <div className="card">
            <SessionForm
              initial={emptySession}
              saving={saving}
              onCancel={() => setAddingSession(false)}
              onSave={createSession}
            />
          </div>
        )}

        {sessions === null && <p className="muted">Bezig met laden…</p>}
        {sessions &&
          sessions.map((session) => (
            <div className="card" key={session.id}>
              {editingSessionId === session.id ? (
                <SessionForm
                  initial={{
                    date: session.date,
                    start_time: session.start_time.slice(0, 5),
                    end_time: session.end_time.slice(0, 5),
                    location: session.location,
                    price: session.price,
                    max_participants: session.max_participants,
                    min_participants: session.min_participants,
                  }}
                  saving={saving}
                  onCancel={() => setEditingSessionId(null)}
                  onSave={(form) => updateSession(session.id, form)}
                />
              ) : (
                <>
                  <div className="card-row">
                    <div>
                      <strong>{formatDate(session.date)}</strong>
                      <div className="muted">
                        {session.start_time.slice(0, 5)} - {session.end_time.slice(0, 5)} · {session.location} · €{Number(session.price).toFixed(2)}
                      </div>
                      <div className="muted">
                        Min. {session.min_participants} / max. {session.max_participants} deelnemers
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <span className={`tag ${session.is_full ? "full" : "open"}`}>
                        {session.participant_count} aangemeld{session.is_full ? " · vol" : ""}
                      </span>
                      {session.participant_count < session.min_participants && (
                        <div className="muted" style={{ marginTop: "0.3rem" }}>
                          Nog onder minimum ({session.min_participants})
                        </div>
                      )}
                      <div style={{ marginTop: "0.6rem", display: "flex", gap: "0.5rem", justifyContent: "flex-end" }}>
                        <button className="btn" onClick={() => setEditingSessionId(session.id)}>Bewerken</button>
                        <button className="btn" onClick={() => deleteSession(session.id)}>Verwijderen</button>
                      </div>
                    </div>
                  </div>
                  {session.bookings && session.bookings.length > 0 && (
                    <table style={{ marginTop: "1rem" }}>
                      <thead>
                        <tr><th>Naam</th><th>E-mail</th><th>Telefoon</th><th></th></tr>
                      </thead>
                      <tbody>
                        {session.bookings.map((b) => (
                          <tr key={b.id}>
                            <td>{b.name}</td>
                            <td>{b.email}</td>
                            <td>{b.phone}</td>
                            <td style={{ textAlign: "right" }}>
                              <button className="btn" onClick={() => deleteBooking(b)}>Afmelden</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </>
              )}
            </div>
          ))}
      </section>

      <section style={{ marginTop: "3rem" }}>
        <div className="card-row">
          <h2>1-op-1 beschikbaarheid</h2>
          {!addingSlot && (
            <button className="btn" onClick={() => setAddingSlot(true)}>+ Nieuw tijdslot</button>
          )}
        </div>

        {addingSlot && (
          <div className="card">
            <SlotForm
              initial={{ date: "", start_time: "", end_time: "", location: "", price: "" }}
              saving={saving}
              onCancel={() => setAddingSlot(false)}
              onSave={createSlot}
            />
          </div>
        )}

        {slots === null && <p className="muted">Bezig met laden…</p>}
        {slots &&
          slots.map((slot) => (
            <div className="card" key={slot.id}>
              {editingSlotId === slot.id ? (
                <SlotForm
                  initial={{
                    date: slot.date,
                    start_time: slot.start_time.slice(0, 5),
                    end_time: slot.end_time.slice(0, 5),
                    location: slot.location || "",
                    price: slot.price ?? "",
                  }}
                  saving={saving}
                  onCancel={() => setEditingSlotId(null)}
                  onSave={(form) => updateSlot(slot.id, form)}
                />
              ) : (
                <div className="card-row">
                  <div>
                    <strong>{formatDate(slot.date)}</strong>
                    <div className="muted">
                      {slot.start_time.slice(0, 5)} - {slot.end_time.slice(0, 5)}
                      {slot.location ? ` · ${slot.location}` : ""}
                      {slot.price != null ? ` · €${Number(slot.price).toFixed(2)}` : ""}
                    </div>
                    {slot.booking && (
                      <div className="muted" style={{ marginTop: "0.3rem" }}>
                        Geboekt door {slot.booking.name} ({slot.booking.email}, {slot.booking.phone})
                      </div>
                    )}
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <span className={`tag ${slot.is_booked ? "full" : "open"}`}>
                      {slot.is_booked ? "Geboekt" : "Vrij"}
                    </span>
                    <div style={{ marginTop: "0.6rem", display: "flex", gap: "0.5rem", justifyContent: "flex-end" }}>
                      {slot.booking && (
                        <button className="btn" onClick={() => deleteIndividualBooking(slot.booking)}>Afmelden</button>
                      )}
                      <button className="btn" onClick={() => setEditingSlotId(slot.id)}>Bewerken</button>
                      <button className="btn" onClick={() => deleteSlot(slot.id)}>Verwijderen</button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
      </section>
                  <ContactsSection />
    </div>
  );
}

export default function BeheerPage() {
  const [status, setStatus] = useState("checking"); // checking | loggedOut | loggedIn

  useEffect(() => {
    // We checken de sessie door een admin-only call te doen en te kijken
    // of we de admin-only data (bookings) terugkrijgen.
    fetch("/api/sessions")
      .then((r) => r.json())
      .then((data) => {
        const hasAdminData = (data.sessions || []).some((s) => s.bookings !== undefined);
        setStatus(hasAdminData ? "loggedIn" : "loggedOut");
      })
      .catch(() => setStatus("loggedOut"));
  }, []);

  if (status === "checking") return null;
  if (status === "loggedOut") return <LoginForm onLoggedIn={() => setStatus("loggedIn")} />;
  return <Dashboard onLoggedOut={() => setStatus("loggedOut")} />;
}
