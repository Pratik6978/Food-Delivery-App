# OTP delivery setup

The default `local` profile uses a demo code displayed on the login page; it does not send email or SMS. Use this only for local development. Other profiles use live delivery and never return codes in API responses.
Forgot-password codes use the same delivery configuration and are purpose-bound, so they cannot be used to sign in. New passwords must be at least 8 characters.

Set these variables in the account service's environment or IntelliJ run configuration, then restart it:

| Variable | Purpose |
| --- | --- |
| `MAIL_HOST` | SMTP server hostname |
| `MAIL_PORT` | SMTP port (defaults to `587`) |
| `MAIL_USERNAME` / `MAIL_PASSWORD` | SMTP credentials |
| `MAIL_SMTP_AUTH` / `MAIL_SMTP_STARTTLS` | SMTP authentication and TLS toggles |
| `OTP_EMAIL_FROM` | Verified sender email address |
| `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` | Twilio API credentials |
| `TWILIO_FROM_NUMBER` | Twilio number in E.164 format |

Email delivery requires `MAIL_HOST` and `OTP_EMAIL_FROM`; when SMTP authentication is enabled (the default), also set `MAIL_USERNAME` and `MAIL_PASSWORD`. SMS delivery requires all three Twilio variables. Configure both sets to support both channels. Mobile numbers must include the country code in E.164 format, for example `+14155552671`.

Live OTP codes are delivered only through the selected provider and are never returned by the API. Without provider credentials, live OTP requests fail with a configuration error; password login remains available. Configure the variables above for email, SMS, or both. Do not enable `app.auth.otp.demo-code-in-response` outside local development.
