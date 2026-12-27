# VyapaarAI — Smart Shop Manager

**Bolke bill, khata aur stock — chhoti dukaan ka AI munim.**

VyapaarAI is a smart shop management web app built for small Indian shops — kirana, general store and retail counters where billing, stock and udhaar (credit) are still managed on paper or in memory.

Built by **Heet Shah (HeetDevLab)**, BCA student and Android developer from Bhavnagar, India, as a web design internship project based on real market demand — not a generic clone.

## Why this project?

India has roughly 13 million kirana shops. Shop owners do not need 50 features; they need a few daily jobs done fast:

1. Collect udhaar without awkward visits
2. Bill properly and stay GST-ready
3. Never run out of fast-moving stock
4. Know at day-end how much cash should be in the galla (cash box)
5. Order stock from suppliers before it finishes

Existing tools like Vyapar and Khatabook cover billing or khata separately. VyapaarAI's unique idea is a **voice/text AI assistant in Hinglish, Hindi, English and Gujarati** that does the full job in one command.

## The magic command

> **"12 packs Maggi ka order bill on UPI payment"**

The assistant automatically:
- Checks stock first
- Creates the bill with total and GST
- Deducts stock
- Records UPI payment
- Shows a receipt card in chat with WhatsApp share and copy buttons
- Shows a step-by-step checklist of everything it did

If stock is low, it stops the bill and tells you how much is available, with a one-tap restock option.

More examples:
- `Ramesh ka 100 rs udhaar likho`
- `Sunita ne 200 diye`
- `Vikram ke liye 2 Tata Salt aur 1 Fortune Oil ka udhaar bill 10% discount`
- `Day closing batao aur kya mangwana hai`
- `500 rs bijli kharcha likho`
- `Sharma Traders se 20 Maggi mangwaya`
- `Table analysis dikhao`

## Features

### Dashboard — Aaj ka Command Center
- Today's sale, profit estimate, daily target progress
- Cash / UPI / Udhaar split, expenses and net profit
- 7-day sales chart, top products, low-stock alerts
- Expiry and reorder alerts
- Big quick-action tiles in simple Hinglish for non-technical users

### Billing — Counter-fast POS
- Frequent items in one tap
- Barcode entry with Enter key
- Product-wise GST rate with HSN code
- Cash / UPI / Udhaar payment modes, discount support
- UPI QR code generated locally from shop UPI ID
- WhatsApp bill sharing

### Inventory / Stock
- Product add / edit / delete with confirmation
- Product photo upload with preview
- Category-wise default images when no photo is uploaded
- Brand, barcode, cost price, sell price, GST rate, HSN, expiry
- Stock-level bars with simple status: Kam hai / Theek hai
- Search and category filters

### Udhaar Khata
- Customer-wise balance and ledger
- Udhaar and payment entries
- New customer auto-created from assistant commands
- WhatsApp payment reminders

### Business
- Day closing: expected cash in galla, target progress
- GST report: rate-wise CGST / SGST summary for CA
- Supplier purchase orders: stock auto-increases on receive
- Expense entries
- Expiry alerts and reorder list

### AI Assistant + AI Report
- Fully automated Hinglish commands (text and mic / speech-to-text in Chrome)
- Multi-item orders and compound commands in one message
- Table analysis inside chat: product performance, payment split, stock report
- 12 smart insights: restock prediction, profit margin, payment pattern, dead stock and more
- Hinglish daily AI report generated from real shop data

### Personalization & Languages
- Shop name, owner, phone, address, GSTIN, UPI ID
- Shop name appears in header, dashboard greeting and bills
- 4 languages: Hinglish, English, Hindi (हिंदी), Gujarati (ગુજરાતી)
- Blue theme with accent colour choices, dark mode
- Mobile-first bottom navigation + PC-friendly sidebar layout

## Tech Stack

- Frontend: React + TypeScript, responsive mobile + PC design
- Backend: TypeScript server actions with persistent database
- Data: Products, customers, bills, udhaar entries, suppliers, purchases, expenses, shop settings
- Assistant: Rule-based Hinglish command engine with stock-check, billing, khata and analysis automation
- Voice: Browser Web Speech API with honest fallback where unsupported
- UPI QR: Generated locally, no external service

## Demo Flow (2 minutes)

1. Tap **Demo Load Karo** — sample kirana shop loads (12 products, 4 customers, past bills)
2. Dashboard: today's sale, target, low-stock alert
3. Assistant: type `12 packs Maggi ka order bill on UPI payment`
4. See stock check, bill, stock deduction and receipt card
5. Assistant: `Ramesh ka 100 rs udhaar likho` — khata updates
6. Business tab: day closing, GST report, reorder list
7. AI Report: table analysis and smart insights

## Project Goal

To prove that a small shop in India does not need complex software — it needs an AI munim that understands its own language and does billing, stock and khata together, automatically.

## Author

**Heet Shah — HeetDevLab**
BCA student, Android developer, Bhavnagar, India
Projects: Sentinex Secure, Sentinex Vault, WebTools, VyapaarAI

## Copyright & License

Copyright © 2026 Heet Shah (HeetDevLab). All rights reserved.

This repository contains the minified production build of VyapaarAI for
viewing/demo purposes only. No part of this software — including its code,
design, text or assets — may be copied, modified, redistributed or used in
another product without prior written permission from the author.
