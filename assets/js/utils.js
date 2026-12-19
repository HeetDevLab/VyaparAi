/* ============================================================
   VyapaarAI — Smart Shop Manager (by HeetDevLab)
   File : assets/js/utils.js
   Kaam : Sabse pehle load hone wale chhote shared helpers.
   Is file me:
     - DOM helpers: $ (ek element), $$ (saare elements), esc (HTML safe)
     - Paise ka format: rs() — ₹ ke saath Indian number format
     - Date helpers: aaj, pichhle din, language ke hisaab se date
     - Hindi/Gujarati digits ko 0-9 me badalna (voice commands ke liye)
   Note : Ye web-live (demo) version hai — data browser me
          hi rehta hai, refresh par demo data wapas aata hai.
   ============================================================ */

/* VyapaarAI — small shared helpers (DOM, money, dates, digits) */
"use strict";
/* ---- DOM helpers ---- */
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c],
  );
/* ---- Paise aur date ka format ---- */
const rs = (n) => "₹" + Math.round(n).toLocaleString("en-IN");
const todayStr = () => new Date().toDateString();
const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
};
/* Dates follow the selected language: English/Hinglish, Hindi or Gujarati. */
const dateLocale = () => {
  try {
    return S.lang === "hindi"
      ? "hi-IN"
      : S.lang === "gujarati"
        ? "gu-IN"
        : "en-IN";
  } catch (_) {
    return "en-IN";
  }
};
const fmtDate = (d) =>
  new Date(d).toLocaleDateString(dateLocale(), {
    day: "numeric",
    month: "short",
  });
const fmtWeekday = (d) =>
  new Date(d).toLocaleDateString(dateLocale(), { weekday: "short" });
/* Speech-to-text may return Hindi/Gujarati digits — normalise to 0-9 for parsing. */
const normDigits = (s) =>
  String(s)
    .replace(/[०-९]/g, (c) => "०१२३४५६७८९".indexOf(c))
    .replace(/[૦-૯]/g, (c) => "૦૧૨૩૪૫૬૭૮૯".indexOf(c));
/* ---- Har nayi entry ke liye unique id ---- */
let uid = 100;
const nid = () => ++uid;
