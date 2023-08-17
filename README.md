# Discord Contact Form

A simple HTML contact form that collects user information and sends it to a Discord webhook.

## Overview

This repository contains a single-page contact form that allows website visitors to send messages to a Discord channel without logging in. The form collects user details and automatically posts them to a Discord webhook for easy monitoring and analytics.

## Features

- **No login required** - works in any browser
- **Collects rich user data** including:
  - Name
  - Mobile number (Discord identifier)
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

## Usage

1. Fill out the contact form with your information
2. Click "Send message" to submit
3. The form data is sent to the configured Discord webhook, where it appears in a channel

## Webhook Configuration

The webhook URL is set to `https://discord.com/api/webhooks/1316361150035791942/mWZgzhFpJC-aRA7jbsMCu3JHAqku28JC_q8JalyovFDsOelm3SEyFAtFfaKVHVLgx17m`. 

To change the webhook URL:
1. Open `index.html` in a text editor
2. Locate the `webhookUrl` variable in the JavaScript code
3. Replace the current URL with your desired webhook URL
4. Save the file and refresh the page

## Collected Information

| Field | Description |
|-------|-------------|
| Name | Visitor's name |
| Discord | Mobile number (used as Discord identifier) |
| Email | Visitor's email address |
| Message | Text of the message |
| IP Address | Visitor's IP address |
| User Agent | Browser and device user agent string |
| Language | Browser language setting |
| Browser | Name of the browser |
| Operating System | Visitor's operating system |
| GPU | GPU name reported by WebGL |
| Date and Time | Timestamp of submission |
| Screen Resolution | `width x height` of the browser window |
| Device Model | Detected device model |
| Cookie ID | Identifier stored in a cookie for visitor tracking |

## Note

This is a single HTML file that can be hosted anywhere. Ensure the webhook URL is valid and the Discord bot has permission to post in the target channel.