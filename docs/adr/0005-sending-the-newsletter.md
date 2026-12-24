# 5. Sending the newsletter from the studio

**Decision.** The studio writes and measures issues; Brevo, which Worof already uses, delivers them. The database keeps contacts, issues and one row per recipient.

- **No master key.** The server acts with the owner's own session, so the same database rules apply to it. The only secret is the Brevo key, in the host's settings.
- **Small steps.** The studio asks the server to send to a dozen people at a time. Each person is claimed before their email goes out and reported after, and Brevo ignores a repeated key, so a crash or a second tab can't send twice.
- **Links by number.** An email holds `/api/mail/click/<delivery>/<n>`, and the address is looked up in the issue. The site can't be used to disguise other addresses.
- **Leaving takes a press.** Opening the unsubscribe link does nothing by itself, because mail scanners open every link.
- **Behind an interface.** `Mailer` has one class, `BrevoMailer`. Another service is another class.

**Accepted.** Sending needs the studio open; there is no schedule. Openings are estimates.
