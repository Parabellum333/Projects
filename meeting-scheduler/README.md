# Meeting Scheduler

A web application for scheduling meetings with Google Calendar and Outlook integration.

## Features

- **Google Calendar Integration**: Connect your Google account to manage meetings
- **Outlook Calendar Integration**: Connect your Microsoft account for Outlook calendar management
- **Availability Checking**: Automatically check participant availability across calendars
- **Optimal Time Suggestions**: Get smart recommendations for meeting times based on all participants' schedules
- **Email Invitations**: Send professional meeting invitations to all participants
- **Dashboard**: View all your meetings in one place with an intuitive interface
- **Meeting Management**: Create, edit, and delete meetings with ease

## Tech Stack

- **Backend**: Node.js + Express
- **Frontend**: EJS templates + CSS
- **Database**: SQLite
- **Integrations**: 
  - Google Calendar API
  - Microsoft Graph API (Outlook)
  - Nodemailer for email invitations

## Project Structure

```
meeting-scheduler/
├── app.js                 # Main application entry point
├── package.json           # Dependencies and scripts
├── .env.example           # Environment variables template
├── config/
│   └── config.js          # Application configuration
├── models/
│   ├── database.js        # Database initialization
│   ├── User.js            # User model
│   └── Meeting.js         # Meeting model
├── routes/
│   ├── auth.js            # Authentication routes (OAuth)
│   ├── meetings.js        # Meeting CRUD routes
│   └── api.js             # API endpoints
├── services/
│   ├── GoogleCalendarService.js  # Google Calendar API wrapper
│   ├── OutlookCalendarService.js # Outlook Calendar API wrapper
│   ├── AvailabilityService.js    # Availability checking logic
│   └── EmailService.js           # Email sending service
├── views/
│   ├── index.ejs          # Home page
│   ├── login.ejs          # Login page
│   ├── dashboard.ejs      # User dashboard
│   ├── error.ejs          # Error page
│   └── meetings/
│       ├── index.ejs      # Meetings list
│       ├── new.ejs        # Create meeting form
│       ├── edit.ejs       # Edit meeting form
│       └── show.ejs       # Meeting details
└── public/
    └── css/
        └── style.css      # Application styles
```

## Installation

1. **Clone the repository**
   ```bash
   cd meeting-scheduler
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   
   Copy `.env.example` to `.env` and fill in your credentials:
   ```bash
   cp .env.example .env
   ```

4. **Configure OAuth providers**

   ### Google OAuth Setup
   1. Go to [Google Cloud Console](https://console.cloud.google.com/)
   2. Create a new project or select existing
   3. Enable Google Calendar API
   4. Create OAuth 2.0 credentials
   5. Add authorized redirect URI: `http://localhost:3000/auth/google/callback`
   6. Copy Client ID and Client Secret to `.env`

   ### Microsoft Azure AD Setup
   1. Go to [Azure Portal](https://portal.azure.com/)
   2. Register a new application
   3. Add redirect URI: `http://localhost:3000/auth/microsoft/callback`
   4. Add API permissions: Calendars.ReadWrite, User.Read, Mail.Send
   5. Create client secret
   6. Copy Client ID, Client Secret, and Tenant ID to `.env`

5. **Start the application**
   ```bash
   npm start
   ```

   For development with auto-reload:
   ```bash
   npm run dev
   ```

6. **Access the application**
   
   Open your browser and navigate to: `http://localhost:3000`

## Environment Variables

| Variable | Description |
|----------|-------------|
| `PORT` | Server port (default: 3000) |
| `SESSION_SECRET` | Secret key for session encryption |
| `DATABASE_PATH` | Path to SQLite database file |
| `GOOGLE_CLIENT_ID` | Google OAuth Client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth Client Secret |
| `GOOGLE_CALLBACK_URL` | Google OAuth callback URL |
| `AZURE_AD_CLIENT_ID` | Azure AD Application Client ID |
| `AZURE_AD_CLIENT_SECRET` | Azure AD Application Client Secret |
| `AZURE_AD_TENANT_ID` | Azure AD Tenant ID |
| `AZURE_AD_REDIRECT_URI` | Azure AD redirect URI |
| `SMTP_HOST` | SMTP server host for emails |
| `SMTP_PORT` | SMTP server port |
| `SMTP_USER` | SMTP username |
| `SMTP_PASS` | SMTP password |
| `EMAIL_FROM` | Sender email address |
| `APP_URL` | Application base URL |

## Usage

### Creating a Meeting

1. Log in with Google or Microsoft account
2. Click "Schedule Meeting" from the navigation
3. Fill in meeting details:
   - Title
   - Description
   - Start and end time
   - Location (optional)
   - Select calendar provider
   - Add participant emails
4. Click "Create Meeting"
5. The meeting will be created in your calendar and invitations sent to participants

### Finding Optimal Meeting Times

The application automatically checks availability across connected calendars and suggests optimal meeting times based on:
- Participant availability
- Working hours preferences
- Time of day preferences
- Day of week preferences

### Managing Meetings

- **View**: See all your meetings on the dashboard or meetings page
- **Edit**: Update meeting details anytime
- **Delete**: Remove meetings you no longer need
- **Track Participants**: Monitor participant response status

## API Endpoints

### Authentication
- `GET /auth/google` - Initiate Google OAuth
- `GET /auth/google/callback` - Google OAuth callback
- `GET /auth/microsoft` - Initiate Microsoft OAuth
- `GET /auth/microsoft/callback` - Microsoft OAuth callback
- `GET /auth/logout` - Logout user

### Meetings
- `GET /meetings` - List all meetings
- `GET /meetings/new` - New meeting form
- `POST /meetings` - Create meeting
- `GET /meetings/:id` - View meeting details
- `GET /meetings/:id/edit` - Edit meeting form
- `PUT /meetings/:id` - Update meeting
- `DELETE /meetings/:id` - Delete meeting

### API
- `GET /api/availability` - Get user availability
- `POST /api/availability/find-optimal` - Find optimal meeting times
- `GET /api/meetings/upcoming` - Get upcoming meetings
- `GET /api/calendar/events` - Get calendar events

## Database Schema

### Users Table
- `id` - Primary key
- `email` - User email (unique)
- `name` - User name
- `google_id` - Google account ID
- `microsoft_id` - Microsoft account ID
- `google_access_token` - Google OAuth token
- `google_refresh_token` - Google refresh token
- `microsoft_access_token` - Microsoft OAuth token
- `microsoft_refresh_token` - Microsoft refresh token

### Meetings Table
- `id` - Primary key
- `user_id` - Foreign key to users
- `title` - Meeting title
- `description` - Meeting description
- `start_time` - Meeting start datetime
- `end_time` - Meeting end datetime
- `location` - Meeting location
- `calendar_provider` - 'google' or 'microsoft'
- `calendar_event_id` - External calendar event ID
- `status` - Meeting status (confirmed, cancelled, tentative)

### Meeting Participants Table
- `id` - Primary key
- `meeting_id` - Foreign key to meetings
- `email` - Participant email
- `name` - Participant name
- `status` - Response status (pending, accepted, declined)

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License.

## Support

For issues and questions, please open an issue on GitHub.
