"use client";

import { useMemo, useState } from "react";

const UZ_MONTHS = [
  "yanvar", "fevral", "mart", "aprel", "may", "iyun",
  "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr",
];

function todayUzbek() {
  const d = new Date();
  return `${d.getFullYear()} yil ${d.getDate()} ${UZ_MONTHS[d.getMonth()]}`;
}

const RELATION_OPTIONS = [
  "Otasi", "Onasi", "Turmush o'rtog'i", "O'g'li", "Qizi",
  "Akasi", "Ukasi", "Opasi", "Singlisi", "Boshqa",
];

const emptyWork = () => ({ year: "", description: "" });
const emptyRelative = () => ({
  relation: "",
  fullName: "",
  birth: "",
  workplace: "",
  address: "",
});

export default function Home() {
  const [form, setForm] = useState({
    fullName: "",
    infoDate: todayUzbek(),
    currentInfo: "",
    birthDate: "",
    birthPlace: "",
    nationality: "",
    party: "yo'q",
    education: "",
    graduatedFrom: "",
    specialty: "",
    degree: "yo'q",
    title: "yo'q",
    languages: "",
    award: "yo'q",
    electedMember: "yo'q",
  });

  const [workHistory, setWorkHistory] = useState([emptyWork()]);
  const [relatives, setRelatives] = useState([emptyRelative()]);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const photoPreviewUrl = useMemo(() => photoPreview, [photoPreview]);

  function updateField(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function updateWork(index, key, value) {
    setWorkHistory((rows) =>
      rows.map((row, i) => (i === index ? { ...row, [key]: value } : row))
    );
  }

  function updateRelative(index, key, value) {
    setRelatives((rows) =>
      rows.map((row, i) => (i === index ? { ...row, [key]: value } : row))
    );
  }

  function handlePhotoChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(reader.result);
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!form.fullName.trim()) {
      setError("Familiya, ism va sharifni kiriting.");
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append(
        "payload",
        JSON.stringify({
          ...form,
          workHistory: workHistory.filter(
            (w) => w.year.trim() || w.description.trim()
          ),
          relatives: relatives.filter(
            (r) => r.fullName.trim() || r.relation.trim()
          ),
        })
      );
      if (photoFile) fd.append("photo", photoFile);

      const res = await fetch("/api/generate", {
        method: "POST",
        body: fd,
      });

      if (!res.ok) {
        const msg = await res.text();
        throw new Error(msg || "Hujjatni yaratishda xatolik yuz berdi");
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const safeName = (form.fullName || "malumotnoma").replace(/\s+/g, "_");
      a.download = `${safeName}_malumotnoma.docx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || "Nomalum xatolik yuz berdi");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page">
      <div className="header">
        <h1>Ma'lumotnoma (CV) generatori</h1>
        <p>
          Quyidagi maydonlarni to'ldiring va davlat standarti bo'yicha
          tayyorlangan ma'lumotnomani Word (.docx) formatida yuklab oling.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        {/* Shaxsiy ma'lumotlar */}
        <section className="card">
          <h2>Shaxsiy ma'lumotlar</h2>

          <div className="photo-uploader" style={{ marginBottom: 18 }}>
            <div className="photo-preview">
              {photoPreviewUrl ? (
                <img src={photoPreviewUrl} alt="Rasm" />
              ) : (
                "3x4 rasm"
              )}
            </div>
            <div>
              <label className="file-input-label" htmlFor="photo">
                Rasm tanlash
              </label>
              <input
                id="photo"
                type="file"
                accept="image/png, image/jpeg"
                onChange={handlePhotoChange}
                style={{ display: "none" }}
              />
              <div className="hint">JPG yoki PNG, 3x4 rasm tavsiya etiladi</div>
            </div>
          </div>

          <div className="field">
            <label>Familiya Ism Sharif *</label>
            <input
              value={form.fullName}
              onChange={(e) => updateField("fullName", e.target.value)}
              placeholder="Salimjonov Shexroz Olimjon o'g'li"
              required
            />
          </div>

          <div className="grid-2">
            <div className="field">
              <label>Ma'lumot berilgan sana</label>
              <input
                value={form.infoDate}
                onChange={(e) => updateField("infoDate", e.target.value)}
                placeholder="2026 yil 10 iyul"
              />
            </div>
            <div className="field">
              <label>Hozirgi ish/o'quv joyi va lavozimi</label>
              <input
                value={form.currentInfo}
                onChange={(e) => updateField("currentInfo", e.target.value)}
                placeholder="Jahon iqtisodiyoti va diplomatiya universiteti talabasi"
              />
            </div>

            <div className="field">
              <label>Tug'ilgan yili (kun.oy.yil)</label>
              <input
                value={form.birthDate}
                onChange={(e) => updateField("birthDate", e.target.value)}
                placeholder="28.05.2007"
              />
            </div>
            <div className="field">
              <label>Tug'ilgan joyi</label>
              <input
                value={form.birthPlace}
                onChange={(e) => updateField("birthPlace", e.target.value)}
                placeholder="Toshkent shahri Sergeli tumani"
              />
            </div>

            <div className="field">
              <label>Millati</label>
              <input
                value={form.nationality}
                onChange={(e) => updateField("nationality", e.target.value)}
                placeholder="o'zbek"
              />
            </div>
            <div className="field">
              <label>Partiyaviyligi</label>
              <input
                value={form.party}
                onChange={(e) => updateField("party", e.target.value)}
              />
            </div>

            <div className="field">
              <label>Ma'lumoti</label>
              <input
                value={form.education}
                onChange={(e) => updateField("education", e.target.value)}
                placeholder="Tugallanmagan oliy / Oliy"
              />
            </div>
            <div className="field">
              <label>Tamomlagan (o'quv muassasasi)</label>
              <input
                value={form.graduatedFrom}
                onChange={(e) => updateField("graduatedFrom", e.target.value)}
                placeholder="6-sonli ixtisoslashtirilgan davlat umumta'lim maktabi"
              />
            </div>
          </div>

          <div className="field">
            <label>Ma'lumoti bo'yicha mutaxassisligi</label>
            <input
              value={form.specialty}
              onChange={(e) => updateField("specialty", e.target.value)}
              placeholder="Xalqaro iqtisodiyot va menejment"
            />
          </div>

          <div className="grid-2">
            <div className="field">
              <label>Ilmiy darajasi</label>
              <input
                value={form.degree}
                onChange={(e) => updateField("degree", e.target.value)}
              />
            </div>
            <div className="field">
              <label>Ilmiy unvoni</label>
              <input
                value={form.title}
                onChange={(e) => updateField("title", e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label>Qaysi chet tillarini biladi</label>
            <input
              value={form.languages}
              onChange={(e) => updateField("languages", e.target.value)}
              placeholder="ingliz tili"
            />
          </div>

          <div className="field">
            <label>Davlat mukofoti bilan taqdirlanganmi</label>
            <input
              value={form.award}
              onChange={(e) => updateField("award", e.target.value)}
            />
          </div>

          <div className="field">
            <label>
              Xalq deputatlari respublika, viloyat, shahar va tuman Kengashi
              deputatimi yoki boshqa saylanadigan organlarning a'zosimi
            </label>
            <input
              value={form.electedMember}
              onChange={(e) => updateField("electedMember", e.target.value)}
            />
          </div>
        </section>

        {/* Mehnat faoliyati */}
        <section className="card">
          <h2>Mehnat faoliyati</h2>
          {workHistory.map((row, i) => (
            <div className="row-block" key={i}>
              <div className="row-block-title">{i + 1}-yozuv</div>
              <div className="grid-2">
                <div className="field">
                  <label>Yil</label>
                  <input
                    value={row.year}
                    onChange={(e) => updateWork(i, "year", e.target.value)}
                    placeholder="2025-yil"
                  />
                </div>
                <div className="field">
                  <label>Ish/lavozim tavsifi</label>
                  <input
                    value={row.description}
                    onChange={(e) =>
                      updateWork(i, "description", e.target.value)
                    }
                    placeholder="Jahon Iqtisodiyoti va diplomatiya universiteti: talaba"
                  />
                </div>
              </div>
              {workHistory.length > 1 && (
                <button
                  type="button"
                  className="remove-btn"
                  onClick={() =>
                    setWorkHistory((rows) => rows.filter((_, idx) => idx !== i))
                  }
                >
                  Ushbu yozuvni o'chirish
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            className="add-btn"
            onClick={() => setWorkHistory((rows) => [...rows, emptyWork()])}
          >
            + Yana yozuv qo'shish
          </button>
        </section>

        {/* Qarindoshlar */}
        <section className="card">
          <h2>Yaqin qarindoshlar haqida ma'lumot</h2>
          {relatives.map((row, i) => (
            <div className="row-block" key={i}>
              <div className="row-block-title">{i + 1}-qarindosh</div>
              <div className="grid-2">
                <div className="field">
                  <label>Qarindoshligi</label>
                  <select
                    value={row.relation}
                    onChange={(e) =>
                      updateRelative(i, "relation", e.target.value)
                    }
                  >
                    <option value="">Tanlang</option>
                    {RELATION_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Familiyasi, ismi, otasining ismi</label>
                  <input
                    value={row.fullName}
                    onChange={(e) =>
                      updateRelative(i, "fullName", e.target.value)
                    }
                    placeholder="Matqurbonov Yendir Yerdashovich"
                  />
                </div>
                <div className="field">
                  <label>Tug'ilgan yili va joyi</label>
                  <input
                    value={row.birth}
                    onChange={(e) => updateRelative(i, "birth", e.target.value)}
                    placeholder="1969 yil Qoraqalpog'iston Respublikasi"
                  />
                </div>
                <div className="field">
                  <label>Ish joyi va lavozimi</label>
                  <input
                    value={row.workplace}
                    onChange={(e) =>
                      updateRelative(i, "workplace", e.target.value)
                    }
                    placeholder="2009-yilda vafot etgan (shifokor)"
                  />
                </div>
              </div>
              <div className="field">
                <label>Turar joyi (manzil, telefon)</label>
                <input
                  value={row.address}
                  onChange={(e) => updateRelative(i, "address", e.target.value)}
                  placeholder="Toshkent shahri Sergeli tumani ... uy ... xonadon, tel"
                />
              </div>
              {relatives.length > 1 && (
                <button
                  type="button"
                  className="remove-btn"
                  onClick={() =>
                    setRelatives((rows) => rows.filter((_, idx) => idx !== i))
                  }
                >
                  Ushbu qarindoshni o'chirish
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            className="add-btn"
            onClick={() => setRelatives((rows) => [...rows, emptyRelative()])}
          >
            + Yana qarindosh qo'shish
          </button>
        </section>

        <div className="submit-bar">
          <button className="submit-btn" type="submit" disabled={submitting}>
            {submitting ? "Tayyorlanmoqda..." : "Word (.docx) yuklab olish"}
          </button>
        </div>
        {error && <p className="error-text">{error}</p>}
      </form>
    </div>
  );
}
