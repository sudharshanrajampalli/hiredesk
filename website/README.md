# HireDesk Interview Management

HireDesk is a browser-based interview management dashboard stored in a single `index.html` file. It allows recruiters to manage candidates, upload resumes, schedule interviews, record panel availability, export data, and create calendar or email actions.

## Main Features

- Add, edit, delete, and search candidate records
- Track scheduled, interviewed, selected, and rejected candidates
- Store candidate contact, position, department, manager, address, and date of birth
- Upload and open candidate resumes in a new browser tab
- Maintain interview dates, interview times, and reminder preferences
- Enter meeting links and required participant email addresses
- View interviews in a monthly calendar
- Change candidate status directly from the candidate table
- Add panel member availability by candidate, date, and time range
- Schedule interviews and open Gmail with recipients and meeting details pre-filled
- Export candidate data and resumes together
- Export interviews as `.ics` calendar files
- Open pre-filled Google Calendar event pages

## Project Structure

```text
website/
├── index.html  # Complete application: HTML, CSS, and JavaScript
└── README.md   # Project documentation
```

## How the Code Works

### HTML

`index.html` contains the complete dashboard layout:

- Header and navigation
- Candidate statistics
- Candidate table
- Add/edit candidate dialog
- Monthly interview calendar
- Panel-member availability form and list

### CSS

The styles are embedded in the `<style>` section of `index.html`. They define:

- Candidate dashboard layout
- Responsive desktop and mobile behavior
- Status colors
- Calendar cells and interview events
- Candidate table layout
- Dialog and form styling
- Toast notifications
- Panel availability cards

### JavaScript

The application logic is embedded in the final `<script>` section.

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

## Candidate Form Fields

The candidate form includes:

- Full name
- Candidate ID
- Email and phone
- Job position and department
- Date of birth
- Address
- Interview date and time
- Reminder period
- Resume file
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

Open `index.html` directly in a browser, or host the `website` folder with:

- GitHub Pages
- Netlify
- Vercel
- Any static web host

For local development with VS Code:

```powershell
cd C:\Users\sudha\Downloads\hiredesk-website\website
python -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

## Recommended Next Upgrade

For production use, replace browser `localStorage` with a database and server, and add:

- User login and permissions
- Server-side resume storage
- Google OAuth calendar synchronization
- Automatic email delivery
- Shared team availability
- Audit history and backups
