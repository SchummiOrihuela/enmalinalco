"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabaseBrowser";

const field = {
  width: "100%", boxSizing: "border-box", padding: "12px 14px", marginTop: 6,
  background: "rgba(242,237,227,.05)", border: "1px solid rgba(242,237,227,.18)",
  borderRadius: 10, color: "#F6F0E0", fontSize: 15, fontFamily: "inherit", outline: "none",
};
const lbl = { display: "block", fontSize: 13, color: "rgba(242,237,227,.75)", marginTop: 14 };

export default function ReviewForm({ businessId }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);

  async function submit() {
    setSending(true);
    setError(null);
    try {
      const supabase = createClient();
      const { error: e } = await supabase.from("reviews").insert({
        business_id: businessId,
        rating,
        comment,
        author_name: authorName || null,
      });
      if (e) setError("No pudimos guardar tu reseña. Intenta de nuevo en un momento.");
      else setSent(true);
    } catch {
      setError("Sin conexión. Revisa tu internet e intenta de nuevo.");
    } finally {
      setSending(false);
    }
  }

  if (sent) {
    return <p style={{ color: "#F6F0E0", fontSize: 15 }}>¡Gracias por tu reseña! Ayudas a otros visitantes a decidir.</p>;
  }

  return (
    <div style={{ marginTop: 28 }}>
      <h3 style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: 22, fontWeight: 500, color: "#F6F0E0", margin: 0 }}>
        Deja tu reseña
      </h3>

      <span style={lbl}>Tu calificación</span>
      <div role="radiogroup" aria-label="Calificación" style={{ display: "flex", gap: 6, marginTop: 6 }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={`${n} de 5`}
            onClick={() => setRating(n)}
            style={{
              background: "none", border: "none", cursor: "pointer", padding: 2,
              fontSize: 30, lineHeight: 1, color: n <= rating ? "#DCB24A" : "rgba(242,237,227,.25)",
            }}
          >★</button>
        ))}
      </div>

      <label style={lbl}>
        Tu nombre (opcional)
        <input style={field} value={authorName} onChange={(e) => setAuthorName(e.target.value)} placeholder="Ej. Ana de CDMX" />
      </label>

      <label style={lbl}>
        ¿Cómo te fue?
        <textarea style={{ ...field, minHeight: 90, resize: "vertical" }} value={comment}
          onChange={(e) => setComment(e.target.value)} placeholder="Lo que más te gustó, qué pediste, si volverías…" />
      </label>

      {error && <p role="alert" style={{ color: "#F0A58A", fontSize: 14, margin: "10px 0 0" }}>{error}</p>}

      <button
        type="button"
        onClick={submit}
        disabled={sending}
        style={{
          marginTop: 16, padding: "12px 22px", borderRadius: 9999, border: "none", cursor: "pointer",
          background: "linear-gradient(180deg,#E7C86A,#DCB24A)", color: "#25201A", fontWeight: 700, fontSize: 15,
          opacity: sending ? 0.6 : 1,
        }}
      >
        {sending ? "Enviando…" : "Enviar reseña"}
      </button>
    </div>
  );
}
