# HireDesk Interview Management

HireDesk is a browser-based interview management dashboard with a small Node.js backend for AI resume summaries. It allows recruiters to manage candidates, upload resumes, schedule interviews, record panel availability, export data, and create calendar or email actions.

## Main Features

- Add, edit, delete, and search candidate records
- Track scheduled, interviewed, selected, and rejected candidates
- Store candidate contact, position, department, manager, address, and date of birth
- Upload and open candidate resumes in a new browser tab
- Extract candidate details and request an AI-generated, factual resume summary
- Maintain interview dates, interview times, and reminder preferences
- Enter meeting links and required participant email addresses
- View interviews in a monthly calendar
- Change candidate status directly from the candidate table
- Validate mobile numbers and non-negative interview round counts
- Automatically synchronize candidate status with outcome and interview stage
- Add panel member availability by candidate, date, and time range
- Schedule interviews and open Gmail with recipients and meeting details pre-filled
- Export candidate data and resumes together
- Export interviews as `.ics` calendar files
- Open pre-filled Google Calendar event pages

## Project Structure

```text
website/
├── index.html  # Dashboard markup
├── styles.css  # Application styling and responsive layout
├── app.js      # Candidate, interview, calendar, and export logic
├── server.js   # Local web server and resume-summary API
├── api/
│   └── resume-summary.js  # Vercel serverless resume-review endpoint
├── package-lock.json
├── package.json
├── test/
│   └── server.test.js
└── README.md
```

## How the Code Works

### HTML

`index.html` contains the dashboard layout:

- Header and navigation
- Candidate statistics
- Candidate table
- Add/edit candidate dialog
- Monthly interview calendar
- Panel-member availability form and list

### CSS

The styles are in `styles.css`. They define:

- Candidate dashboard layout
- Responsive desktop and mobile behavior
- Status colors
- Calendar cells and interview events
- Candidate table layout
- Dialog and form styling
- Toast notifications
- Panel availability cards

### JavaScript

The application logic is in `app.js`.

Important parts include:

- `STORAGE_KEY` stores candidates in the browser using `localStorage`
- `AVAILABILITY_KEY` stores panel availability separately
- `render()` updates the candidate table and dashboard counts
- `renderCalendar()` generates the monthly calendar grid
- `renderAvailability()` displays panel-member availability entries
- `openGoogleEvent()` creates a pre-filled Google Calendar event
- `downloadCalendarFile()` creates an individual `.ics` reminder file
- `scheduleAvailability()` schedules an interview and opens Gmail
- `changePersonStatus()` updates candidate status directly

The APIs in `server.js` and `api/resume-summary.js` extract text from a selected resume and request a short summary plus explicitly stated candidate details from Groq's hosted `openai/gpt-oss-120b` model. The latter is the Vercel serverless endpoint. The app fills only blank form fields, preserving recruiter-entered values. It does not store resume files on the server. Candidate data and generated summaries remain in browser `localStorage`.

## Candidate Form Fields

The candidate form includes:

- Candidate name
- Candidate ID
- Email ID and required candidate mobile number
- Hiring role and department
- Package and location
- Experienced / Fresher
- Sourced and screened stage
- Interviewed stage and number of interview rounds
- Onboarded / Rejected outcome
- Pipeline / Hold status
- Workflow remark and candidate remark
- Resume
- Date of birth
- Address
- Interview date and time
- Reminder period
- Resume file
- AI-generated resume summary (editable)
- Candidate status
- Reporting manager
- Meeting link
- Required participant email addresses

## Resume Handling

Uploaded resumes are stored as Base64 Data URLs in browser `localStorage`. The **View resume** link opens the file in a new browser tab.

Resume uploads are limited to 5 MB in the current implementation.

Supported file selections:

- PDF
- DOC
- DOCX
- TXT

Selecting a resume automatically requests a short, factual summary and extracts name, contact details, location, and other fields only when explicitly stated in the resume. The target hiring role, department, package, and experienced/fresher classification are not inferred. Extracted values are added only to blank fields; review them before saving. The **Extract details & summarize** button can retry the extraction. Resume text is sent to Groq after a resume is selected. The feature does not score candidates or recommend hiring decisions. Check that you have permission to process and share each resume with your AI provider before using this feature.

The Groq API key must be configured on the backend; never put it in `app.js` or other browser code. Groq may process submitted resume text under the terms of the account and service being used.

## Panel Member Availability

Panel availability is stored by:

- Candidate
- Panel member name
- Panel member email
- Available date
- Start time
- End time

Use **Schedule & email** to:

1. Set the candidate's interview date and time
2. Add the panel member to required emails
3. Update the candidate status to **Scheduled**
4. Open Gmail with a prepared meeting message

This process does not send the email automatically. The recruiter must review it and click Send in Gmail.

## Google Calendar Integration

The dashboard uses browser-based Google integration rather than a Google API or OAuth account connection.

There are two export options:

- **Google** opens a pre-filled Google Calendar event page
- **Google reminders** downloads all interviews as one `.ics` file

The `.ics` files include a reminder alarm and meeting participants where available.

Automatic calendar synchronization requires Google OAuth credentials and a backend/API server. That is not included in this static implementation.

## Excel Export

The **Export Excel** button downloads `HireDesk-export.zip`.

The ZIP contains:

- `HireDesk-persons.xlsx` — candidate information
- `Resumes/` — uploaded resume files

The workbook Resume column contains relative hyperlinks to the matching resume files. Extract the ZIP before opening the workbook so the relative links work.

Candidate exports include:

- Candidate information
- Interview schedule
- Reminder setting
- Status
- Meeting link
- Required member emails
- Resume filename
- AI resume summary

## External Libraries

The file loads these browser libraries from CDNs:

- [JSZip](https://stuk.github.io/jszip/) — creates ZIP exports
- [SheetJS](https://sheetjs.com/) — creates `.xlsx` workbooks

An internet connection is required for these libraries unless they are downloaded and hosted locally.

## Data Storage

Candidate and availability data are saved in browser `localStorage`:

- `hiredesk-persons`
- `hiredesk-panel-availability`

Local storage is specific to:

- The browser
- The browser profile
- The current website origin

Clearing browser data or using another device/browser will not retain the saved information.

## Running the Website

For Vercel, import the repository with the project root set to this folder. Vercel deploys `api/resume-summary.js` as the `/api/resume-summary` function. In the Vercel project settings, add `GROQ_API_KEY` as an environment variable for Production (and Preview if required), then redeploy. Resume review defaults to Groq's hosted `openai/gpt-oss-120b` model; set `GROQ_MODEL` if you want to use another model available to your Groq account. Resume review accepts files up to 3 MB because the file is sent as Base64 JSON. Keep the key out of frontend files and Git.

For local development, install Node.js 20 or newer, then install dependencies and start the combined app and API:

```powershell
npm install
$env:GROQ_API_KEY = "your-server-side-api-key"
npm start
```

Open the app through this local backend (not directly from `index.html` or VS Code Live Server):

```text
http://127.0.0.1:8000
```

For other deployments, host the frontend and backend together or configure a same-origin API proxy. Static-only hosting does not provide the resume-review API by itself. Do not expose this development backend to the public internet without authentication, rate limiting, and appropriate privacy controls.

Run the backend tests with:

```powershell
npm test
```

## Recommended Next Upgrade

For production use, add authentication and authorization, rate limiting, a secure deployment configuration, and appropriate retention controls before exposing the API publicly. The candidate records still use browser `localStorage`; a shared database can be added if team-wide access is needed. Other potential upgrades include:

- Google OAuth calendar synchronization
- Automatic email delivery
- Shared team availability
- Audit history and backups
