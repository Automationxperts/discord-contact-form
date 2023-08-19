# Discord Contact Form

A simple HTML contact form that collects user information and sends it to a Discord webhook.

## Overview

This repository contains a single-page contact form that allows website visitors to send messages to a Discord channel without logging in. The form collects user details and automatically posts them to a Discord webhook for easy monitoring and analytics.

## Features

- **No login required** - works in any browser
- **Collects rich user data** including:
  - Name
  - Mobile number (used as a contact identifier)
  - Email address
  - Message text
  - IP address (via external service)
  - User agent string
  - Browser and language
  - Operating system
  - GPU information
  - Date and time of submission
  - Screen resolution
  - Device model (detected from user agent)
  - Cookie ID (for visitor tracking)
- **Automatic Discord webhook posting** with formatted embed
- **Inline validation and status feedback** so visitors know what to fix and whether sending worked
- **Message character counter** with a 1000-character limit
- **Consent checkbox and privacy note** before personal details are sent
- **Clear form button** and disabled controls while a message is being sent
- **Basic spam protection** with an off-screen honeypot field and suppressed Discord mentions
- **Responsive dark theme** inspired by Discord, with mobile-friendly layout and larger tap targets
- **Single HTML file** - no separate CSS or JavaScript files needed
- **Bootstrap 5 styling** via CDN for professional appearance

## Project Structure

- `index.html` - The contact form page (single file)
- `README.md` - Documentation (this file)
- `LICENSE` - MIT License

## Setup

1. Download or clone this repository
2. Open `index.html` in any web browser (or host on any static web server)
3. No additional setup required - the form is ready to use immediately

> **Note:** Some browsers block cookies for pages opened directly from `file://`. To keep the visitor Cookie ID stable across visits, serve the page over HTTP/HTTPS on any static host.

## Usage

1. Fill out the contact form with your information
2. Accept the consent checkbox to confirm your details will be sent
3. Click "Send message" to submit
4. The form data is sent to the configured Discord webhook, where it appears in a channel

The page validates everything in the browser before sending: required fields are highlighted, the first invalid field is focused, and a clear status message explains what happened. While a message is in flight, the send and clear buttons are disabled. A character counter above the send button tracks the message against its 1000-character limit.

## Webhook Configuration

The webhook URL is set to `https://discord.com/api/webhooks/1316361150035791942/mWZgzhFpJC-aRA7jbsMCu3JHAqku28JC_q8JalyovFDsOelm3SEyFAtFfaKVHVLgx17m`.

To change the webhook URL:
1. Open `index.html` in a text editor
2. Locate the `WEBHOOK_URL` constant in the JavaScript code
3. Replace the current URL with your desired webhook URL
4. Save the file and refresh the page

> **Security note:** Because the form runs entirely in the browser, the webhook URL is visible to anyone who views the page source. Treat it as public: never commit a webhook that has access to sensitive channels, and rotate it in Discord if it is abused. The form disables mass mentions so visitor input cannot ping `@everyone` or roles.

## Collected Information

| Field | Description |
|-------|-------------|
| Name | Visitor's name |
| Mobile Number | 10-digit mobile number (used as a contact identifier) |
| Email | Visitor's email address |
| Message | Text of the message |
| IP Address | Visitor's IP address (resolved via `api.ipify.org`) |
| User Agent | Browser and device user agent string |
| Language | Browser language setting |
| Browser | Name of the browser |
| Operating System | Visitor's operating system |
| GPU | GPU name reported by WebGL |
| Date and Time | Timestamp of submission |
| Screen Resolution | Screen resolution reported by the browser (`window.screen`) |
| Device Model | Device model detected from the user agent, or "Unknown device" |
| Cookie ID | Random identifier stored in a cookie for visitor tracking |

## Privacy

The form sends all of the fields above, including the visitor's IP address and browser/device details, to the configured Discord channel. If you deploy this form publicly, make sure visitors are informed about this collection and that it complies with the privacy rules that apply to you.

## Browser Support

Any modern browser with JavaScript enabled is supported. The page loads Bootstrap 5 from a CDN and uses WebGL when available; when WebGL is unavailable, GPU information is reported as "Unknown".

## License

Released under the [MIT License](LICENSE).

- Copyright (c) 2023 Automation Expert