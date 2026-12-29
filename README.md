# Mantra Mangalya admin

Admin portal for [mantramangalya.in](https://mantramangalya.in). It reads and changes the Google Sheet through its own Google Apps Script project. Only the Google accounts in `ADMIN_EMAIL` of that script can sign in.

Built with React, TypeScript, Vite and Tailwind CSS. Hosted on Cloudflare: every push to `main` publishes it.

## Where things are

| What                                     | Where                  |
| ---------------------------------------- | ---------------------- |
| Sheet tabs, fields, choices and hints    | `src/lib/tabs.ts`      |
| Apps Script address and Google client ID | `src/config.ts`        |
| Ready reply messages                     | `src/lib/templates.ts` |
| Checks on dates, phone numbers and so on | `src/lib/records.ts`   |
| Pages                                    | `src/screens/`         |
| Colours and buttons                      | `src/styles.css`       |
| Security rules for the browser           | `public/_headers`      |

To add a field: add the heading to the sheet, then the field to `src/lib/tabs.ts` and to `TABS` in the admin `Code.gs`.

`Code.gs` is not kept here, because this repository is public and the script lists who can sign in.

## Work on it

```sh
npm install
npm run dev      # open on your computer
npm run check    # find mistakes in the code
npm test
npm run format
```

Google sign-in works only on addresses listed for the client ID in Google Cloud. `https://admin.mantramangalya.in` is one of them.

## Community message photos

The portal makes a photo smaller, removes its location, and saves it in the Google Drive folder "Mantra Mangalya community photos". Anyone with the link can see it. The sheet keeps the link in the `Photo` column. A file name there means a photo in `public/images/community` of the public website.

## Files of the earlier portal

`index.html`, `config.js`, `assets/`, `favicon.svg`, `robots.txt`, `CNAME` and `.nojekyll` in the main folder are the earlier portal, still used by GitHub Pages. Delete them once `admin.mantramangalya.in` opens from Cloudflare.
