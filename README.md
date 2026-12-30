# CalPal

A simple calorie and protein tracker for keeping track of daily meals and nutrition goals. Built as a BCA portfolio project with a focus on usability and privacy.

**[Try the live demo](https://sagar-joseph.github.io/CalPal/)**

## Features

- Log, edit and track meals by date.
- Set a calorie target and track protein intake.
- View daily progress and a seven-day summary.
- Save personal data locally and export or restore backups.
- Responsive layout for mobile and desktop.

**Tech stack:** Angular, TypeScript, HTML, CSS.

## CalPal v3 screenshots

![CalPal dashboard with sample data](docs/v3-dashboard.png)

<img src="docs/v3-mobile.png" alt="CalPal mobile view" width="300">

[Weekly summary](docs/v3-weekly.png) · [Backup and privacy](docs/v3-privacy.png) · [Welcome screen](docs/v3-welcome.png)

## Run locally

With Node.js 24 installed:

```sh
npm ci
npm start
```

Open the URL shown in the terminal and select **Open personal tracker**.

The online demo uses temporary sample data. Personal data stays in your browser, is not separately encrypted and does not sync across devices. Keep backups private.

## Future roadmap (planned, not implemented)

- Take a photo of food and estimate calories and macros.
- Review and correct results before logging.
- Add optional account-based sync across devices.

[Developer notes](docs/DEVELOPMENT.md) (setup, testing, cloud integration and privacy details).

Original project by Sagar Joseph; improved with AI assistance.
