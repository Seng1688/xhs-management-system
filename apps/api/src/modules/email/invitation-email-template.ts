import { readFileSync } from "node:fs"

import type { EmailMessage } from "./email.service.js"

const bearCid = "invitation-cookie-bear@xhs.local"
const bearPath = new URL(
  "../../../assets/invitation-card-bear.png",
  import.meta.url
)
let bearImage: Buffer | undefined

const visitTimeZone = "Asia/Kuala_Lumpur"
const visitDateFormatter = new Intl.DateTimeFormat("en-MY", {
  dateStyle: "full",
  timeZone: visitTimeZone,
})
const visitTimeFormatter = new Intl.DateTimeFormat("en-MY", {
  timeStyle: "short",
  timeZone: visitTimeZone,
})

function buildInvitationEmail({
  to,
  recipientName,
  shopName,
  address,
  directionsOrigin,
  visitDatetime,
  test = false,
}: {
  to: string
  recipientName: string
  shopName: string
  address: string | null
  directionsOrigin: string
  visitDatetime: Date
  test?: boolean
}): EmailMessage {
  bearImage ??= readFileSync(bearPath)

  const savedAddress = address?.trim()
  const location = savedAddress || "Address to be confirmed"
  const directions = new URL("https://www.google.com/maps/dir/")
  directions.search = new URLSearchParams({
    api: "1",
    origin: directionsOrigin,
    destination: savedAddress
      ? `${shopName}, ${savedAddress.replace(/\s+/g, " ")}`
      : shopName,
    travelmode: "driving",
  }).toString()
  const visitDate = visitDateFormatter.format(visitDatetime)
  const visitTime = visitTimeFormatter.format(visitDatetime)
  const greeting = `Hi ${recipientName},`
  const testNote = "This is a test email with sample visit details."

  return {
    to,
    subject: test
      ? "XHS invitation email test"
      : `Visit invitation: ${shopName.replace(/[\r\n]+/g, " ")}`,
    text: [
      ...(test ? [testNote, ""] : []),
      greeting,
      "",
      `You’re invited to visit ${shopName}.`,
      `When: ${visitDate} at ${visitTime} (Malaysia time)`,
      `Where: ${location}`,
      "",
      `Driving directions from ${directionsOrigin}`,
      directions.href,
    ].join("\n"),
    html: `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Visit invitation</title>
</head>
<body style="margin:0;padding:0;background:#f6ebe4;color:#422f27;font-family:Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#f6ebe4" style="background:#f6ebe4;font-family:Arial,sans-serif;">
    <tr>
      <td align="center" style="padding:26px 12px;">
        ${test ? `<p style="margin:0 0 10px;color:#745348;font:13px/20px Arial,sans-serif;">${testNote}</p>` : ""}
        <!--[if mso]><table role="presentation" width="576" cellspacing="0" cellpadding="0" border="0"><tr><td><![endif]-->
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#fffaf4" style="max-width:576px;table-layout:fixed;background:#fffaf4;border:2px solid #cfa88f;border-radius:25px;">
          <tr>
            <td style="padding:5px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="table-layout:fixed;border:1px solid #dfbdab;border-radius:18px;">
                <tr>
                  <td align="center" style="padding:24px 18px 22px;overflow-wrap:anywhere;word-break:break-word;">
                    <img src="cid:${bearCid}" width="136" alt="A little bear eating a cookie" style="display:block;width:136px;height:auto;margin:0 auto 10px;border:0;color:#6a473b;">
                    <p style="margin:0 0 7px;color:#8a4c44;font:italic 21px/28px Georgia,serif;">You are cordially invited,</p>
                    <h1 style="margin:0;color:#422f27;font:bold 34px/40px Georgia,serif;">${escapeHtml(recipientName)}</h1>
                  </td>
                </tr>
                <tr>
                  <td align="center">
                    <table role="presentation" width="128" cellspacing="0" cellpadding="0" border="0" aria-hidden="true">
                      <tr>
                        <td width="50" valign="middle"><div style="border-top:1px solid #d9b5a1;font-size:0;line-height:0;">&nbsp;</div></td>
                        <td width="28" align="center" style="color:#a75954;font:18px/20px Georgia,serif;">&#9825;</td>
                        <td width="50" valign="middle"><div style="border-top:1px solid #d9b5a1;font-size:0;line-height:0;">&nbsp;</div></td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding:17px 24px 23px;overflow-wrap:anywhere;word-break:break-word;">
                    <p style="margin:0 0 5px;color:#8a4c44;font:italic 18px/25px Georgia,serif;">to join us at</p>
                    <h2 style="margin:0 0 19px;color:#422f27;font:bold 29px/35px Georgia,serif;">${escapeHtml(shopName)}</h2>
                    <p style="margin:0 0 4px;color:#8a4c44;font:bold 12px/18px Arial,sans-serif;letter-spacing:1.6px;text-transform:uppercase;">Visit time</p>
                    <p style="margin:0;color:#422f27;font:bold 16px/24px Arial,sans-serif;">${escapeHtml(visitDate)}</p>
                    <p style="margin:2px 0 16px;color:#745348;font:13px/19px Arial,sans-serif;"><strong style="color:#422f27;">${escapeHtml(visitTime)}</strong> &middot; Malaysia time (MYT)</p>
                    <p style="margin:0 0 4px;color:#8a4c44;font:bold 12px/18px Arial,sans-serif;letter-spacing:1.6px;text-transform:uppercase;">Address</p>
                    <p style="margin:0;color:#5d443a;font:15px/23px Arial,sans-serif;">${escapeHtml(location).replace(/\r\n?|\n/g, "<br>")}</p>
                    <p style="margin:15px 0 4px;">
                      <a href="${escapeHtml(directions.href)}" style="display:inline-block;padding:9px 14px;border:1px solid #dfbdab;border-radius:8px;background:#faeee5;color:#713d36;font:bold 14px/20px Arial,sans-serif;text-decoration:underline;">Driving directions in Google Maps</a>
                    </p>
                    <p style="margin:0;color:#745348;font:13px/19px Arial,sans-serif;">From ${escapeHtml(directionsOrigin)}</p>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding:0 24px 23px;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td align="center" style="border-top:1px solid #e6cdbd;padding-top:17px;">
                          <p style="margin:0 0 5px;color:#8a4c44;font:italic 19px/26px Georgia,serif;">See you there!</p>
                          <p style="margin:0;color:#745348;font:12px/18px Arial,sans-serif;">XHS Creator Workspace</p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
        <!--[if mso]></td></tr></table><![endif]-->
      </td>
    </tr>
  </table>
</body>
</html>`,
    attachments: [
      {
        filename: "invitation-card-bear.png",
        content: bearImage,
        cid: bearCid,
        contentType: "image/png",
      },
    ],
  }
}

function escapeHtml(text: string) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

export { buildInvitationEmail, visitTimeZone }
