# The screen recording of the working app

`site/media/walkthrough.mp4` is a two-minute recording of the Voter Roll Audit application as a volunteer uses it on a phone. There is no sound; the captions are part of the video.

## What it shows, and what it does not

- **The code is the production application's.** It runs the same Worker and the same pages as the live app, from a copy of the source made for the recording.
- **The data is invented.** A script generated about 300 made-up people (Hindi names, voter IDs that start with `XYZ`, houses, parts and serial numbers) and the field work of three made-up volunteers. No row from the production database, the voter rolls or any backup was read or copied. The recording copy has its own empty local database.
- **It is not connected to the live system.** It ran on one laptop, with no route to the production Worker, database or storage.
- **Sign-in was stood in for.** The live app trusts an email header that Cloudflare Access adds after a one-time-code login. The recording copy adds that header itself, for a made-up account on `example.org`. Nothing about Access was tested or shown.
- **The area label is the app's own.** The tab reads "UP - Allahabad North" because that is the label in the code. The polling stations, parts and people behind it are invented.
- **One area, three screens.** The recording uses the account type that sees a single area (Search, Progress, Public hearing). It does not show the other area tabs, the dashboards or the admin screens.
- **The page layout is the app's own.** The recording is a real browser at phone width. The "Invented data" tag and the captions were added during recording.

## How it was made

1. Copy the application source (no data files, no backups) into a scratch folder and give it a local-only configuration with made-up accounts.
2. Apply the application's own schema and migrations to a fresh local database.
3. Load the invented register, a few "already verified" records and two possible new-voter-ID matches.
4. Drive a headless browser through the steps by script, with a visible pointer and captions, and capture the screen.
5. Encode to H.264 MP4 (780 x 1688, about 4 MB).

The generator and recording scripts are kept with the project notes, not in this repository, because they read the private application source.

Re-record after a screen changes in the application.
