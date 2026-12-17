# 🎯 Lead Finder

**Find local businesses that need your services, rank the best leads, and pitch them on WhatsApp in one click.**

A free, open-source tool for freelancers (web designers, developers, social media managers, photographers, marketers…).
No sign-up and no server: everything runs in the browser.

**Live site:** https://divijmodi.github.io/lead-finder/

## Features

- 🔎 Search any business type in any city (50+ built-in types, or type your own)
- 🎯 **Buy chance %** for every lead, based on need (no website), budget (type of business), crowd (reviews or how busy), rating and whether you can reach them, with a breakdown. You can add rating, reviews and "how busy" yourself from Google Maps for free
- 🔗 4 data sources merged into one list: **OpenStreetMap** (no key) and **TomTom** (free key), both **no card needed**, plus optional **Google Places** and **HERE** (these ask for a card)
- 📞 **Add phone** on any lead: paste a number you found on Google Maps and WhatsApp works, all free
- 💬 One-click **WhatsApp / call / email** with a personal pitch template (`{name}`, `{area}`, `{service}`…)
- 🗺️ **Map view**: every lead as a pin coloured by buy chance, with WhatsApp and details in the popup
- 🚫 **Closed-business check**: hides places marked closed (map data / Google), flags temporarily closed and long-unverified listings, and lets you mark a place closed
- 📍 **Your current location**: “Near me” search, a live “you are here” dot on the map, and “Nearest to me” sorting while you’re out
- 🚶 **Plan visits by area**: pick areas, get stops in the shortest order split into days, open each day in Google Maps, copy or print the plan, mark stops visited
- 📋 Mini CRM: statuses, notes, follow-up reminders, pipeline counts
- 🔑 Guided API key setup inside the app, with a **Test key** button that explains how to fix common errors
- 👋 First-run setup: your name, service, portfolio link and pitch language
- 🌐 Pitch templates in **English, हिंदी and ગુજરાતી**
- ✏️ Preview and edit every pitch before it opens in WhatsApp or email
- 🕘 Recent searches, one click to repeat
- 📱 Installable on phones and desktops (PWA), and the app opens offline
- ⬇ Export CSV · 💾 backup & restore
- 🔒 Private: leads, notes and API keys are stored only in the user's browser

## Project structure

```
index.html          Landing page
app.html            The Lead Finder app
keys.html           Help page + how to get free API keys
404.html            "Page not found"
assets/
  css/site.css      Styles for landing, help and 404 pages
  css/app.css       Styles for the app
  js/app.js         Core app: search, scoring, CRM
  js/extras.js      Key setup wizard, onboarding, pitch preview, recent searches
manifest.webmanifest + sw.js   Makes the app installable / offline
  favicon.svg       Icon
.nojekyll           Tells GitHub Pages to serve files as they are
```

No build step and no dependencies: plain HTML, CSS and JavaScript.

## Deploy to GitHub Pages (free)

1. Create a free account at **github.com** (if you don't have one).
2. Click **New repository**, name it `lead-finder`, choose **Public**, and click **Create repository**.
3. Upload the files. Either:
   - **Easiest:** on the new repo page click **uploading an existing file**, drag in *everything inside this folder* (including the `assets` folder and `.nojekyll`), then **Commit changes**; or
   - **With git** (run these inside this folder):
     ```
     git init
     git add .
     git commit -m "Lead Finder website"
     git branch -M main
     git remote add origin https://github.com/divijmodi/lead-finder.git
     git push -u origin main
     ```
4. In the repo go to **Settings → Pages**. Under **Build and deployment**, set **Source: Deploy from a branch**, **Branch: `main`**, folder **`/ (root)`**, then **Save**.
5. Wait 1–2 minutes. Your site is live at **`https://divijmodi.github.io/lead-finder/`**.

> Windows tip: `.nojekyll` starts with a dot, so File Explorer may hide it. If it doesn't upload, create a file named `.nojekyll` in the repo on GitHub (**Add file → Create new file**). It can be empty.

### After deploying
- If you use a **Google** key, add `https://divijmodi.github.io/*` to the key's **website restrictions** (see `keys.html`).
- Optional custom domain: **Settings → Pages → Custom domain**.

## Run locally

Double-click `index.html`, or serve the folder (recommended, so the Google key's website restriction works):

```
npx http-server -p 8770
```

Then open http://localhost:8770.

## Fair use of free services

OpenStreetMap's Nominatim and Overpass servers are free community services. Lead Finder makes one location lookup and one search per click; please don't automate bulk searches. Map data © OpenStreetMap contributors (ODbL).

## License

MIT. See [LICENSE](LICENSE).
